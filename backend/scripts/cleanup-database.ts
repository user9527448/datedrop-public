#!/usr/bin/env node
/**
 * DateDrop 数据库清理脚本
 * 
 * 使用方法:
 *   cd backend && npx tsx scripts/cleanup-database.ts
 * 
 * 功能:
 *   - 删除所有匹配结果 (matches)
 *   - 删除所有匹配周期 (cycles)
 *   - 删除所有用户参与记录 (user_opt_ins)
 *   - 保留用户账号和问卷数据
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanupDatabase() {
  console.log('🧹 DateDrop 数据库清理工具');
  console.log('========================\n');

  try {
    // 1. 获取当前统计
    const matchCount = await prisma.match.count();
    const cycleCount = await prisma.cycle.count();
    const optInCount = await prisma.userOptIn.count();

    console.log('📊 当前数据状态:');
    console.log(`   - 匹配结果: ${matchCount} 条`);
    console.log(`   - 匹配周期: ${cycleCount} 个`);
    console.log(`   - 参与记录: ${optInCount} 条\n`);

    // 2. 确认清理
    if (matchCount === 0 && cycleCount === 0 && optInCount === 0) {
      console.log('✅ 数据库已经是干净状态，无需清理');
      return;
    }

    console.log('⚠️  即将删除以上所有数据...\n');

    // 3. 执行清理（按照外键依赖顺序）
    console.log('🗑️  正在清理数据...');

    await prisma.$transaction([
      // 先删除匹配结果
      prisma.match.deleteMany({}),
      console.log('   ✓ 已删除所有匹配结果'),

      // 再删除用户参与记录
      prisma.userOptIn.deleteMany({}),
      console.log('   ✓ 已删除所有参与记录'),

      // 最后删除周期
      prisma.cycle.deleteMany({}),
      console.log('   ✓ 已删除所有匹配周期'),
    ]);

    // 4. 验证清理结果
    const remainingMatches = await prisma.match.count();
    const remainingCycles = await prisma.cycle.count();
    const remainingOptIns = await prisma.userOptIn.count();

    console.log('\n✅ 清理完成！');
    console.log('📊 剩余数据:');
    console.log(`   - 匹配结果: ${remainingMatches} 条`);
    console.log(`   - 匹配周期: ${remainingCycles} 个`);
    console.log(`   - 参与记录: ${remainingOptIns} 条\n`);

    // 5. 显示保留的用户数据
    const userCount = await prisma.user.count();
    const questionnaireCount = await prisma.questionnaire.count();
    console.log('💾 保留数据:');
    console.log(`   - 用户账号: ${userCount} 个`);
    console.log(`   - 问卷数据: ${questionnaireCount} 份\n`);

    console.log('🎉 数据库清理成功！');
    console.log('\n接下来你可以运行 setup-first-cycle.ts 创建第一个匹配周期');

  } catch (error) {
    console.error('\n❌ 清理失败:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// 如果直接运行此脚本
if (import.meta.url === `file://${process.argv[1]}`) {
  cleanupDatabase();
}

export { cleanupDatabase };
