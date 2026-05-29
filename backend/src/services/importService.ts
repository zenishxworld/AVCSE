import prisma from '../utils/prisma';
import aiProvider, { ExtractedRow } from './aiProvider';
import { parseExcel, parseCsv, parsePdf, parseGoogleSheet, RawRow } from './fileParser';
import { logger } from '../utils/logger';

export interface ImportResult {
  totalRows: number;
  importedRows: number;
  updatedRows: number;
  failedRows: number;
  errors: string[];
  processingTime: number;
}

export type FileType = 'PDF' | 'XLSX' | 'CSV' | 'GOOGLE_SHEET';

async function parseFile(fileType: FileType, filePath: string, sheetUrl?: string): Promise<RawRow[]> {
  switch (fileType) {
    case 'XLSX':
      return parseExcel(filePath);
    case 'CSV':
      return parseCsv(filePath);
    case 'PDF':
      return parsePdf(filePath);
    case 'GOOGLE_SHEET':
      if (!sheetUrl) throw new Error('Google Sheet URL required');
      return parseGoogleSheet(sheetUrl);
    default:
      throw new Error(`Unsupported file type: ${fileType}`);
  }
}

async function getOrCreateUniversity(name: string, country?: string) {
  const normalized = name.trim();
  let university = await prisma.university.findFirst({
    where: { name: { equals: normalized, mode: 'insensitive' } },
  });

  if (!university) {
    university = await prisma.university.create({
      data: { name: normalized, country: country?.trim() },
    });
  } else if (country && !university.country) {
    university = await prisma.university.update({
      where: { id: university.id },
      data: { country: country.trim() },
    });
  }

  return university;
}

async function getOrCreateCourse(name: string, universityId: string, intake?: string) {
  const normalized = name.trim();
  let course = await prisma.course.findFirst({
    where: {
      name: { equals: normalized, mode: 'insensitive' },
      universityId,
    },
  });

  if (!course) {
    course = await prisma.course.create({
      data: { name: normalized, universityId, intake: intake?.trim() },
    });
  }

  return course;
}

export async function processUpload(
  fileType: FileType,
  filePath: string,
  partnerId: string,
  userId: string,
  uploadHistoryId: string,
  sheetUrl?: string
): Promise<ImportResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  let importedRows = 0;
  let updatedRows = 0;
  let failedRows = 0;

  // Update status to processing
  await prisma.uploadHistory.update({
    where: { id: uploadHistoryId },
    data: { status: 'PROCESSING' },
  });

  try {
    // 1. Parse the file
    const rawRows = await parseFile(fileType, filePath, sheetUrl);

    if (rawRows.length === 0) {
      await prisma.uploadHistory.update({
        where: { id: uploadHistoryId },
        data: {
          status: 'FAILED',
          totalRows: 0,
          errorDetails: { errors: ['No data rows found in file'] },
        },
      });
      return { totalRows: 0, importedRows: 0, updatedRows: 0, failedRows: 0, errors: ['No data rows found'], processingTime: Date.now() - startTime };
    }

    // 2. Normalize via AI provider
    const normalized = await aiProvider.normalizeRows(rawRows);
    const totalRows = normalized.rows.length;

    logger.info(`Processing ${totalRows} rows with provider: ${normalized.provider}`);

    // 3. Process each row
    for (let i = 0; i < normalized.rows.length; i++) {
      const row: ExtractedRow = normalized.rows[i];
      try {
        if (!row.university) {
          errors.push(`Row ${i + 2}: Missing university name`);
          failedRows++;
          continue;
        }

        // Get or create university
        const university = await getOrCreateUniversity(
          String(row.university),
          row.country ? String(row.country) : undefined
        );

        // Get or create course if provided
        let course = null;
        if (row.course) {
          course = await getOrCreateCourse(
            String(row.course),
            university.id,
            row.intake ? String(row.intake) : undefined
          );
        }

        // Upsert commission record (duplicate handling)
        const existing = await prisma.commissionRecord.findFirst({
          where: {
            partnerId,
            universityId: university.id,
            courseId: course?.id || null,
          },
        });

        const recordData = {
          partnerId,
          universityId: university.id,
          courseId: course?.id || null,
          country: row.country ? String(row.country) : university.country,
          tuitionFee: row.tuition_fee != null ? Number(row.tuition_fee) : null,
          commissionPercent: row.commission_percent != null ? Number(row.commission_percent) : null,
          commissionAmount: row.commission_amount != null ? Number(row.commission_amount) : null,
          intake: row.intake ? String(row.intake) : course?.intake,
          notes: row.notes ? String(row.notes) : null,
          uploadHistoryId,
        };

        if (existing) {
          await prisma.commissionRecord.update({
            where: { id: existing.id },
            data: recordData,
          });
          updatedRows++;
        } else {
          await prisma.commissionRecord.create({ data: recordData });
          importedRows++;
        }
      } catch (rowErr) {
        const errMsg = `Row ${i + 2}: ${(rowErr as Error).message}`;
        errors.push(errMsg);
        failedRows++;
        logger.warn(errMsg);
      }
    }

    const processingTime = Date.now() - startTime;

    // Update upload history
    await prisma.uploadHistory.update({
      where: { id: uploadHistoryId },
      data: {
        status: failedRows === totalRows ? 'FAILED' : 'COMPLETED',
        totalRows,
        importedRows,
        updatedRows,
        failedRows,
        errorDetails: errors.length > 0 ? { errors, warnings: normalized.warnings } : null,
        processingTime,
      },
    });

    return { totalRows, importedRows, updatedRows, failedRows, errors, processingTime };
  } catch (err) {
    const errorMsg = (err as Error).message;
    await prisma.uploadHistory.update({
      where: { id: uploadHistoryId },
      data: {
        status: 'FAILED',
        errorDetails: { errors: [errorMsg] },
        processingTime: Date.now() - startTime,
      },
    });
    throw err;
  }
}
