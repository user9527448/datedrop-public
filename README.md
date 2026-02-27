# DateDrop - 高校学生 AI 相亲匹配平台

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18+-green?style=flat&logo=node.js" alt="Node.js">
  <img src="https://img.shields.io/badge/React-18+-blue?style=flat&logo=react" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-5.x-blue?style=flat&logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/PostgreSQL-14+-blue?style=flat&logo=postgresql" alt="PostgreSQL">
</p>

DateDrop 是一个高校学生 AI 相亲匹配平台，通过心理学问卷每周为用户匹配合适的恋爱对象。

## 功能特点

- 📝 **智能问卷** - 66道心理学题目，了解用户价值观、恋爱观、生活方式
- 🎯 **精准匹配** - 基于权重的匹配算法（价值观40%、生活方式30%、政治立场20%、恋爱观10%）
- 📅 **周期性匹配** - 每周二晚9点发放匹配结果
- 🔒 **安全认证** - JWT + bcrypt 密码加密
- 🎨 **iOS 26 玻璃拟态** - 现代 UI 设计

## 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | Node.js + Express + TypeScript |
| 前端 | React + TypeScript + Vite |
| 数据库 | PostgreSQL + Prisma ORM |
| 认证 | JWT + bcrypt |

## 快速开始

### 环境要求

- Node.js 18+
- PostgreSQL 14+

### 安装步骤

1. **克隆项目**
```bash
git clone https://github.com/user9527448/datedrop-local.git
cd datedrop-local
```

2. **启动后端**
```bash
cd backend
npm install

# 配置环境变量 (.env)
# DATABASE_URL=postgresql://user:password@localhost:5432/datedrop
# JWT_SECRET=your-secret-key

npm run db:generate
npm run db:push
npm run dev
```
后端运行在 http://localhost:3000

3. **启动前端**
```bash
cd frontend
npm install
npm run dev
```
前端运行在 http://localhost:5173

## 项目结构

```
datedrop/
├── backend/                 # 后端 API 服务
│   ├── src/
│   │   ├── routes/        # 路由定义
│   │   ├── middleware/     # 中间件
│   │   └── prisma/        # 数据库模型
│   └── package.json
├── frontend/               # React 前端
│   ├── src/
│   │   ├── pages/         # 页面组件
│   │   ├── hooks/         # 自定义 Hooks
│   │   ├── services/      # API 服务
│   │   └── styles/        # CSS 样式
│   └── package.json
└── README.md
```

## 核心功能

### 问卷系统
- 66道题，包含价值观、生活方式、政治立场、恋爱观、必选项
- 支持部分完成，后续继续
- 完成后才能参与匹配

### 匹配算法
- **权重分配**：价值观 40%、生活方式 30%、政治立场 20%、恋爱观 10%
- **必选项过滤**：不满足必选项条件的用户不会匹配
- **匹配原因生成**：自动生成3-5条匹配原因说明

### 匹配周期
- 每周二晚9点（Tuesday 21:00）为匹配发放时间
- 用户需要在截止时间前 opt-in
- 每周期最多获得1个匹配

## API 文档

### 认证
- `POST /auth/register` - 用户注册
- `POST /auth/login` - 用户登录
- `POST /auth/logout` - 退出登录

### 用户
- `GET /user/me` - 获取当前用户信息
- `PATCH /user/me` - 更新用户资料

### 问卷
- `GET /questionnaire` - 获取问卷题目
- `GET /questionnaire/status` - 获取问卷状态
- `POST /questionnaire` - 提交问卷答案

### 匹配
- `GET /match/current` - 获取当前匹配状态
- `POST /match/opt-in` - 参与本周匹配
- `POST /match/opt-out` - 退出本周匹配
- `GET /match/history` - 获取匹配历史

## 命令

### 后端
| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 编译 TypeScript |
| `npm run db:push` | 推送数据库 schema |
| `npm run db:studio` | 打开 Prisma Studio |

### 前端
| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 构建生产版本 |
| `npm run preview` | 预览生产构建 |

## 部署

### Docker Compose
```yaml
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
- **数据库**: Neon、Supabase、Railway
- **后端**: Render、Vercel、Railway
- **前端**: Vercel、Netlify

## 后续开发

- [ ] 邮件服务集成（SendGrid/AWS SES）
- [ ] 实时通知（WebSocket/SSE）
- [ ] 图片上传（头像功能）
- [ ] 管理后台
- [ ] 单元测试
- [ ] E2E 测试

## 许可证

MIT License
