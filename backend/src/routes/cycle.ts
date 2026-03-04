import { Router } from 'express';
import { prisma } from '../prisma/client.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { getNextTuesday21, getOptInDeadline, getCurrentCycleInfo } from '../utils/date.js';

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

// Get next cycle info (calculated automatically)
cycleRouter.get('/next', async (req, res) => {
  try {
    const cycleInfo = getCurrentCycleInfo();
    res.json(cycleInfo);
  } catch (error) {
    console.error('Get next cycle info error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Auto-create next cycle (for testing or manual trigger)
cycleRouter.post('/auto-create', authenticate, async (req: AuthRequest, res) => {
  try {
    // Admin check
    const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').filter(Boolean);
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    
    if (!user || (adminEmails.length > 0 && !adminEmails.includes(user.email))) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Calculate dates automatically
    const nextMatchDate = getNextTuesday21();
    const optInDeadline = getOptInDeadline(nextMatchDate);
    
    // Start date is 1 day before opt-in deadline
    const startDate = new Date(optInDeadline);
    startDate.setDate(startDate.getDate() - 1);
    
    // End date is the opt-in deadline
    const endDate = new Date(optInDeadline);

    // Deactivate current cycle
    await prisma.cycle.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });

    // Create new cycle
    const cycle = await prisma.cycle.create({
      data: {
        startDate,
        endDate,
        matchDate: nextMatchDate,
        isActive: true,
      },
    });

    console.log(`Auto-created cycle: matchDate=${nextMatchDate.toISOString()}, endDate=${endDate.toISOString()}`);

    res.json(cycle);
  } catch (error) {
    console.error('Auto-create cycle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Manual create cycle (for backward compatibility)
cycleRouter.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    // Admin check
    const adminEmails = (process.env.ADMIN_EMAILS || '').split(',').filter(Boolean);
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    
    if (!user || (adminEmails.length > 0 && !adminEmails.includes(user.email))) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Support both manual dates and auto-calculation
    const { startDate, endDate, matchDate, autoDates } = req.body;
    
    let finalStartDate: Date;
    let finalEndDate: Date;
    let finalMatchDate: Date;

    if (autoDates) {
      // Automatically calculate dates based on Tuesday 21:00
      finalMatchDate = getNextTuesday21();
      finalEndDate = getOptInDeadline(finalMatchDate);
      finalStartDate = new Date(finalEndDate);
      finalStartDate.setDate(finalStartDate.getDate() - 1);
    } else {
      // Use provided dates
      if (!startDate || !endDate || !matchDate) {
        return res.status(400).json({ error: 'startDate, endDate, matchDate required (or set autoDates=true)' });
      }
      finalStartDate = new Date(startDate);
      finalEndDate = new Date(endDate);
      finalMatchDate = new Date(matchDate);
    }

    await prisma.cycle.updateMany({
      where: { isActive: true },
      data: { isActive: false },
    });

    const cycle = await prisma.cycle.create({
      data: {
        startDate: finalStartDate,
        endDate: finalEndDate,
        matchDate: finalMatchDate,
        isActive: true,
      },
    });

    res.json(cycle);
  } catch (error) {
    console.error('Create cycle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
