import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma/client.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { questionnaireQuestions, QuestionnaireAnswers } from '../services/questionnaireData.js';

export const questionnaireRouter = Router();

questionnaireRouter.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const questionnaire = await prisma.questionnaire.findUnique({
      where: { userId: req.userId },
    });

    res.json({
      questions: questionnaireQuestions,
      status: questionnaire?.status || 'NOT_STARTED',
      answers: questionnaire?.answers ? JSON.parse(questionnaire.answers) : {},
    });
  } catch (error) {
    console.error('Get questionnaire error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const submitSchema = z.object({
  answers: z.record(z.union([z.number(), z.string(), z.boolean()])),
  status: z.enum(['IN_PROGRESS', 'COMPLETED']),
});

questionnaireRouter.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { answers, status } = submitSchema.parse(req.body);

    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const questionnaire = await prisma.questionnaire.upsert({
      where: { userId },
      create: {
        userId,
        answers: JSON.stringify(answers),
        status,
        completedAt: status === 'COMPLETED' ? new Date() : null,
      },
      update: {
        answers: JSON.stringify(answers),
        status,
        completedAt: status === 'COMPLETED' ? new Date() : undefined,
      },
    });

    res.json(questionnaire);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Submit questionnaire error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

questionnaireRouter.get('/status', authenticate, async (req: AuthRequest, res) => {
  try {
    const questionnaire = await prisma.questionnaire.findUnique({
      where: { userId: req.userId },
    });

    res.json({
      status: questionnaire?.status || 'NOT_STARTED',
      completedAt: questionnaire?.completedAt,
    });
  } catch (error) {
    console.error('Get questionnaire status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
