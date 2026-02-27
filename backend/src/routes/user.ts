import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../prisma/client.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

export const userRouter = Router();

const updateProfileSchema = z.object({
  name: z.string().min(1).optional(),
  avatar: z.string().url().optional(),
  bio: z.string().max(500).optional(),
  major: z.string().min(1).optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).optional(),
  grade: z.number().min(1).max(6).optional(),
  wechat: z.string().optional(),
  qq: z.string().optional(),
  phone: z.string().optional(),
}).refine((data) => {
  if (data.wechat !== undefined || data.qq !== undefined || data.phone !== undefined) {
    return data.wechat || data.qq || data.phone;
  }
  return true;
}, {
  message: '请至少填写一种联系方式（微信、QQ或电话）',
});

userRouter.get('/me', authenticate, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        email: true,
        name: true,
        gender: true,
        grade: true,
        major: true,
        avatar: true,
        bio: true,
        wechat: true,
        qq: true,
        phone: true,
        isEmailVerified: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

userRouter.patch('/me', authenticate, async (req: AuthRequest, res) => {
  try {
    const data = updateProfileSchema.parse(req.body);

    const user = await prisma.user.update({
      where: { id: req.userId },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        gender: true,
        grade: true,
        major: true,
        avatar: true,
        bio: true,
        wechat: true,
        qq: true,
        phone: true,
        isEmailVerified: true,
      },
    });

    res.json(user);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
