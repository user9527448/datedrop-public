import { prisma } from '../prisma/client.js';

type Answers = Record<string, number | string | boolean>;

interface UserProfile {
  id: string;
  answers: Answers;
  gender: string;
}

interface MatchScore {
  userId1: string;
  userId2: string;
  totalScore: number;
  categoryScores: {
    values: number;
    lifestyle: number;
    politics: number;
    romance: number;
  };
  reasons: string[];
}

interface WeightedPreference {
  category: string;
  weight: number;
  questions: string[];
}

const PREFERENCE_WEIGHTS: WeightedPreference[] = [
  {
    category: 'values',
    weight: 0.40,
    questions: ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10',
                'v11', 'v12', 'v13', 'v14', 'v15', 'v16', 'v17', 'v18', 'v19', 'v20'],
  },
  {
    category: 'lifestyle',
    weight: 0.30,
    questions: ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9', 'l10',
                'l11', 'l12', 'l13', 'l14', 'l15', 'l16', 'l17', 'l18', 'l19', 'l20'],
  },
  {
    category: 'politics',
    weight: 0.20,
    questions: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10'],
  },
  {
    category: 'romance',
    weight: 0.10,
    questions: ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10'],
  },
];

const REQUIRED_QUESTIONS = [
  { key: 'req1', personalKey: 'ps1', name: '不抽烟', question: '对方必须不抽烟', incompatibleValues: [0, 1] },
  { key: 'req2', personalKey: 'ps2', name: '不喝酒', question: '对方必须不喝酒或偶尔喝', incompatibleValues: [0, 1] },
  { key: 'req3', personalKey: 'ps3', name: '宗教', question: '对方宗教信仰与自己兼容', incompatibleValues: [0] },
  { key: 'req4', personalKey: 'ps4', name: '政治立场', question: '对方政治立场与自己相近', incompatibleThreshold: 2 },
  { key: 'req5', personalKey: 'ps5', name: '孩子', question: '对方想要孩子', incompatibleValues: [3, 4] },
  { key: 'req6', personalKey: 'ps6', name: 'AA制', question: '对方接受恋爱AA制', incompatibleValues: [0] },
];

function normalizeAnswer(value: number | string | boolean): number {
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'number') return Math.min(7, Math.max(1, value));
  const parsed = parseInt(String(value));
  return isNaN(parsed) ? 3 : Math.min(7, Math.max(1, parsed));
}

function calculateCategorySimilarity(
  answers1: Answers,
  answers2: Answers,
  questions: string[]
): { score: number; details: string[] } {
  let totalDiff = 0;
  let count = 0;
  const details: string[] = [];

  for (const q of questions) {
    const v1 = normalizeAnswer(answers1[q] ?? 3);
    const v2 = normalizeAnswer(answers2[q] ?? 3);
    
    const diff = Math.abs(v1 - v2);
    const similarity = 1 - (diff / 6);
    
    totalDiff += similarity;
    count++;
    
    if (v1 === v2 && count <= 2) {
      details.push(`在相关问题上看法一致`);
    }
  }

  return {
    score: count > 0 ? totalDiff / count : 0,
    details
  };
}

function calculateLifestyleCompatibility(
  answers1: Answers,
  answers2: Answers
): number {
  const keyQuestions = ['l1', 'l2', 'l3', 'l4', 'l5', 'l15'];
  let score = 0;
  
  for (const q of keyQuestions) {
    const v1 = normalizeAnswer(answers1[q] ?? 3);
    const v2 = normalizeAnswer(answers2[q] ?? 3);
    const diff = Math.abs(v1 - v2);
    
    if (diff <= 1) score += 1;
    else if (diff <= 2) score += 0.5;
  }
  
  return score / keyQuestions.length;
}

