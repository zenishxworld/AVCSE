import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../utils/prisma';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
router.use(authenticate, requireAdmin);

// GET /api/admin/users
router.get(
  '/users',
  asyncHandler(async (_req, res: Response) => {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, email: true, name: true, role: true,
        isActive: true, lastLoginAt: true, createdAt: true,
        _count: { select: { uploadHistory: true } },
      },
    });
    res.json(users);
  })
);

// PUT /api/admin/users/:id
router.put(
  '/users/:id',
  asyncHandler(async (req, res: Response) => {
    const { name, role, isActive, password } = req.body as {
      name?: string; role?: string; isActive?: boolean; password?: string;
    };
    const updateData: Record<string, unknown> = { name, role, isActive };
    if (password) {
      updateData.password = await bcrypt.hash(password, 12);
    }
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: updateData,
      select: { id: true, email: true, name: true, role: true, isActive: true },
    });
    res.json(user);
  })
);

// DELETE /api/admin/users/:id
router.delete(
  '/users/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    if (req.params.id === req.user!.id) {
      res.status(400).json({ error: 'Cannot delete your own account' });
      return;
    }
    await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });
    res.json({ message: 'User deactivated' });
  })
);

// GET /api/admin/audit-logs
router.get(
  '/audit-logs',
  asyncHandler(async (req, res: Response) => {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.auditLog.count(),
    ]);
    res.json({ data: logs, total, page, limit, pages: Math.ceil(total / limit) });
  })
);

// DELETE /api/admin/commissions/:id (hard delete)
router.delete(
  '/commissions/:id',
  asyncHandler(async (_req, res: Response) => {
    await prisma.commissionRecord.delete({ where: { id: _req.params.id } });
    res.json({ message: 'Record permanently deleted' });
  })
);

// GET /api/admin/stats
router.get(
  '/stats',
  asyncHandler(async (_req, res: Response) => {
    const stats = await prisma.$transaction([
      prisma.user.count(),
      prisma.partner.count(),
      prisma.commissionRecord.count(),
      prisma.uploadHistory.count({ where: { status: 'FAILED' } }),
    ]);
    res.json({
      totalUsers: stats[0],
      totalPartners: stats[1],
      totalRecords: stats[2],
      failedUploads: stats[3],
    });
  })
);

export default router;
