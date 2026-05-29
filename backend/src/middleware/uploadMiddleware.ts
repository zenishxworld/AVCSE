import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { createError } from './errorHandler';

const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

const fileFilter = (
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const allowed = ['.pdf', '.xlsx', '.xls', '.csv'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(createError(`Unsupported file type: ${ext}. Allowed: PDF, XLSX, XLS, CSV`, 400));
  }
};

const maxFileSize = parseInt(process.env.MAX_FILE_SIZE || '52428800'); // 50MB

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: maxFileSize },
});

export const getFileType = (filename: string): 'PDF' | 'XLSX' | 'CSV' => {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.pdf') return 'PDF';
  if (ext === '.csv') return 'CSV';
  return 'XLSX';
};
