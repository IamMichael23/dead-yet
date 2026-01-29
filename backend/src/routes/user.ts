import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// Get current user profile
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        email: true,
        name: true,
        checkInEnabled: true,
        checkInTime: true,
        gracePeriodMins: true,
        checkInDays: true,
        lastCheckIn: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

// Update user settings
router.patch('/settings', authenticate, async (req: AuthRequest, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { name, checkInEnabled, checkInTime, gracePeriodMins, checkInDays } = req.body;

  try {
    const user = await prisma.user.update({
      where: { id: req.userId },
      data: {
        ...(name !== undefined && { name }),
        ...(checkInEnabled !== undefined && { checkInEnabled }),
        ...(checkInTime !== undefined && { checkInTime }),
        ...(gracePeriodMins !== undefined && { gracePeriodMins }),
        ...(checkInDays !== undefined && { checkInDays: checkInDays.join(',') }),
      },
      select: {
        id: true,
        email: true,
        name: true,
        checkInEnabled: true,
        checkInTime: true,
        gracePeriodMins: true,
        checkInDays: true,
      },
    });

    res.json(user);
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// Register push token
router.post('/push-token', authenticate, async (req: AuthRequest, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { token, platform } = req.body;

  if (!token || !platform) {
    return res.status(400).json({ error: 'Token and platform required' });
  }

  try {
    await prisma.pushToken.upsert({
      where: { token },
      update: { userId: req.userId!, platform },
      create: { userId: req.userId!, token, platform },
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Push token error:', error);
    res.status(500).json({ error: 'Failed to register push token' });
  }
});

export default router;
