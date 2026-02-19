import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const TEST_EMAIL_DOMAIN = '@datedrop.dev.test';

const GENDERS = ['MALE', 'FEMALE', 'OTHER'] as const;
const GRADES = [1, 2, 3, 4, 5, 6];
const MAJORS = [
  '计算机科学', '数学', '物理', '化学', '生物', '工程',
  '经济', '商科', '心理学', '社会学', '文学', '艺术'
];

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateRandomAnswers(): Record<string, number | string | boolean> {
  const answers: Record<string, number | string | boolean> = {};

  for (let i = 1; i <= 20; i++) {
    answers[`v${i}`] = randomInt(1, 7);
  }

  for (let i = 1; i <= 20; i++) {
    answers[`l${i}`] = randomInt(0, 4);
  }

  for (let i = 1; i <= 10; i++) {
    answers[`p${i}`] = randomInt(1, 7);
  }

  for (let i = 1; i <= 10; i++) {
    answers[`r${i}`] = randomInt(0, 4);
  }

  answers['req1'] = Math.random() > 0.3;
  answers['req2'] = Math.random() > 0.3;
  answers['req3'] = Math.random() > 0.5;
  answers['req4'] = Math.random() > 0.5;
  answers['req5'] = Math.random() > 0.3;
  answers['req6'] = Math.random() > 0.4;

  answers['ps1'] = randomInt(0, 3);
  answers['ps2'] = randomInt(0, 3);
  answers['ps3'] = randomInt(0, 4);
  answers['ps4'] = randomInt(0, 4);
  answers['ps5'] = randomInt(0, 4);
  answers['ps6'] = randomInt(0, 4);

  return answers;
}

async function generateTestUsers(count: number): Promise<string[]> {
  console.log(`[测试] 开始生成 ${count} 个测试用户...`);
  
  const userIds: string[] = [];
  
  for (let i = 1; i <= count; i++) {
    const email = `test-${String(i).padStart(3, '0')}${TEST_EMAIL_DOMAIN}`;
    const passwordHash = await bcrypt.hash('test123456', 10);
    
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: `测试用户${i}`,
        gender: randomFrom(GENDERS),
        grade: randomFrom(GRADES),
        major: randomFrom(MAJORS),
        isEmailVerified: true,
      },
    });

    const answers = generateRandomAnswers();
    await prisma.questionnaire.create({
      data: {
        userId: user.id,
        answers: JSON.stringify(answers),
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });

    userIds.push(user.id);
    console.log(`[测试] 用户 ${email} 已创建`);
  }

  console.log(`[测试] ${count} 个测试用户生成完成\n`);
  return userIds;
}

function getNextTuesday21(): Date {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const hours = now.getHours();
  
  const daysUntilTuesday = (2 - dayOfWeek + 7) % 7;
  const daysToAdd = daysUntilTuesday === 0 && hours >= 21 ? 7 : daysUntilTuesday;
  
  const nextTuesday = new Date(now);
  nextTuesday.setDate(now.getDate() + daysToAdd);
  nextTuesday.setHours(21, 0, 0, 0);
  
  return nextTuesday;
}

async function runMatchingTest(): Promise<void> {
  console.log('[匹配] 正在运行匹配算法...\n');

  const testUsers = await prisma.user.findMany({
    where: {
      email: { endsWith: TEST_EMAIL_DOMAIN },
    },
    include: {
      questionnaire: true,
    },
  });

  if (testUsers.length < 2) {
    console.log('[匹配] 测试用户不足，需要至少2个用户');
    return;
  }

  const nextTuesday = getNextTuesday21();
  const cycle = await prisma.cycle.create({
    data: {
      startDate: new Date(),
      endDate: new Date(nextTuesday.getTime() - 60 * 60 * 1000),
      matchDate: nextTuesday,
      isActive: true,
    },
  });

  for (const user of testUsers) {
    await prisma.userOptIn.create({
      data: {
        userId: user.id,
        cycleId: cycle.id,
        optedIn: true,
      },
    });
  }

  // Inline matching logic to avoid import issues
  await runInlineMatching(cycle.id);

  const matches = await prisma.match.findMany({
    where: { cycleId: cycle.id },
  });

  const scores = matches.map(m => m.compatibilityScore);
  const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
  const maxScore = Math.max(...scores);
  const minScore = Math.min(...scores);

  console.log('[结果] 匹配统计:');
  console.log(`  - 总用户数: ${testUsers.length}`);
  console.log(`  - 成功匹配: ${matches.length} 对`);
  console.log(`  - 平均匹配度: ${(avgScore * 100).toFixed(1)}%`);
  console.log(`  - 最高匹配度: ${(maxScore * 100).toFixed(1)}%`);
  console.log(`  - 最低匹配度: ${(minScore * 100).toFixed(1)}%\n`);

  console.log('[结果] 匹配详情 (前5对):');
  for (let i = 0; i < Math.min(5, matches.length); i++) {
    const match = matches[i];
    const user1 = testUsers.find(u => u.id === match.userId1);
    const user2 = testUsers.find(u => u.id === match.userId2);
    const reasons = JSON.parse(match.matchReasons || '[]');
    
    console.log(`\n  匹配 ${i + 1}:`);
    console.log(`    ${user1?.name} ↔ ${user2?.name}`);
    console.log(`    匹配度: ${(match.compatibilityScore * 100).toFixed(1)}%`);
    console.log(`    原因: ${reasons.slice(0, 3).join(', ')}`);
  }

  await prisma.match.deleteMany({ where: { cycleId: cycle.id } }).catch(() => {});
  await prisma.cycle.delete({ where: { id: cycle.id } }).catch(() => {});
  await prisma.userOptIn.deleteMany({
    where: { userId: { in: testUsers.map(u => u.id) } },
  }).catch(() => {});
  console.log('\n[清理] 匹配测试数据已清理');
}