function checkRequiredFields(
  answers1: Answers,
  answers2: Answers
): { passed: boolean; failed: string[] } {
  const failed: string[] = [];
  
  for (const req of REQUIRED_QUESTIONS) {
    const req1 = answers1[req.key];
    const personal1 = answers1[req.personalKey];
    const req2 = answers2[req.key];
    const personal2 = answers2[req.personalKey];
    
    if (req1 === true) {
      const p2Val = typeof personal2 === 'number' ? personal2 : 3;
      if (req.incompatibleValues && req.incompatibleValues.includes(p2Val)) {
        failed.push(req.name);
      } else if (req.incompatibleThreshold !== undefined) {
        if (p2Val > req.incompatibleThreshold) failed.push(req.name);
      }
    }
    
    if (req2 === true) {
      const p1Val = typeof personal1 === 'number' ? personal1 : 3;
      if (req.incompatibleValues && req.incompatibleValues.includes(p1Val)) {
        failed.push(req.name);
      } else if (req.incompatibleThreshold !== undefined) {
        if (p1Val > req.incompatibleThreshold) failed.push(req.name);
      }
    }
  }
  
  return { passed: failed.length === 0, failed };
}

function calculateBonusPoints(
  answers1: Answers,
  answers2: Answers
): number {
  let bonus = 0;
  
  if (answers1['l3'] === answers2['l3']) bonus += 0.02;
  if (answers1['l4'] === answers2['l4']) bonus += 0.02;
  if (answers1['r1'] === answers2['r1']) bonus += 0.02;
  if (answers1['r5'] === answers2['r5']) bonus += 0.02;
  
  const v1_1 = normalizeAnswer(answers1['v1'] ?? 3);
  const v1_2 = normalizeAnswer(answers2['v1'] ?? 3);
  if (Math.abs(v1_1 - v1_2) <= 1) bonus += 0.02;
  
  return Math.min(0.1, bonus);
}

function generateMatchReasons(
  answers1: Answers,
  answers2: Answers,
  categoryScores: MatchScore['categoryScores']
): string[] {
  const reasons: string[] = [];
  
  if (categoryScores.values > 0.75) {
    reasons.push('你们的核心价值观非常相似');
  } else if (categoryScores.values > 0.6) {
    reasons.push('你们的价值观比较契合');
  }
  
  if (categoryScores.lifestyle > 0.7) {
    reasons.push('生活方式非常匹配');
  } else if (categoryScores.lifestyle > 0.5) {
    reasons.push('生活习惯比较合拍');
  }
  
  if (categoryScores.politics > 0.7) {
    reasons.push('政治立场很接近');
  } else if (categoryScores.politics > 0.5) {
    reasons.push('对社会议题的看法有一定共识');
  }
  
  if (categoryScores.romance > 0.7) {
    reasons.push('恋爱观非常一致');
  } else if (categoryScores.romance > 0.5) {
    reasons.push('对感情的期待比较相似');
  }
  
  const l3_1 = answers1['l3'];
  const l3_2 = answers2['l3'];
  if (l3_1 === l3_2) {
    reasons.push('社交频率相同');
  }
  
  const l4_1 = answers1['l4'];
  const l4_2 = answers2['l4'];
  if (l4_1 === l4_2) {
    reasons.push('喜欢的生活方式相似');
  }
  
  const r1_1 = answers1['r1'];
  const r1_2 = answers2['r1'];
  if (r1_1 === r1_2) {
    reasons.push('都在认真寻找恋爱关系');
  }
  
  return reasons.slice(0, 5);
}

function calculateMutualPreference(
  user1: UserProfile,
  user2: UserProfile,
  allUsers: UserProfile[]
): number {
  const user1Score = estimateUserPreference(user2, user1, allUsers);
  const user2Score = estimateUserPreference(user1, user2, allUsers);
  
  return (user1Score + user2Score) / 2;
}

function estimateUserPreference(
  currentUser: UserProfile,
  candidate: UserProfile,
  allUsers: UserProfile[]
): number {
  const candidateAnswers = candidate.answers;
  let totalScore = 0;
  let count = 0;
  
  for (const pref of PREFERENCE_WEIGHTS) {
    const categoryScore = calculateCategorySimilarity(
      currentUser.answers,
      candidateAnswers,
      pref.questions
    ).score;
    totalScore += categoryScore * pref.weight;
    count++;
  }
  
  return count > 0 ? totalScore : 0;
}

