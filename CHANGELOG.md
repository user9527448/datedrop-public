# DateDrop 开发日志

## 2026-02-19 [补丁]

### 已修复问题

#### 1. 登录接口不返回联系方式问题

**问题描述**：
- 用户在个人资料页面编辑联系方式（wechat/qq/phone）后保存成功
- 但重新登录后看不到之前编辑的联系方式
- 匹配对象也无法看到对方的联系方式

**根本原因**：
- 后端登录 API (`/api/auth/login`) 返回的用户信息缺少 wechat/qq/phone 字段
- `auth.ts` 中的登录响应只返回了基础字段，没有包含新增的联系方式字段

**修复措施**：
1. 修改 `backend/src/routes/auth.ts` 第104-117行
2. 在登录响应中添加 wechat、qq、phone 字段

**代码变更**：
```typescript
// backend/src/routes/auth.ts - 登录响应添加联系方式字段
res.json({
  user: {
    id: user.id,
    email: user.email,
    name: user.name,
    gender: user.gender,
    grade: user.grade,
    major: user.major,
    avatar: user.avatar,
    bio: user.bio,
    + wechat: user.wechat,
    + qq: user.qq,
    + phone: user.phone,
    isEmailVerified: user.isEmailVerified,
  },
  token,
});
```

**相关文件**：
- `backend/src/routes/auth.ts`

---

## 2026-02-17

### 已修复问题

#### 1. 匹配结果提前显示问题

**问题描述**：
- 用户反映在周二21:00之前访问Match页面就能看到匹配结果
- 匹配结果不应该在规定时间之前显示

**根本原因**：
- 测试脚本 `dev-test-matching.script.ts` 中使用 `matchDate: new Date()` 创建测试Cycle
- 这导致 `matchDate` 等于当前时间，`now >= matchDate` 始终为 true
- 后端 API 判断 `showResults = isMatchDatePassed`，因此提前显示了结果

**修复措施**：
1. 清理数据库中所有错误的 Cycle、Match、UserOptIn 数据
2. 创建正确的 Cycle 数据：`matchDate` 设置为下周二21:00
3. 修改测试脚本，使用 `getNextTuesday21()` 函数计算未来时间

**代码变更**：
- `backend/scripts/dev-test-matching.script.ts`：
  - 新增 `getNextTuesday21()` 函数
  - `runMatchingTest()` 和 `runInlineMatching()` 都使用该函数计算正确的 matchDate

**数据验证**：
```bash
# 当前状态
now >= matchDate: false  # 正确，结果不会提前显示
```

---

#### 2. 页面文案混淆问题

**问题描述**：
- 用户反映"我的匹配"和"本周匹配"两个概念容易混淆
- 不清楚这两个标题的区别

**修复措施**：
1. 将 Match 页面主标题从"我的匹配"改为"匹配结果"
2. 将卡片标题从"本周匹配"改为"本周匹配结果"
3. 优化日期显示：如果是周二且在21:00前，显示"今天 21:00"

**代码变更**：
- `frontend/src/pages/Match.tsx`：
  - 第60行：`<h1>我的匹配</h1>` → `<h1>匹配结果</h1>`
  - 第85行：`<h2>本周匹配</h2>` → `<h2>本周匹配结果</h2>`
- `frontend/src/utils/date.ts`：
  - 新增 `formatNextMatchDate()` 函数的条件判断

---

### 当前Cycle数据状态

| 字段 | 值 |
|------|-----|
| id | 23dceb1a-57d8-4cfc-81a8-95d0e3191037 |
| startDate | 2026-02-17T11:28:30.026Z |
| endDate | 2026-02-17T12:00:00.000Z |
| matchDate | 2026-02-17T13:00:00.000Z (今天21:00) |
| isActive | true |

---

### 当前仍存在的问题

#### 高优先级

1. **Cycle时间设置需要自动化**
   - 当前需要手动创建正确的Cycle
   - 应该添加定时任务或管理接口自动创建每周期的Cycle

2. **测试用户数据未清理**
   - `@datedrop.dev.test` 域名的测试用户可能仍存在于数据库中
   - 建议运行 `npm run dev:test:clean` 清理

#### 中优先级

3. **"联系ta"按钮无功能**
   - Match 页面中的"联系ta"按钮是静态的
   - 需要实现聊天或交换联系方式的功能

4. **缺少用户反馈机制**
   - 用户无法对匹配结果进行反馈（喜欢/不喜欢）
   - 影响匹配算法的优化

5. **邮件通知未实现**
   - 匹配结果通知仅使用 console.log
   - 需要接入 SendGrid/AWS SES 等邮件服务

#### 低优先级

6. **头像功能缺失**
   - 用户无法上传头像
   - 需要接入图片存储服务（S3/OSS）

7. **管理后台缺失**
   - 管理员无法查看统计数据
   - 无法手动管理用户和匹配

---

### 数据库操作注意事项

**清理测试数据**：
```bash
cd backend
node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  await prisma.match.deleteMany();
  await prisma.userOptIn.deleteMany();
  await prisma.cycle.deleteMany();
  console.log('已清理');
}
main().then(() => process.exit(0)).finally(() => prisma.\$disconnect());
"
```

**创建正确的Cycle**：
```bash
cd backend
node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
function getNextTuesday21() {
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
async function main() {
  const nextTuesday = getNextTuesday21();
  await prisma.cycle.create({
    data: {
      startDate: new Date(),
      endDate: new Date(nextTuesday.getTime() - 60 * 60 * 1000),
      matchDate: nextTuesday,
      isActive: true,
    },
  });
  console.log('Cycle已创建');
}
main().then(() => process.exit(0)).finally(() => prisma.\$disconnect());
"
```

---

### 相关文件路径

| 用途 | 文件路径 |
|------|---------|
| 匹配API核心逻辑 | `backend/src/routes/match.ts` |
| Cycle路由 | `backend/src/routes/cycle.ts` |
| 匹配算法测试脚本 | `backend/scripts/dev-test-matching.script.ts` |
| Match页面组件 | `frontend/src/pages/Match.tsx` |
| Dashboard页面 | `frontend/src/pages/Dashboard.tsx` |
| 日期工具函数 | `frontend/src/utils/date.ts` |
| 数据库Schema | `backend/src/prisma/schema.prisma` |

---

### 匹配结果显示逻辑（供开发者参考）

```
用户访问 /match
    ↓
后端 GET /api/match/current
    ↓
读取 isActive=true 的 Cycle
    ↓
now >= Cycle.matchDate ?
    ├─ true → showResults = true（显示结果）
    └─ false → showResults = false（显示等待提示）
    ↓
API返回 showResults 字段
    ↓
前端根据 showResults 渲染：
  ├─ true + 有匹配 → 显示匹配详情
  ├─ true + 无匹配 → 显示轮空原因
  └─ false → 显示"匹配结果将在 X 公布"
```

**关键代码位置**：
- 后端判断：`backend/src/routes/match.ts:75-82`
- 前端渲染：`frontend/src/pages/Match.tsx:83-150`
