import { Router, Response } from 'express';
import { body, validationResult } from 'express-validator';
import prisma from '../utils/prisma';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate);

// GET /api/partners
router.get('/', asyncHandler(async (_req, res: Response) => {
  const partners = await prisma.partner.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    include: {
      _count: { select: { commissionRecords: true } },
    },
  });
  res.json(partners);
}));

// GET /api/partners/:id
router.get('/:id', asyncHandler(async (req, res: Response) => {
  const partner = await prisma.partner.findUnique({
    where: { id: req.params.id },
    include: {
      _count: { select: { commissionRecords: true, uploadHistory: true } },
    },
  });
  if (!partner) { res.status(404).json({ error: 'Partner not found' }); return; }
  res.json(partner);
}));

// POST /api/partners
router.post(
  '/',
  requireAdmin,
  [
    body('name').trim().notEmpty(),
    body('code').trim().notEmpty(),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ error: 'Validation failed', details: errors.array() });
      return;
    }
    const { name, code, contactName, contactEmail, contactPhone, website, notes } = req.body as {
      name: string; code: string; contactName?: string;
      contactEmail?: string; contactPhone?: string; website?: string; notes?: string;
    };
    const partner = await prisma.partner.create({
      data: { name, code: code.toUpperCase(), contactName, contactEmail, contactPhone, website, notes },
    });
    res.status(201).json(partner);
  })
);

// PUT /api/partners/:id
router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { name, code, contactName, contactEmail, contactPhone, website, notes, isActive } = req.body as {
      name?: string; code?: string; contactName?: string; contactEmail?: string;
      contactPhone?: string; website?: string; notes?: string; isActive?: boolean;
    };
    const partner = await prisma.partner.update({
      where: { id: req.params.id },
      data: { name, code: code?.toUpperCase(), contactName, contactEmail, contactPhone, website, notes, isActive },
    });
    res.json(partner);
  })
);

// DELETE /api/partners/:id
router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (_req, res: Response) => {
    await prisma.partner.update({
      where: { id: _req.params.id },
      data: { isActive: false },
    });
    res.json({ message: 'Partner deactivated successfully' });
  })
);

export default router;
