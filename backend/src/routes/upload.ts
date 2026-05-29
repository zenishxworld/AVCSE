import { Router, Response } from 'express';
import path from 'path';
import prisma from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { upload, getFileType } from '../middleware/uploadMiddleware';
import { processUpload } from '../services/importService';

const router = Router();
router.use(authenticate);

// POST /api/upload/file
router.post(
  '/file',
  upload.single('file'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const { partnerId } = req.body as { partnerId: string };
    if (!partnerId) {
      res.status(400).json({ error: 'partnerId is required' });
      return;
    }

    const partner = await prisma.partner.findUnique({ where: { id: partnerId } });
    if (!partner) {
      res.status(404).json({ error: 'Partner not found' });
      return;
    }

    const fileType = getFileType(req.file.originalname);

    // Create upload history record
    const history = await prisma.uploadHistory.create({
      data: {
        userId: req.user!.id,
        partnerId,
        fileName: req.file.originalname,
        fileType,
        fileSize: req.file.size,
        status: 'PENDING',
      },
    });

    // Process asynchronously and respond immediately
    res.status(202).json({
      message: 'Upload accepted, processing started',
      uploadId: history.id,
    });

    // Process in background
    processUpload(
      fileType,
      req.file.path,
      partnerId,
      req.user!.id,
      history.id
    ).catch((err) => {
      console.error('Upload processing failed:', err);
    });
  })
);

// POST /api/upload/google-sheet
router.post(
  '/google-sheet',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { sheetUrl, partnerId } = req.body as { sheetUrl: string; partnerId: string };

    if (!sheetUrl) { res.status(400).json({ error: 'sheetUrl is required' }); return; }
    if (!partnerId) { res.status(400).json({ error: 'partnerId is required' }); return; }

    const partner = await prisma.partner.findUnique({ where: { id: partnerId } });
    if (!partner) { res.status(404).json({ error: 'Partner not found' }); return; }

    const history = await prisma.uploadHistory.create({
      data: {
        userId: req.user!.id,
        partnerId,
        fileName: sheetUrl,
        fileType: 'GOOGLE_SHEET',
        status: 'PENDING',
      },
    });

    res.status(202).json({
      message: 'Google Sheet processing started',
      uploadId: history.id,
    });

    processUpload(
      'GOOGLE_SHEET',
      '',
      partnerId,
      req.user!.id,
      history.id,
      sheetUrl
    ).catch((err) => {
      console.error('Google Sheet processing failed:', err);
    });
  })
);

// GET /api/upload/history
router.get(
  '/history',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const [history, total] = await Promise.all([
      prisma.uploadHistory.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          partner: { select: { name: true } },
        },
      }),
      prisma.uploadHistory.count(),
    ]);

    res.json({ data: history, total, page, limit, pages: Math.ceil(total / limit) });
  })
);

// GET /api/upload/status/:id
router.get(
  '/status/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const history = await prisma.uploadHistory.findUnique({
      where: { id: req.params.id },
      include: {
        partner: { select: { name: true } },
        user: { select: { name: true } },
      },
    });
    if (!history) { res.status(404).json({ error: 'Upload not found' }); return; }
    res.json(history);
  })
);

export default router;
