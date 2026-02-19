# DateDrop 项目开发文档

## 项目概述

DateDrop 是一个高校学生 AI 相亲匹配平台，通过心理学问卷每周为用户匹配合适的恋爱对象。

### 核心功能

- 用户注册/登录（学校邮箱）
- 66道心理问卷（价值观、生活方式、政治立场、恋爱观、必选项、个人情况）
- 每周二晚9点匹配发放
- 个性化匹配原因说明

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | Node.js + Express + TypeScript |
| 前端 | React + TypeScript + Vite |
| 数据库 | SQLite (开发) / PostgreSQL (生产) |
| ORM | Prisma |

---

## 已完成功能

### 1. 用户系统

- [x] 学校邮箱注册
- [x] 邮箱验证码登录
- [x] JWT 认证
- [x] 个人资料编辑（姓名、专业、年级、简介）
- [x] 性别信息存储

### 2. 问卷系统

- [x] 72道问卷题目
  - 核心价值观：20题 (1-7评分)
  - 生活方式：20题 (Likert量表)
  - 政治立场：10题 (1-7评分)
  - 恋爱观：10题 (选择题)
  - 必选项：6题 (对伴侣要求)
  - 个人情况：6题 (自己的实际情况)
- [x] 问卷保存进度
- [x] 问卷完成状态追踪

### 3. 匹配算法

- [x] 性别匹配（仅异性匹配）
- [x] 必选项兼容性过滤
- [x] 多维度相似度计算
  - 价值观权重：40%
  - 生活方式权重：30%
  - 政治立场权重：20%
  - 恋爱观权重：10%
- [x] 加分机制
- [x] 贪心匹配（确保一对一）
- [x] 匹配原因生成

### 4. 前端页面

- [x] 登录/注册页面
- [x] 问卷填写页面（支持分类切换）
- [x] 个人主页（含编辑功能）
- [x] 匹配结果页面
  - 匹配统计卡片
  - 匹配详情展示
  - 轮空提示及原因分析
  - 历史匹配记录
- [x] 时间格式本地化

### 5. 开发工具

- [x] 匹配算法测试脚本 (`npm run dev:test:matching`)
- [x] 自动清理测试数据
- [x] 批量生成测试用户

---

## 问卷题目详情

### 核心价值观 (v1-v20)
对诚实、忠诚、自由、家庭等价值的态度，1-7评分

### 生活方式 (l1-l20)
- 作息时间（起床、就寝）
- 社交频率
- 运动习惯
- 饮食偏好
- 饮酒/吸烟态度
- 等等...

### 政治立场 (p1-p10)
对社会议题的观点，1-7评分

### 恋爱观 (r1-r10)
- 恋爱认真程度
- 异地恋态度
- 婚姻观
- 孩子计划

### 必选项 (req1-req6)
- 对方必须不抽烟
- 对方必须不喝酒或偶尔喝
- 对方宗教信仰与自己兼容
- 对方政治立场与自己相近
- 对方必须想要孩子
- 对方必须接受恋爱AA制

### 个人情况 (ps1-ps6)
- 是否抽烟
- 是否喝酒
- 宗教信仰程度
- 政治倾向
- 是否想要孩子
- 恋爱开销态度

---

## API 接口文档

### 认证
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/register | 用户注册 |
| POST | /api/auth/login | 用户登录 |
| POST | /api/auth/verify-email | 验证邮箱 |
| POST | /api/auth/resend-code | 重新发送验证码 |

### 用户
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/user/me | 获取当前用户信息 |
| PATCH | /api/user/me | 更新用户资料 |

### 问卷
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/questionnaire | 获取问卷内容 |
| POST | /api/questionnaire | 提交问卷 |
| GET | /api/questionnaire/status | 获取问卷状态 |

### 匹配
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/match/current | 获取当前匹配状态 |
| POST | /api/match/opt-in | 参与匹配 |
| POST | /api/match/opt-out | 退出匹配 |
| GET | /api/match/history | 获取匹配历史 |

### 周期
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/cycle | 获取周期列表 |
| GET | /api/cycle/current | 获取当前周期 |

---

## 当前存在的问题

### 1. 匹配时间控制

**问题**：目前匹配结果在没有到达匹配时间也会显示

**原因**：后端 API 中的 `showResults` 逻辑需要基于当前周期的时间来判断

**状态**：已修复，前端会根据 `showResults` 字段决定是否显示结果

### 2. 轮空率较高

**问题**：由于必选项要求较严格，轮空率可能较高

**原因**：
- 随机生成的测试数据很难满足必选项兼容性
- 男女比例不平衡时会有用户轮空

**建议**：
- 放宽部分必选项的默认值
- 增加匹配算法的容错性

### 3. 邮件服务

**问题**：邮件发送目前只是 console.log

**建议**：接入真实邮件服务（SendGrid/AWS SES）

### 4. 定时任务

**问题**：目前匹配需要手动触发

**建议**：
- 添加定时任务（cron job）
- 每周二自动运行匹配算法

### 5. 图片上传

**问题**：暂不支持头像上传

**建议**：接入 S3/OSS 服务

### 6. 数据库

- 开发环境使用 SQLite
- 生产环境需要切换到 PostgreSQL

---

## 项目结构

```
datedrop/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── services/
│   │   │   ├── matching.ts      # 匹配算法
│   │   │   ├── email.ts       # 邮件服务
│   │   │   └── questionnaireData.ts  # 问卷数据
│   │   ├── routes/
│   │   ├── middleware/
│   │   │   └── auth.ts        # JWT认证
│   │   ├── prisma/
│   │   │   ├── schema.prisma  # 数据库模型
│   │   │   └── client.ts
│   │   └── index.ts
│   ├── scripts/
│   │   └── dev-test-matching.script.ts  # 测试脚本
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Questionnaire.tsx
│   │   │   └── Match.tsx
│   │   ├── services/
│   │   │   └── api.ts         # API调用
│   │   ├── utils/
│   │   │   └── date.ts       # 日期格式化
│   │   └── styles/
│   │       └── index.css
│   └── package.json
├── SPEC.md                     # 规格文档
└── AGENTS.md                  # 开发指南
```

---

## 启动命令

### 后端
```bash
cd backend
npm install
npm run dev
```

### 前端
```bash
cd frontend
npm install
npm run dev
```

### 测试匹配算法
```bash
cd backend
npm run dev:test:matching    # 完整测试
npm run dev:test:generate 20 # 生成测试用户
npm run dev:test:clean       # 清理测试数据
```

---

## 数据库模型

### User
- id, email, passwordHash
- name, gender, grade, major
- avatar, bio
- isEmailVerified
- createdAt, updatedAt

### Questionnaire
- id, userId, answers (JSON)
- status (NOT_STARTED/IN_PROGRESS/COMPLETED)
- completedAt

### Cycle
- id, startDate, endDate
- matchDate, isActive

### UserOptIn
- id, userId, cycleId
- optedIn, createdAt

### Match
- id, userId1, userId2
- cycleId, compatibilityScore
- matchReasons (JSON), isActive

---

## 后续开发建议

1. **邮件服务集成** - SendGrid/AWS SES
2. **定时任务** - 自动运行匹配
3. **图片上传** - 头像功能
4. **WebSocket** - 实时通知
5. **管理后台** - 管理员面板
6. **单元测试** - Jest/Vitest
7. **E2E测试** - Playwright/Cypress

---

*最后更新：2026-02-17*
