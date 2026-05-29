import { Router, Response } from 'express';
import prisma from '../utils/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate);

// GET /api/dashboard/stats
router.get(
  '/stats',
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    const [
      totalPartners,
      totalUniversities,
      totalCourses,
      totalCommissionRecords,
      recentUploads,
      topOpportunities,
      uploadsByStatus,
      countriesCount,
    ] = await Promise.all([
      prisma.partner.count({ where: { isActive: true } }),
      prisma.university.count(),
      prisma.course.count(),
      prisma.commissionRecord.count({ where: { isActive: true } }),
      prisma.uploadHistory.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          partner: { select: { name: true } },
          user: { select: { name: true } },
        },
      }),
      prisma.commissionRecord.findMany({
        where: { isActive: true, commissionPercent: { not: null } },
        take: 10,
        orderBy: { commissionPercent: 'desc' },
        include: {
          partner: { select: { name: true, code: true } },
          university: { select: { name: true, country: true } },
          course: { select: { name: true } },
        },
      }),
      prisma.uploadHistory.groupBy({
        by: ['status'],
        _count: { id: true },
      }),
      prisma.commissionRecord.groupBy({
        by: ['country'],
        where: { isActive: true, country: { not: null } },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 10,
      }),
    ]);

    res.json({
      stats: {
        totalPartners,
        totalUniversities,
        totalCourses,
        totalCommissionRecords,
      },
      recentUploads,
      topOpportunities,
      uploadsByStatus: uploadsByStatus.reduce(
        (acc: Record<string, number>, item) => {
          acc[item.status] = item._count.id;
          return acc;
        },
        {}
      ),
      topCountries: countriesCount,
    });
  })
);

// GET /api/dashboard/activity
router.get(
  '/activity',
  asyncHandler(async (_req, res: Response) => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const uploads = await prisma.uploadHistory.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true, status: true, importedRows: true, updatedRows: true },
    });

    res.json(uploads);
  })
);

export default router;
