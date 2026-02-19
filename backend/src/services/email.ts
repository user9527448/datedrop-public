import { prisma } from '../prisma/client.js';

export async function generateVerificationCode(email: string): Promise<string> {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  
  await prisma.emailVerification.create({
    data: {
      email,
      code,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });

  return code;
}

export async function sendVerificationEmail(email: string, code: string): Promise<void> {
  console.log(`[Email] Sending verification code ${code} to ${email}`);
}