type Answers = Record<string, number | string | boolean>;

const REQUIRED_QUESTIONS = [
  { key: 'req1', personalKey: 'ps1', name: '不抽烟', incompatibleValues: [0, 1] },
  { key: 'req2', personalKey: 'ps2', name: '不喝酒', incompatibleValues: [0, 1] },
  { key: 'req3', personalKey: 'ps3', name: '宗教兼容', incompatibleValues: [0] },
  { key: 'req4', personalKey: 'ps4', name: '政治立场', incompatibleThreshold: 2 },
  { key: 'req5', personalKey: 'ps5', name: '想要孩子', incompatibleValues: [3, 4] },
  { key: 'req6', personalKey: 'ps6', name: 'AA制', incompatibleValues: [0] },
];

function normalizeAnswer(value: number | string | boolean): number {
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'number') return Math.min(7, Math.max(1, value));
  const parsed = parseInt(String(value));
  return isNaN(parsed) ? 3 : Math.min(7, Math.max(1, parsed));
}

function calculateCategorySimilarity(answers1: Answers, answers2: Answers, questions: string[]): number {
  let totalSim = 0;
  let count = 0;

  for (const q of questions) {
    const v1 = normalizeAnswer(answers1[q] ?? 3);
    const v2 = normalizeAnswer(answers2[q] ?? 3);
    const similarity = 1 - (Math.abs(v1 - v2) / 6);
    totalSim += similarity;
    count++;
  }

  return count > 0 ? totalSim / count : 0;
}

function checkRequiredFields(answers1: Answers, answers2: Answers): boolean {
  for (const req of REQUIRED_QUESTIONS) {
    const req1 = answers1[req.key];
    const personal1 = answers1[req.personalKey];
    const req2 = answers2[req.key];
    const personal2 = answers2[req.personalKey];

    if (req1 === true) {
      const p2Val = typeof personal2 === 'number' ? personal2 : 3;
      if (req.incompatibleValues && req.incompatibleValues.includes(p2Val)) {
        return false;
      }
      if (req.incompatibleThreshold !== undefined) {
        if (p2Val > req.incompatibleThreshold) return false;
      }
    }

    if (req2 === true) {
      const p1Val = typeof personal1 === 'number' ? personal1 : 3;
      if (req.incompatibleValues && req.incompatibleValues.includes(p1Val)) {
        return false;
      }
      if (req.incompatibleThreshold !== undefined) {
        if (p1Val > req.incompatibleThreshold) return false;
      }
    }
  }
  return true;
}

function generateReasons(values: number, lifestyle: number, politics: number, romance: number): string[] {
  const reasons: string[] = [];
  if (values > 0.75) reasons.push('核心价值观非常相似');
  else if (values > 0.6) reasons.push('价值观比较契合');
  if (lifestyle > 0.7) reasons.push('生活方式非常匹配');
  else if (lifestyle > 0.5) reasons.push('生活习惯比较合拍');
  if (politics > 0.7) reasons.push('政治立场很接近');
  if (romance > 0.7) reasons.push('恋爱观非常一致');
  else if (romance > 0.5) reasons.push('对感情的期待比较相似');
  return reasons.slice(0, 5);
}

