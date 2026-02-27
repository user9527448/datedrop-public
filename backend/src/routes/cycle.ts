import { Router } from 'express';
import { prisma } from '../prisma/client.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

export const cycleRouter = Router();

cycleRouter.get('/', async (req, res) => {
  try {
    const cycles = await prisma.cycle.findMany({
      orderBy: { startDate: 'desc' },
      take: 10,
    });

    res.json(cycles);
  } catch (error) {
    console.error('Get cycles error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

cycleRouter.get('/current', async (req, res) => {
  try {
    const currentCycle = await prisma.cycle.findFirst({
      where: { isActive: true },
    });

    res.json(currentCycle || null);
  } catch (error) {
    console.error('Get current cycle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

cycleRouter.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    // Admin check - could be extended with proper role-based auth
    const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').filter(Boolean);
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    
    if (!user || (adminEmails.length > 0 && !adminEmails.includes(user.email))) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { startDate, endDate, matchDate } = req.body;

    await prisma.cycle.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });

    const cycle = await prisma.cycle.create({
      data: {
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        matchDate: new Date(matchDate),
        isActive: true,
      },
    });

    res.json(cycle);
  } catch (error) {
    console.error('Create cycle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