export async function runEnhancedMatching(cycleId: string): Promise<void> {
  const optIns = await prisma.userOptIn.findMany({
    where: { cycleId, optedIn: true },
    include: {
      user: {
        include: { questionnaire: true },
      },
    },
  });

  const eligibleUsers = optIns
    .filter(opt => opt.user.questionnaire?.status === 'COMPLETED')
    .map(opt => ({
      id: opt.user.id,
      answers: JSON.parse(opt.user.questionnaire!.answers || '{}'),
      gender: opt.user.gender,
    }));

  const n = eligibleUsers.length;
  if (n < 2) return;

  const males = eligibleUsers.filter(u => u.gender === 'MALE');
  const females = eligibleUsers.filter(u => u.gender === 'FEMALE');
  const others = eligibleUsers.filter(u => u.gender === 'OTHER');

  console.log(`[匹配] 参与用户统计: 男性 ${males.length}, 女性 ${females.length}, 其他 ${others.length}`);

  const allScores: MatchScore[] = [];

  const potentialMatches = [...males, ...females, ...others];
  
  for (let i = 0; i < potentialMatches.length; i++) {
    for (let j = i + 1; j < potentialMatches.length; j++) {
      const user1 = potentialMatches[i];
      const user2 = potentialMatches[j];

      if (user1.gender === user2.gender) continue;

      const { passed, failed } = checkRequiredFields(user1.answers, user2.answers);
      if (!passed) continue;

      const categoryScores: MatchScore['categoryScores'] = {
        values: 0,
        lifestyle: 0,
        politics: 0,
        romance: 0,
      };

      for (const pref of PREFERENCE_WEIGHTS) {
        const result = calculateCategorySimilarity(
          user1.answers,
          user2.answers,
          pref.questions
        );
        categoryScores[pref.category as keyof typeof categoryScores] = result.score;
      }

      const lifestyleBonus = calculateLifestyleCompatibility(
        user1.answers,
        user2.answers
      );

      let totalScore =
        categoryScores.values * 0.4 +
        categoryScores.lifestyle * 0.3 +
        categoryScores.politics * 0.2 +
        categoryScores.romance * 0.1;

      totalScore += lifestyleBonus * 0.05;
      totalScore += calculateBonusPoints(user1.answers, user2.answers);

      const reasons = generateMatchReasons(user1.answers, user2.answers, categoryScores);

      allScores.push({
        userId1: user1.id,
        userId2: user2.id,
        totalScore: Math.min(1, totalScore),
        categoryScores,
        reasons,
      });
    }
  }

  allScores.sort((a, b) => b.totalScore - a.totalScore);

  const matchedUsers = new Set<string>();
  const finalMatches: MatchScore[] = [];

  for (const score of allScores) {
    if (matchedUsers.has(score.userId1) || matchedUsers.has(score.userId2)) {
      continue;
    }

    const mutualPref = calculateMutualPreference(
      { id: score.userId1, answers: {}, gender: '' },
      { id: score.userId2, answers: {}, gender: '' },
      eligibleUsers
    );

    const finalScore = score.totalScore * 0.7 + mutualPref * 0.3;

    finalMatches.push({
      ...score,
      totalScore: finalScore,
    });

    matchedUsers.add(score.userId1);
    matchedUsers.add(score.userId2);
  }

  finalMatches.sort((a, b) => b.totalScore - a.totalScore);

  const unmatchedCount = eligibleUsers.length - (finalMatches.length * 2);
  console.log(`[匹配] 成功匹配: ${finalMatches.length} 对, 轮空用户: ${unmatchedCount} 人`);

  if (unmatchedCount > 0) {
    const maleMatched = finalMatches.filter(m => 
      males.some(u => u.id === m.userId1) || males.some(u => u.id === m.userId2)
    ).length;
    const femaleMatched = finalMatches.filter(m => 
      females.some(u => u.id === m.userId1) || females.some(u => u.id === m.userId2)
    ).length;
    console.log(`[匹配] 男性匹配: ${maleMatched * 2}/${males.length}, 女性匹配: ${femaleMatched * 2}/${females.length}`);
  }

  for (const match of finalMatches) {
    await prisma.match.create({
      data: {
        userId1: match.userId1,
        userId2: match.userId2,
        cycleId,
        compatibilityScore: match.totalScore,
        matchReasons: JSON.stringify(match.reasons),
      },
    });
  }
}

export async function runMatching(cycleId: string): Promise<void> {
  return runEnhancedMatching(cycleId);
}
