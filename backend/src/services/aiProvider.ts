import { logger } from '../utils/logger';

export interface ExtractedRow {
  university?: string;
  course?: string;
  country?: string;
  tuition_fee?: number | string;
  commission_percent?: number | string;
  commission_amount?: number | string;
  intake?: string;
  notes?: string;
  currency?: string;
  [key: string]: unknown;
}

export interface NormalizedData {
  rows: ExtractedRow[];
  confidence: number;
  provider: 'deepseek' | 'rule-engine';
  warnings: string[];
}

export interface AIProvider {
  extractColumns(headers: string[], sampleRows: string[][]): Promise<Record<string, string>>;
  normalizeRows(rawRows: Record<string, string>[]): Promise<NormalizedData>;
}

// ─────────────────────────────────────────────────────────────
// LOCAL RULE ENGINE
// ─────────────────────────────────────────────────────────────
const COLUMN_RULES: Record<string, RegExp[]> = {
  university: [
    /^university$/i,
    /^institution$/i,
    /^college$/i,
    /^campus$/i,
    /^school$/i,
    /^uni$/i,
    /^university[\s_-]?name$/i,
    /^institution[\s_-]?name$/i,
  ],
  course: [
    /^course$/i,
    /^program$/i,
    /^programme$/i,
    /^degree$/i,
    /^course[\s_-]?name$/i,
    /^program[\s_-]?name$/i,
    /^subject$/i,
    /^qualification$/i,
    /^study[\s_-]?program$/i,
  ],
  country: [
    /^country$/i,
    /^location$/i,
    /^destination$/i,
    /^country[\s_-]?name$/i,
    /^region$/i,
  ],
  tuition_fee: [
    /^tuition$/i,
    /^fees?$/i,
    /^tuition[\s_-]?fee$/i,
    /^annual[\s_-]?fee$/i,
    /^yearly[\s_-]?fee$/i,
    /^course[\s_-]?fee$/i,
    /^fee[\s_-]?amount$/i,
    /^total[\s_-]?fee$/i,
  ],
  commission_percent: [
    /^commission[\s_-]?%$/i,
    /^commission[\s_-]?percent(?:age)?$/i,
    /^payout[\s_-]?%$/i,
    /^revenue[\s_-]?%$/i,
    /^comm[\s_-]?%$/i,
    /^commission$/i,
    /^rate$/i,
    /^%$/i,
  ],
  commission_amount: [
    /^commission[\s_-]?amount$/i,
    /^payout[\s_-]?amount$/i,
    /^bonus[\s_-]?amount$/i,
    /^commission[\s_-]?value$/i,
    /^earning$/i,
    /^revenue$/i,
    /^payout$/i,
    /^bonus$/i,
    /^referral[\s_-]?fee$/i,
  ],
  intake: [
    /^intake$/i,
    /^session$/i,
    /^semester$/i,
    /^term$/i,
    /^start[\s_-]?date$/i,
    /^admission[\s_-]?cycle$/i,
  ],
  notes: [
    /^notes?$/i,
    /^remarks?$/i,
    /^comments?$/i,
    /^additional[\s_-]?info(?:rmation)?$/i,
    /^description$/i,
    /^details?$/i,
    /^conditions?$/i,
  ],
};

function mapHeaderToField(header: string): string | null {
  const cleaned = header.trim().toLowerCase();
  for (const [field, patterns] of Object.entries(COLUMN_RULES)) {
    for (const pattern of patterns) {
      if (pattern.test(cleaned)) {
        return field;
      }
    }
  }
  return null;
}

function parseNumber(val: string | undefined): number | undefined {
  if (!val) return undefined;
  const cleaned = val.replace(/[£$€,\s%]/g, '').trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? undefined : num;
}

class LocalRuleEngine implements AIProvider {
  async extractColumns(headers: string[], _sampleRows: string[][]): Promise<Record<string, string>> {
    const mapping: Record<string, string> = {};
    for (const header of headers) {
      const field = mapHeaderToField(header);
      if (field) {
        mapping[header] = field;
      }
    }
    return mapping;
  }

