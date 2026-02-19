# AGENTS.md - DateDrop 开发指南

## 项目概述

DateDrop 是一个高校学生 AI 相亲匹配平台，通过心理学问卷每周为用户匹配合适的恋爱对象。

## 技术栈

- **后端**: Node.js + Express + TypeScript
- **前端**: React + TypeScript + Vite
- **数据库**: PostgreSQL + Prisma ORM
- **认证**: JWT + bcrypt

## 项目结构

```
datedrop/
├── backend/                 # 后端 API 服务
│   ├── src/
│   │   ├── controllers/    # 控制器（请求处理）
│   │   ├── services/      # 业务逻辑（匹配算法、邮件）
│   │   ├── routes/        # 路由定义
│   │   ├── middleware/    # 中间件（认证）
│   │   ├── prisma/        # 数据库模型
│   │   └── utils/         # 工具函数
│   └── package.json
├── frontend/               # React 前端
│   ├── src/
│   │   ├── components/   # React 组件
│   │   ├── pages/       # 页面组件
│   │   ├── hooks/       # 自定义 Hooks
│   │   ├── services/    # API 服务
│   │   ├── types/       # TypeScript 类型
│   │   └── styles/      # CSS 样式
│   └── package.json
├── SPEC.md               # 规格文档
└── README.md             # 项目说明
```

---

## 快速开始

### 1. 环境准备

- Node.js 18+
- PostgreSQL 14+
- npm 或 yarn

### 2. 后端启动

```bash
cd backend

# 安装依赖
npm install

# 配置环境变量
# 编辑 .env 文件，设置 DATABASE_URL 和 JWT_SECRET

# 生成 Prisma Client
npm run db:generate

# 推送数据库 schema
npm run db:push

# 启动开发服务器
npm run dev
```

后端运行在 http://localhost:3000

### 3. 前端启动

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端运行在 http://localhost:5173

---

## 构建与测试命令

### 后端

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器（热重载） |
| `npm run build` | 编译 TypeScript |
| `npm run start` | 运行生产构建 |
| `npm run db:studio` | 打开 Prisma Studio（数据库 GUI） |
| `npm run lint` | 运行 ESLint |

### 前端

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动 Vite 开发服务器 |
| `npm run build` | 构建生产版本 |
| `npm run preview` | 预览生产构建 |
| `npm run lint` | 运行 ESLint |

### 运行单个测试

后端使用 Jest（需配置），前端使用 Vitest（需配置）。示例：

```bash
# 后端单个测试文件
npx jest backend/src/__tests__/matching.test.ts

# 或使用 tsx 直接运行
npx tsx backend/src/__tests__/matching.test.ts
```

### 匹配算法测试脚本

开发环境下测试匹配算法的工具（项目上线前删除）：

```bash
cd backend

# 完整测试：生成用户 → 运行匹配 → 输出报告 → 自动清理
npm run dev:test:matching

# 仅生成测试用户（指定数量）
npm run dev:test:generate 20

# 仅运行匹配（使用现有测试用户）
npm run dev:test:matching

# 清理所有测试数据
npm run dev:test:clean
```

**注意**：
- 测试用户使用 `@datedrop.dev.test` 邮箱后缀标记
- 测试完成后自动清理所有测试数据
- 测试结果输出到终端，不存入数据库

---

## 代码风格指南

### TypeScript 规范

1. **类型定义**
   - 优先使用显式类型标注，避免 `any`
   - 接口命名使用 PascalCase（如 `User`, `MatchResult`）
   - 类型别名使用有意义的名字

2. **函数参数**
   - 使用接口定义复杂参数类型
   - 可选参数使用 `?` 标识
   - 默认参数放在最后

### 命名规范

| 类型 | 命名方式 | 示例 |
|------|----------|------|
| 文件/目录 | kebab-case | `auth-controller.ts` |
| 类/接口 | PascalCase | `UserController` |
| 函数/变量 | camelCase | `getUserById` |
| 常量 | UPPER_SNAKE_CASE | `MAX_LENGTH` |
| 枚举成员 | UPPER_SNAKE_CASE | `Gender.MALE` |

### 导入规范

```typescript
// 1. 内置模块
import express from 'express';
import { z } from 'zod';

// 2. 第三方库
import bcrypt from 'bcryptjs';

// 3. 本地模块（按相对路径从近到远）
import { prisma } from '../prisma/client';
import { authenticate } from '../middleware/auth';
import { authRouter } from './auth';

// 4. 类型导入
import type { User, Match } from '../types';
```

