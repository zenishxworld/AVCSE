import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate);

// GET /api/commissions - List with filters
router.get(
  '/',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const {
      page = '1',
      limit = '50',
      partnerId,
      country,
      universityId,
      minCommission,
      maxCommission,
      sortBy = 'commissionPercent',
      order = 'desc',
    } = req.query as Record<string, string>;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const where: Record<string, unknown> = { isActive: true };
    if (partnerId) where.partnerId = partnerId;
    if (country) where.country = { contains: country, mode: 'insensitive' };
    if (universityId) where.universityId = universityId;
    if (minCommission) where.commissionPercent = { gte: parseFloat(minCommission) };
    if (maxCommission) {
      where.commissionPercent = {
        ...(where.commissionPercent as object || {}),
        lte: parseFloat(maxCommission),
      };
    }

    const validSortFields: Record<string, string> = {
      commissionPercent: 'commissionPercent',
      commissionAmount: 'commissionAmount',
      tuitionFee: 'tuitionFee',
      updatedAt: 'updatedAt',
    };

    const orderByField = validSortFields[sortBy] || 'commissionPercent';
    const orderDir = order === 'asc' ? 'asc' : 'desc';

    const [records, total] = await Promise.all([
      prisma.commissionRecord.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: [{ [orderByField]: orderDir }, { updatedAt: 'desc' }],
        include: {
          partner: { select: { id: true, name: true, code: true } },
          university: { select: { id: true, name: true, country: true } },
          course: { select: { id: true, name: true } },
        },
      }),
      prisma.commissionRecord.count({ where }),
    ]);

    res.json({
      data: records,
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    });
  })
);

// GET /api/commissions/:id
router.get(
  '/:id',
  asyncHandler(async (_req, res: Response) => {
    const record = await prisma.commissionRecord.findUnique({
      where: { id: _req.params.id },
      include: {
        partner: true,
        university: true,
        course: true,
      },
    });
    if (!record) { res.status(404).json({ error: 'Record not found' }); return; }
    res.json(record);
  })
);

// PUT /api/commissions/:id
router.put(
  '/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const {
      tuitionFee, commissionPercent, commissionAmount,
      tuitionFeeCurrency, commissionCurrency, intake, notes, country,
    } = req.body as {
      tuitionFee?: number; commissionPercent?: number; commissionAmount?: number;
      tuitionFeeCurrency?: string; commissionCurrency?: string; intake?: string;
      notes?: string; country?: string;
    };

    const record = await prisma.commissionRecord.update({
      where: { id: req.params.id },
      data: {
        tuitionFee, commissionPercent, commissionAmount,
        tuitionFeeCurrency, commissionCurrency, intake, notes, country,
      },
      include: {
        partner: { select: { name: true } },
        university: { select: { name: true } },
        course: { select: { name: true } },
      },
    });
    res.json(record);
  })
);

// DELETE /api/commissions/:id
router.delete(
  '/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    await prisma.commissionRecord.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });
    res.json({ message: 'Record deleted successfully' });
  })
);

export default router;