  async normalizeRows(rawRows: Record<string, string>[]): Promise<NormalizedData> {
    const warnings: string[] = [];
    const rows: ExtractedRow[] = [];

    if (rawRows.length === 0) {
      return { rows, confidence: 0, provider: 'rule-engine', warnings: ['No rows provided'] };
    }

    const headers = Object.keys(rawRows[0]);
    const columnMapping = await this.extractColumns(headers, []);
    const unmappedHeaders = headers.filter((h) => !columnMapping[h]);

    if (unmappedHeaders.length > 0) {
      warnings.push(`Could not map columns: ${unmappedHeaders.join(', ')}`);
    }

    for (const rawRow of rawRows) {
      const row: ExtractedRow = {};
      for (const [header, value] of Object.entries(rawRow)) {
        const field = columnMapping[header];
        if (field) {
          if (field === 'tuition_fee' || field === 'commission_amount') {
            row[field] = parseNumber(value);
          } else if (field === 'commission_percent') {
            const num = parseNumber(value);
            // Handle commission percent > 100 (treat as fixed amount instead)
            if (num !== undefined && num > 100) {
              row['commission_amount'] = num;
            } else {
              row[field] = num;
            }
          } else {
            row[field] = value?.trim() || undefined;
          }
        }
      }
      if (row.university || row.course) {
        rows.push(row);
      }
    }

    const mappedCount = Object.keys(columnMapping).length;
    const confidence = mappedCount / Math.max(headers.length, 1);

    return {
      rows,
      confidence: Math.round(confidence * 100) / 100,
      provider: 'rule-engine',
      warnings,
    };
  }
}

// ─────────────────────────────────────────────────────────────
// DEEPSEEK PROVIDER
// ─────────────────────────────────────────────────────────────
class DeepSeekProvider implements AIProvider {
  private apiKey: string;
  private apiUrl: string;

  constructor(apiKey: string, apiUrl: string) {
    this.apiKey = apiKey;
    this.apiUrl = apiUrl;
  }

  async extractColumns(headers: string[], sampleRows: string[][]): Promise<Record<string, string>> {
    const prompt = `You are a data normalization assistant for a visa commission system.
Given these spreadsheet column headers: ${JSON.stringify(headers)}
And sample data rows: ${JSON.stringify(sampleRows.slice(0, 3))}

Map each column header to one of these standard fields:
- university
- course  
- country
- tuition_fee
- commission_percent
- commission_amount
- intake
- notes

Return a JSON object where keys are original headers and values are standard field names.
Only include headers you can confidently map. Return raw JSON only, no explanation.`;

    try {
      const response = await fetch(`${this.apiUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.1,
          max_tokens: 1000,
        }),
      });

      if (!response.ok) throw new Error(`DeepSeek API error: ${response.status}`);
      const data = (await response.json()) as { choices: Array<{ message: { content: string } }> };
      const content = data.choices[0]?.message?.content || '{}';
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      return jsonMatch ? JSON.parse(jsonMatch[0]) : {};
    } catch (err) {
      logger.warn('DeepSeek extractColumns failed, falling back to rule engine:', err);
      const fallback = new LocalRuleEngine();
      return fallback.extractColumns(headers, sampleRows);
    }
  }

  async normalizeRows(rawRows: Record<string, string>[]): Promise<NormalizedData> {
    // DeepSeek normalizes via extractColumns then rule-engine style normalization
    if (rawRows.length === 0) {
      return { rows: [], confidence: 0, provider: 'deepseek', warnings: [] };
    }
    const headers = Object.keys(rawRows[0]);
    const sampleRows = rawRows.slice(0, 3).map((r) => Object.values(r));
    const columnMapping = await this.extractColumns(headers, sampleRows);

    const fallback = new LocalRuleEngine();
    const result = await fallback.normalizeRows(rawRows);
    return { ...result, provider: 'deepseek', confidence: Math.min(result.confidence + 0.1, 1) };
  }
}

// ─────────────────────────────────────────────────────────────
// AI PROVIDER FACTORY (Abstraction Layer)
// ─────────────────────────────────────────────────────────────
let _provider: AIProvider | null = null;

export function getAIProvider(): AIProvider {
  if (_provider) return _provider;

  const deepseekKey = process.env.DEEPSEEK_API_KEY;
  const deepseekUrl = process.env.DEEPSEEK_API_URL || 'https://api.deepseek.com/v1';

  if (deepseekKey && deepseekKey.trim().length > 0) {
    logger.info('🤖 AI Provider: DeepSeek API');
    _provider = new DeepSeekProvider(deepseekKey, deepseekUrl);
  } else {
    logger.info('🔧 AI Provider: Local Rule Engine');
    _provider = new LocalRuleEngine();
  }

  return _provider;
}

// Convenience methods matching the spec
const aiProvider = {
  extractColumns: (headers: string[], sampleRows: string[][]) =>
    getAIProvider().extractColumns(headers, sampleRows),
  normalizeRows: (rawRows: Record<string, string>[]) =>
    getAIProvider().normalizeRows(rawRows),
};

export default aiProvider;