### 错误处理

1. **使用 Zod 进行输入验证**
   ```typescript
   const schema = z.object({
     email: z.string().email(),
     password: z.string().min(8),
   });
   ```

2. **API 错误响应格式**
   ```typescript
   // 成功
   res.status(200).json({ data: ... });
   
   // 客户端错误
   res.status(400).json({ error: '错误信息' });
   
   // 服务端错误
   res.status(500).json({ error: 'Internal server error' });
   ```

3. **Try-Catch 模式**
   ```typescript
   try {
     // 业务逻辑
   } catch (error) {
     if (error instanceof z.ZodError) {
       return res.status(400).json({ error: error.errors });
     }
     console.error('Operation error:', error);
     res.status(500).json({ error: 'Internal server error' });
   }
   ```

### 数据库操作（Prisma）

1. **使用事务处理多表操作**
   ```typescript
   await prisma.$transaction([
     prisma.user.update({ ... }),
     prisma.questionnaire.create({ ... }),
   ]);
   ```

2. **关联查询使用 include**
   ```typescript
   const user = await prisma.user.findUnique({
     where: { id },
     include: { questionnaire: true },
   });
   ```

3. **upsert 用于创建或更新**
   ```typescript
   await prisma.userOptIn.upsert({
     where: { userId_cycleId: { userId, cycleId } },
     create: { userId, cycleId, optedIn: true },
     update: { optedIn: true },
   });
   ```

### React 组件规范

1. **组件文件结构**
   - 逻辑放在组件内部或自定义 Hook
   - 样式使用 CSS Modules 或全局 CSS
   - 类型定义放在同文件或 types 目录

2. **状态管理**
   - 简单状态使用 useState
   - 跨组件共享使用 Context
   - 服务端数据使用 React Query（推荐）或 SWR

3. **组件分类**
   - 展示组件：`components/`
   - 页面组件：`pages/`
   - 业务逻辑：`hooks/`

---

## 核心功能说明

### 1. 问卷系统

- 66道题，包含价值观、生活方式、政治立场、恋爱观、必选项
- 支持部分完成，后续继续
- 完成后才能参与匹配

### 2. 匹配算法

- **权重分配**：价值观 40%、生活方式 30%、政治立场 20%、恋爱观 10%
- **必选项过滤**：不满足必选项条件的用户不会匹配
- **匹配原因生成**：自动生成3-5条匹配原因说明

### 3. 匹配周期

- 每周二晚9点（Tuesday 21:00）为匹配发放时间
- 用户需要在截止时间前 opt-in
- 每周期最多获得1个匹配

---

## 常见任务

### 添加新 API 端点

1. 在 `backend/src/routes/` 创建路由文件
2. 在 `backend/src/index.ts` 注册路由
3. 在 `frontend/src/services/api.ts` 添加前端调用方法

### 修改问卷题目

1. 修改 `backend/src/services/questionnaireData.ts`
2. 更新前端组件中的展示逻辑

### 添加数据库字段

1. 修改 `backend/src/prisma/schema.prisma`
2. 运行 `npm run db:push` 同步到数据库
3. 更新相关 API 和前端

---

## 部署

### Docker Compose（推荐本地开发）

```yaml
# docker-compose.yml
version: '3.8'
services:
  db:
    image: postgres:14
    environment:
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: datedrop
    ports:
      - "5432:5432"
  backend:
    build: ./backend
    ports:
      - "3000:3000"
    depends_on:
      - db
  frontend:
    build: ./frontend
    ports:
      - "5173:5173"
```

### 云端部署

- **数据库**: Neon、Supabase、Railway（PostgreSQL）
- **后端**: Render、Vercel、Railway
- **前端**: Vercel、Netlify

---

## 后续开发建议

1. **邮件服务集成** - 目前是 console.log，可接入 SendGrid/AWS SES
2. **实时通知** - WebSocket 或 SSE 推送匹配结果
3. **图片上传** - 头像功能需要 S3/OSS 集成
4. **管理后台** - 管理员查看统计、管理用户
5. **单元测试** - 添加 Jest/Vitest 测试覆盖
6. **E2E测试** - Playwright/Cypress