async function runInlineMatching(cycleId: string): Promise<void> {
  const testUsers = await prisma.user.findMany({
    where: { email: { endsWith: TEST_EMAIL_DOMAIN } },
    include: { questionnaire: true },
  });

  const matches: Array<{ userId1: string; userId2: string; score: number; reasons: string[] }> = [];

  const questions = {
    values: Array.from({ length: 20 }, (_, i) => `v${i + 1}`),
    lifestyle: Array.from({ length: 20 }, (_, i) => `l${i + 1}`),
    politics: Array.from({ length: 10 }, (_, i) => `p${i + 1}`),
    romance: Array.from({ length: 10 }, (_, i) => `r${i + 1}`),
  };

  for (let i = 0; i < testUsers.length; i++) {
    for (let j = i + 1; j < testUsers.length; j++) {
      const user1 = testUsers[i];
      const user2 = testUsers[j];
      
      if (user1.gender === user2.gender) continue;
      
      const ans1 = JSON.parse(user1.questionnaire?.answers || '{}');
      const ans2 = JSON.parse(user2.questionnaire?.answers || '{}');

      if (!checkRequiredFields(ans1, ans2)) continue;

      const values = calculateCategorySimilarity(ans1, ans2, questions.values);
      const lifestyle = calculateCategorySimilarity(ans1, ans2, questions.lifestyle);
      const politics = calculateCategorySimilarity(ans1, ans2, questions.politics);
      const romance = calculateCategorySimilarity(ans1, ans2, questions.romance);

      const score = values * 0.4 + lifestyle * 0.3 + politics * 0.2 + romance * 0.1;
      const reasons = generateReasons(values, lifestyle, politics, romance);

      matches.push({ userId1: user1.id, userId2: user2.id, score, reasons });
    }
  }

  const males = testUsers.filter(u => u.gender === 'MALE');
  const females = testUsers.filter(u => u.gender === 'FEMALE');
  console.log(`[匹配] 参与用户统计: 男性 ${males.length}, 女性 ${females.length}`);

  matches.sort((a, b) => b.score - a.score);

  const matched = new Set<string>();
  for (const m of matches) {
    if (matched.has(m.userId1) || matched.has(m.userId2)) continue;
    await prisma.match.create({
      data: {
        userId1: m.userId1,
        userId2: m.userId2,
        cycleId,
        compatibilityScore: m.score,
        matchReasons: JSON.stringify(m.reasons),
      },
    });
    matched.add(m.userId1);
    matched.add(m.userId2);
  }

  const allMatches = await prisma.match.findMany({ where: { cycleId } });
  const scores = allMatches.map(m => m.compatibilityScore);
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  const max = scores.length ? Math.max(...scores) : 0;
  const min = scores.length ? Math.min(...scores) : 0;

  const unmatched = testUsers.length - (allMatches.length * 2);
  console.log('[结果] 匹配统计:');
  console.log(`  - 总用户数: ${testUsers.length}`);
  console.log(`  - 成功匹配: ${allMatches.length} 对`);
  console.log(`  - 轮空用户: ${unmatched} 人`);
  console.log(`  - 平均匹配度: ${(avg * 100).toFixed(1)}%`);
  console.log(`  - 最高匹配度: ${(max * 100).toFixed(1)}%`);
  console.log(`  - 最低匹配度: ${(min * 100).toFixed(1)}%\n`);

  console.log('[结果] 匹配详情 (前5对):');
  for (let i = 0; i < Math.min(5, allMatches.length); i++) {
    const match = allMatches[i];
    const u1 = testUsers.find(u => u.id === match.userId1);
    const u2 = testUsers.find(u => u.id === match.userId2);
    const reasons = JSON.parse(match.matchReasons || '[]');
    console.log(`\n  匹配 ${i + 1}:`);
    console.log(`    ${u1?.name} ↔ ${u2?.name}`);
    console.log(`    匹配度: ${(match.compatibilityScore * 100).toFixed(1)}%`);
    console.log(`    原因: ${reasons.slice(0, 3).join(', ')}`);
  }

  await prisma.match.deleteMany({ where: { cycleId } });
  await prisma.cycle.delete({ where: { id: cycleId } });
  await prisma.userOptIn.deleteMany({
    where: { userId: { in: testUsers.map(u => u.id) } },
  });
  console.log('\n[清理] 匹配测试数据已清理');
}

async function cleanupTestData(): Promise<void> {
  console.log('[清理] 开始清理测试数据...\n');

  const testUsers = await prisma.user.findMany({
    where: {
      email: { endsWith: TEST_EMAIL_DOMAIN },
    },
  });

  if (testUsers.length === 0) {
    console.log('[清理] 没有找到测试用户');
    return;
  }

  for (const user of testUsers) {
    await prisma.questionnaire.deleteMany({
      where: { userId: user.id },
    });
    await prisma.userOptIn.deleteMany({
      where: { userId: user.id },
    });
    await prisma.match.deleteMany({
      where: {
        OR: [
          { userId1: user.id },
          { userId2: user.id },
        ],
      },
    });
  }

  await prisma.user.deleteMany({
    where: {
      email: { endsWith: TEST_EMAIL_DOMAIN },
    },
  });

  console.log(`[清理] 已删除 ${testUsers.length} 个测试用户`);
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--clean')) {
    await cleanupTestData();
    return;
  }

  if (args.includes('--generate')) {
    const idx = args.indexOf('--generate');
    const count = parseInt(args[idx + 1]) || 10;
    await generateTestUsers(count);
    return;
  }

  console.log('\n========== DateDrop 匹配算法测试 ==========\n');
  
  const userCount = 20;
  await generateTestUsers(userCount);
  
  await runMatchingTest();
  
  await cleanupTestData();
  
  console.log('\n=============== 测试完成 ===============\n');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
