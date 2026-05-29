import * as XLSX from 'xlsx';
import * as fs from 'fs';
import { logger } from '../utils/logger';

export interface RawRow {
  [key: string]: string;
}

// ─────────────────────────────────────────────────────────────
// EXCEL PARSER
// ─────────────────────────────────────────────────────────────
export async function parseExcel(filePath: string): Promise<RawRow[]> {
  try {
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<RawRow>(worksheet, {
      raw: false,
      defval: '',
    });
    logger.info(`Excel parsed: ${rows.length} rows from sheet "${sheetName}"`);
    return rows;
  } catch (err) {
    logger.error('Excel parse error:', err);
    throw new Error(`Failed to parse Excel file: ${(err as Error).message}`);
  }
}

// ─────────────────────────────────────────────────────────────
// CSV PARSER
// ─────────────────────────────────────────────────────────────
export async function parseCsv(filePath: string): Promise<RawRow[]> {
  return new Promise((resolve, reject) => {
    const rows: RawRow[] = [];
    const csvParser = require('csv-parser');
    fs.createReadStream(filePath)
      .pipe(csvParser())
      .on('data', (row: RawRow) => rows.push(row))
      .on('end', () => {
        logger.info(`CSV parsed: ${rows.length} rows`);
        resolve(rows);
      })
      .on('error', (err: Error) => {
        logger.error('CSV parse error:', err);
        reject(new Error(`Failed to parse CSV file: ${err.message}`));
      });
  });
}

// ─────────────────────────────────────────────────────────────
// PDF PARSER
// ─────────────────────────────────────────────────────────────
export async function parsePdf(filePath: string): Promise<RawRow[]> {
  try {
    const pdfParse = require('pdf-parse');
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    const text: string = data.text;

    // Split into lines and attempt to detect tabular structure
    const lines = text
      .split('\n')
      .map((l: string) => l.trim())
      .filter((l: string) => l.length > 0);

    if (lines.length === 0) {
      throw new Error('No text extracted from PDF');
    }

    // Try to detect delimiter (tab, pipe, multiple spaces)
    const rows = extractTableFromText(lines);
    logger.info(`PDF parsed: ${rows.length} rows`);
    return rows;
  } catch (err) {
    logger.warn('pdf-parse failed, trying OCR:', err);
    return parsePdfWithOCR(filePath);
  }
}

async function parsePdfWithOCR(filePath: string): Promise<RawRow[]> {
  try {
    const Tesseract = require('tesseract.js');
    const { data: { text } } = await Tesseract.recognize(filePath, 'eng', {
      logger: (m: { status: string; progress: number }) => {
        if (m.status === 'recognizing text') {
          logger.debug(`OCR progress: ${Math.round(m.progress * 100)}%`);
        }
      },
    });

    const lines = text
      .split('\n')
      .map((l: string) => l.trim())
      .filter((l: string) => l.length > 0);

    return extractTableFromText(lines);
  } catch (err) {
    logger.error('OCR failed:', err);
    throw new Error('Could not extract data from PDF. Please convert to CSV or Excel.');
  }
}

function extractTableFromText(lines: string[]): RawRow[] {
  if (lines.length < 2) return [];

  // Determine best delimiter
  const firstLine = lines[0];
  let delimiter = '\t';
  if (firstLine.includes('|')) delimiter = '|';
  else if (/\s{2,}/.test(firstLine)) delimiter = 'SPACES';

  const splitLine = (line: string): string[] => {
    if (delimiter === 'SPACES') {
      return line.split(/\s{2,}/).map((s) => s.trim());
    }
    return line.split(delimiter).map((s) => s.trim().replace(/^[|]\s*/, '').replace(/\s*[|]$/, ''));
  };

  const headers = splitLine(lines[0]).filter((h) => h);
  if (headers.length < 2) {
    // Last resort: try comma
    const commaHeaders = lines[0].split(',').map((h) => h.trim());
    if (commaHeaders.length >= 2) {
      const rows: RawRow[] = [];
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map((v) => v.trim());
        const row: RawRow = {};
        commaHeaders.forEach((h, idx) => {
          row[h] = values[idx] || '';
        });
        if (Object.values(row).some((v) => v)) rows.push(row);
      }
      return rows;
    }
    return [];
  }

  const rows: RawRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = splitLine(lines[i]);
    const row: RawRow = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] || '';
    });
    if (Object.values(row).some((v) => v)) rows.push(row);
  }
  return rows;
}

// ─────────────────────────────────────────────────────────────
// GOOGLE SHEETS PARSER
// ─────────────────────────────────────────────────────────────
export async function parseGoogleSheet(sheetUrl: string): Promise<RawRow[]> {
  try {
    // Extract sheet ID from URL
    const match = sheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!match) throw new Error('Invalid Google Sheets URL');
    const sheetId = match[1];

    const apiKey = process.env.GOOGLE_SHEETS_API_KEY;

    if (apiKey) {
      return parseGoogleSheetWithApiKey(sheetId, apiKey);
    } else {
      // Try public export URL
      return parseGoogleSheetPublic(sheetId);
    }
  } catch (err) {
    logger.error('Google Sheets parse error:', err);
    throw new Error(`Failed to parse Google Sheet: ${(err as Error).message}`);
  }
}

async function parseGoogleSheetWithApiKey(sheetId: string, apiKey: string): Promise<RawRow[]> {
  const fetch = require('node-fetch');
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/A1:ZZ10000?key=${apiKey}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Google Sheets API error: ${response.status}`);
  const data = await response.json() as { values: string[][] };
  const [headers, ...dataRows] = data.values || [];
  if (!headers) return [];

  return dataRows.map((row) => {
    const obj: RawRow = {};
    headers.forEach((h, i) => {
      obj[h] = row[i] || '';
    });
    return obj;
  });
}

async function parseGoogleSheetPublic(sheetId: string): Promise<RawRow[]> {
  const fetch = require('node-fetch');
  const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=0`;
  const response = await fetch(csvUrl);
  if (!response.ok) throw new Error('Sheet is not publicly accessible');
  const csvText = await response.text();

  // Parse CSV text
  const lines = csvText.split('\n').filter((l: string) => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h: string) => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map((line: string) => {
    const values = line.split(',').map((v: string) => v.trim().replace(/^"|"$/g, ''));
    const row: RawRow = {};
    headers.forEach((h, i) => { row[h] = values[i] || ''; });
    return row;
  });
}
