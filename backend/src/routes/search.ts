import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate);

// GET /api/search?q=coventry&type=university,course,country
router.get(
  '/',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const {
      q,
      country,
      partnerId,
      universityId,
      minCommission,
      maxCommission,
      course,
      page = '1',
      limit = '50',
    } = req.query as Record<string, string>;

    if (!q && !country && !partnerId && !universityId && !course) {
      res.status(400).json({ error: 'At least one search parameter is required' });
      return;
    }

    const pageNum = parseInt(page);
    const limitNum = Math.min(parseInt(limit), 200);
    const skip = (pageNum - 1) * limitNum;

    // Build dynamic where clause
    const where: Record<string, unknown> = { isActive: true };

    if (partnerId) where.partnerId = partnerId;
    if (country) where.country = { contains: country, mode: 'insensitive' };

    if (minCommission || maxCommission) {
      where.commissionPercent = {};
      if (minCommission) (where.commissionPercent as Record<string, number>).gte = parseFloat(minCommission);
      if (maxCommission) (where.commissionPercent as Record<string, number>).lte = parseFloat(maxCommission);
    }

    const orConditions: unknown[] = [];

    if (q) {
      orConditions.push(
        { university: { name: { contains: q, mode: 'insensitive' } } },
        { course: { name: { contains: q, mode: 'insensitive' } } },
        { country: { contains: q, mode: 'insensitive' } }
      );
    }

    if (universityId) {
      where.universityId = universityId;
    }

    if (course) {
      orConditions.push({ course: { name: { contains: course, mode: 'insensitive' } } });
    }

    if (orConditions.length > 0) {
      where.OR = orConditions;
    }

    const [records, total] = await Promise.all([
      prisma.commissionRecord.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: [
          { commissionPercent: 'desc' },
          { commissionAmount: 'desc' },
          { updatedAt: 'desc' },
        ],
        include: {
          partner: { select: { id: true, name: true, code: true } },
          university: { select: { id: true, name: true, country: true } },
          course: { select: { id: true, name: true, level: true } },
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
      query: q,
    });
  })
);

// GET /api/search/universities - Autocomplete
router.get(
  '/universities',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { q } = req.query as { q: string };
    const universities = await prisma.university.findMany({
      where: q ? { name: { contains: q, mode: 'insensitive' } } : {},
      take: 20,
      orderBy: { name: 'asc' },
      select: { id: true, name: true, country: true },
    });
    res.json(universities);
  })
);

// GET /api/search/courses - Autocomplete
router.get(
  '/courses',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { q, universityId } = req.query as { q?: string; universityId?: string };
    const courses = await prisma.course.findMany({
      where: {
        ...(q ? { name: { contains: q, mode: 'insensitive' } } : {}),
        ...(universityId ? { universityId } : {}),
      },
      take: 20,
      orderBy: { name: 'asc' },
      select: { id: true, name: true, university: { select: { name: true } } },
    });
    res.json(courses);
  })
);

// GET /api/search/compare/:universityId - Compare partners for a university
router.get(
  '/compare/:universityId',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { universityId } = req.params;
    const { courseId } = req.query as { courseId?: string };

    const where: Record<string, unknown> = {
      universityId,
      isActive: true,
    };
    if (courseId) where.courseId = courseId;

    const records = await prisma.commissionRecord.findMany({
      where,
      orderBy: [
        { commissionPercent: 'desc' },
        { commissionAmount: 'desc' },
      ],
      include: {
        partner: { select: { id: true, name: true, code: true, contactEmail: true } },
        university: { select: { id: true, name: true, country: true } },
        course: { select: { id: true, name: true } },
      },
    });

    const university = await prisma.university.findUnique({
      where: { id: universityId },
    });

    res.json({ university, records });
  })
);

export default router;
