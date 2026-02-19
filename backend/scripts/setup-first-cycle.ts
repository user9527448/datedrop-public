#!/usr/bin/env node
/**
 * DateDrop 首次匹配周期设置脚本
 * 
 * 使用方法:
 *   cd backend && npx tsx scripts/setup-first-cycle.ts
 * 
 * 功能:
 *   - 创建第一个匹配周期
 *   - 默认设置为今天 21:00 发放匹配结果
 *   - 自动停用其他周期
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function setupFirstCycle() {
  console.log('🎯 DateDrop 首次匹配周期设置');
  console.log('===========================\n');

  try {
    // 1. 检查现有周期
    const existingCycles = await prisma.cycle.count();
    if (existingCycles > 0) {
      console.log(`⚠️  发现 ${existingCycles} 个现有周期`);
      console.log('   请先运行 cleanup-database.ts 清理数据库\n');
      process.exit(1);
    }

    // 2. 计算时间
    const now = new Date();
    const today21 = new Date(now);
    today21.setHours(21, 0, 0, 0);

    // 如果今天21点已过，设置为下周二21点
    let matchDate: Date;
    if (now > today21) {
      const nextTuesday = new Date(now);
      nextTuesday.setDate(now.getDate() + ((2 - now.getDay() + 7) % 7 || 7));
      nextTuesday.setHours(21, 0, 0, 0);
      matchDate = nextTuesday;
      console.log(`⏰ 今天21:00已过，设置匹配时间为下周二 21:00`);
    } else {
      matchDate = today21;
      console.log(`⏰ 设置匹配时间为今天 21:00`);
    }

    // 开始时间为昨天
    const startDate = new Date(matchDate);
    startDate.setDate(matchDate.getDate() - 1);
    startDate.setHours(0, 0, 0, 0);

    // 截止时间为匹配时间
    const endDate = new Date(matchDate);

    console.log('\n📅 周期时间设置:');
    console.log(`   - 开始时间: ${startDate.toLocaleString('zh-CN')}`);
    console.log(`   - 截止时间: ${endDate.toLocaleString('zh-CN')}`);
    console.log(`   - 匹配发放: ${matchDate.toLocaleString('zh-CN')}\n`);

    // 3. 创建周期
    const cycle = await prisma.cycle.create({
      data: {
        startDate,
        endDate,
        matchDate,
        isActive: true,
      },
    });

    console.log('✅ 周期创建成功！');
    console.log(`   ID: ${cycle.id}`);
    console.log(`   状态: 激活\n`);

    // 4. 显示后续步骤
    console.log('📋 后续步骤:');
    console.log('   1. 启动后端服务: npm run dev');
    console.log('   2. 启动前端服务: cd ../frontend && npm run dev');
    console.log('   3. 访问 http://localhost:5173 注册账号');
    console.log('   4. 填写问卷并选择参与匹配');
    console.log('   5. 在匹配时间到达后查看结果\n');

    console.log('🎉 设置完成！系统已准备好进行首次匹配测试');

  } catch (error) {
    console.error('\n❌ 设置失败:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// 如果直接运行此脚本
if (import.meta.url === `file://${process.argv[1]}`) {
  setupFirstCycle();
}

export { setupFirstCycle };
