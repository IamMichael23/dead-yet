import { Router, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth';
import { sendEmergencyAlerts } from '../services/alerts';

const router = Router();

// Record a check-in
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const { source = 'app' } = req.body;

  try {
    const now = new Date();

    // Create check-in record
    await prisma.checkIn.create({
      data: {
        userId: req.userId!,
        source,
        timestamp: now,
      },
    });

    // Update user's last check-in time and clear any pending alerts
    await prisma.user.update({
      where: { id: req.userId },
      data: {
        lastCheckIn: now,
        alertSentAt: null, // Clear alert status
      },
    });

    res.json({
      success: true,
      checkInTime: now.toISOString(),
      message: "You're alive! 💀",
    });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ error: 'Check-in failed' });
  }
});

// Get check-in history
router.get('/history', authenticate, async (req: AuthRequest, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;
  const limit = Math.min(parseInt(req.query.limit as string) || 30, 100);

  try {
    const checkIns = await prisma.checkIn.findMany({
      where: { userId: req.userId },
      orderBy: { timestamp: 'desc' },
      take: limit,
    });

    res.json(checkIns);
  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({ error: 'Failed to get history' });
  }
});

// Get check-in status
router.get('/status', authenticate, async (req: AuthRequest, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        contacts: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const now = new Date();
    const lastCheckIn = user.lastCheckIn;
    
    // Calculate next check-in time
    const [hours, minutes] = user.checkInTime.split(':').map(Number);
    const nextCheckIn = new Date();
    nextCheckIn.setHours(hours, minutes, 0, 0);
    if (nextCheckIn <= now) {
      nextCheckIn.setDate(nextCheckIn.getDate() + 1);
    }

    // Check if overdue
    let isOverdue = false;
    if (user.checkInEnabled && lastCheckIn) {
      const todayCheckIn = new Date();
      todayCheckIn.setHours(hours, minutes, 0, 0);
      
      const graceEnd = new Date(todayCheckIn.getTime() + user.gracePeriodMins * 60 * 1000);
      isOverdue = now > graceEnd && lastCheckIn < todayCheckIn;
    }

    res.json({
      checkInEnabled: user.checkInEnabled,
      lastCheckIn: lastCheckIn?.toISOString() || null,
      nextCheckIn: nextCheckIn.toISOString(),
      gracePeriodMins: user.gracePeriodMins,
      isOverdue,
      contactCount: user.contacts.length,
      alertSentAt: user.alertSentAt?.toISOString() || null,
    });
  } catch (error) {
    console.error('Status error:', error);
    res.status(500).json({ error: 'Failed to get status' });
  }
});

// Panic button - immediate alert
router.post('/panic', authenticate, async (req: AuthRequest, res: Response) => {
  const prisma: PrismaClient = req.app.locals.prisma;

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { contacts: true },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.contacts.length === 0) {
      return res.status(400).json({ error: 'No emergency contacts configured' });
    }

    // Record panic check-in
    await prisma.checkIn.create({
      data: {
        userId: req.userId!,
        source: 'panic',
      },
    });

    // Send alerts immediately
    await sendEmergencyAlerts(user, user.contacts, 'PANIC');

    // Update alert sent time
    await prisma.user.update({
      where: { id: req.userId },
      data: { alertSentAt: new Date() },
    });

    res.json({
      success: true,
      message: 'Emergency alerts sent to all contacts',
      contactsNotified: user.contacts.length,
    });
  } catch (error) {
    console.error('Panic error:', error);
    res.status(500).json({ error: 'Failed to send panic alert' });
  }
});

export default router;
