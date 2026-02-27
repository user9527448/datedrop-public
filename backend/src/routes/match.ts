import { Router } from 'express';
import { prisma } from '../prisma/client.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { runMatching } from '../services/matching.js';

export const matchRouter = Router();

matchRouter.get('/current', authenticate, async (req: AuthRequest, res) => {
  try {
    const currentCycle = await prisma.cycle.findFirst({
      where: { isActive: true },
    });

    if (!currentCycle) {
      return res.json({ hasActiveCycle: false });
    }

    const optIn = await prisma.userOptIn.findUnique({
      where: {
        userId_cycleId: {
          userId: req.userId!,
          cycleId: currentCycle.id,
        },
      },
    });

    const match = await prisma.match.findFirst({
      where: {
        cycleId: currentCycle.id,
        OR: [
          { userId1: req.userId! },
          { userId2: req.userId! },
        ],
      },
      include: {
        user1: {
          select: {
            id: true,
            name: true,
            grade: true,
            major: true,
            avatar: true,
            wechat: true,
            qq: true,
            phone: true,
          },
        },
        user2: {
          select: {
            id: true,
            name: true,
            grade: true,
            major: true,
            avatar: true,
            wechat: true,
            qq: true,
            phone: true,
          },
        },
      },
    });

    const allOptIns = await prisma.userOptIn.findMany({
      where: { cycleId: currentCycle.id, optedIn: true },
      include: { user: { include: { questionnaire: true } } },
    });

    const totalParticipants = allOptIns.filter(
      opt => opt.user.questionnaire?.status === 'COMPLETED'
    ).length;

    const totalMatches = await prisma.match.count({
      where: { cycleId: currentCycle.id },
    });

    const matchedUsersCount = totalMatches * 2;
    const unmatchedCount = totalParticipants - matchedUsersCount;

    const userOptedIn = optIn?.optedIn ?? false;
    
    const now = new Date();
    const matchDate = new Date(currentCycle.matchDate);
    const isMatchDatePassed = now >= matchDate;
    
    const userHasMatch = isMatchDatePassed && !!match;
    const showResults = isMatchDatePassed;
    
    const userIsUnmatched = userOptedIn && !userHasMatch && isMatchDatePassed;

    const unmatchedReasons = userIsUnmatched 
      ? await getUnmatchedReasons(req.userId!, currentCycle.id) 
      : [];

    res.json({
      hasActiveCycle: true,
      cycle: {
        id: currentCycle.id,
        matchDate: currentCycle.matchDate,
        endDate: currentCycle.endDate,
      },
      optedIn: optIn?.optedIn ?? null,
      showResults,
      stats: {
        totalParticipants,
        totalMatches,
        unmatchedCount,
      },
      userStatus: {
        hasMatch: userHasMatch,
        isUnmatched: userIsUnmatched,
        unmatchedReasons,
      },
      match: showResults && match
        ? {
            id: match.id,
            compatibilityScore: match.compatibilityScore,
            matchReasons: JSON.parse(match.matchReasons || '[]'),
            partner:
              match.userId1 === req.userId
                ? match.user2
                : match.user1,
          }
        : null,
    });
  } catch (error) {
    console.error('Get current match error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

async function getUnmatchedReasons(userId: string, cycleId: string): Promise<string[]> {
  const reasons: string[] = [];
  
  const optIns = await prisma.userOptIn.findMany({
    where: { cycleId, optedIn: true },
    include: {
      user: {
        include: { questionnaire: true },
      },
    },
  });

  const user = optIns.find(o => o.userId === userId);
  if (!user?.user.questionnaire) return reasons;

  const userAnswers = JSON.parse(user.user.questionnaire.answers || '{}');
  
  const males = optIns.filter(o => o.user.gender === 'MALE' && o.user.id !== userId);
  const females = optIns.filter(o => o.user.gender === 'FEMALE' && o.user.id !== userId);
  const userGender = user.user.gender;

  const oppositeGender = userGender === 'MALE' ? females : males;
  
  if (oppositeGender.length === 0) {
    reasons.push('没有足够的异性参与匹配');
    return reasons;
  }

  let compatibleCount = 0;
  let checkedCount = 0;

  for (const other of oppositeGender) {
    if (!other.user.questionnaire || other.user.questionnaire.status !== 'COMPLETED') continue;
    
    const otherAnswers = JSON.parse(other.user.questionnaire.answers || '{}');
    
    let isCompatible = true;
    
    if (userAnswers['req1'] === true) {
      const otherSmoking = otherAnswers['ps1'];
      if (otherSmoking === 0 || otherSmoking === 1) isCompatible = false;
    }
    if (userAnswers['req2'] === true) {
      const otherDrinking = otherAnswers['ps2'];
      if (otherDrinking === 0 || otherDrinking === 1) isCompatible = false;
    }
    if (userAnswers['req6'] === true) {
      const otherAA = otherAnswers['ps6'];
      if (otherAA === 0) isCompatible = false;
    }
    
    checkedCount++;
    if (isCompatible) compatibleCount++;
  }

  if (checkedCount === 0) {
    reasons.push('没有找到合适的匹配对象');
  } else if (compatibleCount === 0) {
    reasons.push('你的必选项要求与所有异性参与者都不兼容');
    if (userAnswers['req1'] === true) reasons.push('• 对方不抽烟的要求可能过于严格');
    if (userAnswers['req2'] === true) reasons.push('• 对方不喝酒的要求可能过于严格');
    if (userAnswers['req6'] === true) reasons.push('• 对方必须接受AA制的要求可能过于严格');
  } else {
    reasons.push(`有 ${compatibleCount} 位异性符合你的基本要求`);
    reasons.push('但匹配算法优先匹配了兼容性更高的用户');
  }

  return reasons;
}

matchRouter.post('/opt-in', authenticate, async (req: AuthRequest, res) => {
  try {
    const currentCycle = await prisma.cycle.findFirst({
      where: { isActive: true },
    });

    if (!currentCycle) {
      return res.status(400).json({ error: 'No active cycle' });
    }

    const now = new Date();
    if (now > currentCycle.endDate) {
      return res.status(400).json({ error: 'Opt-in period has ended' });
    }

    const optIn = await prisma.userOptIn.upsert({
      where: {
        userId_cycleId: {
          userId: req.userId!,
          cycleId: currentCycle.id,
        },
      },
      create: {
        userId: req.userId!,
        cycleId: currentCycle.id,
        optedIn: true,
      },
      update: {
        optedIn: true,
      },
    });

    res.json(optIn);
  } catch (error) {
    console.error('Opt-in error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

matchRouter.post('/opt-out', authenticate, async (req: AuthRequest, res) => {
  try {
    const currentCycle = await prisma.cycle.findFirst({
      where: { isActive: true },
    });

    if (!currentCycle) {
      return res.status(400).json({ error: 'No active cycle' });
    }

    // Check if opt-in period has ended
    const now = new Date();
    if (now > currentCycle.endDate) {
      return res.status(400).json({ error: 'Opt-in period has ended' });
    }

    const optIn = await prisma.userOptIn.upsert({
      where: {
        userId_cycleId: {
          userId: req.userId!,
          cycleId: currentCycle.id,
        },
      },
      create: {
        userId: req.userId!,
        cycleId: currentCycle.id,
        optedIn: false,
      },
      update: {
        optedIn: false,
      },
    });

    res.json(optIn);
  } catch (error) {
    console.error('Opt-out error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

matchRouter.get('/history', authenticate, async (req: AuthRequest, res) => {
  try {
    const matches = await prisma.match.findMany({
      where: {
        OR: [
          { userId1: req.userId! },
          { userId2: req.userId! },
        ],
      },
      include: {
        cycle: true,
        user1: {
          select: {
            id: true,
            name: true,
            grade: true,
            major: true,
            avatar: true,
            wechat: true,
            qq: true,
            phone: true,
          },
        },
        user2: {
          select: {
            id: true,
            name: true,
            grade: true,
            major: true,
            avatar: true,
            wechat: true,
            qq: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(
      matches.map((match) => ({
        id: match.id,
        cycle: {
          id: match.cycle.id,
          matchDate: match.cycle.matchDate,
        },
        compatibilityScore: match.compatibilityScore,
        matchReasons: JSON.parse(match.matchReasons || '[]'),
        partner:
          match.userId1 === req.userId
            ? match.user2
            : match.user1,
        createdAt: match.createdAt,
      }))
    );
  } catch (error) {
    console.error('Get match history error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

matchRouter.post('/run-matching', authenticate, async (req: AuthRequest, res) => {
  try {
    const { cycleId } = req.body;

    if (!cycleId) {
      return res.status(400).json({ error: 'cycleId required' });
    }

    await runMatching(cycleId);

    res.json({ message: 'Matching completed' });
  } catch (error) {
    console.error('Run matching error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});


matchRouter.post('/release', authenticate, async (req, res) => {
  try {
    const currentCycle = await prisma.cycle.findFirst({
      where: { isActive: true },
    });

    if (!currentCycle) {
      return res.status(400).json({ error: 'No active cycle' });
    }

    const optIn = await prisma.userOptIn.findFirst({
      where: {
        userId: req.userId!,
        cycleId: currentCycle.id,
      },
    });

    if (!optIn) {
      return res.status(400).json({ error: 'Not opted in any cycle' });
    }

    await prisma.userOptIn.update({
      where: { id: optIn.id },
      data: { optedIn: false },
    });

    res.json({ message: 'Match status released. You can opt-in for next cycle.' });
  } catch (error) {
    console.error('Release match status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});