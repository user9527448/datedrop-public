# DateDrop - AI 相亲匹配平台规格文档

## 1. 项目概述

### 项目名称
DateDrop - 高校学生 AI 匹配平台

### 核心功能
通过心理学问卷匹配高校学生，每周发放一次配对结果，帮助用户建立有意义的社交关系。

### 目标用户
- 高校在校学生
- 希望认真寻找恋爱关系的用户
- 厌恶传统社交 app 滑动文化的用户

---

## 2. 技术架构

### 技术栈
- **后端**: Node.js + Express + TypeScript
- **前端**: React + TypeScript + Vite
- **数据库**: PostgreSQL
- **ORM**: Prisma

### 项目结构
```
datedrop/
├── backend/                 # 后端服务
│   ├── src/
│   │   ├── controllers/    # 控制器
│   │   ├── services/      # 业务逻辑
│   │   ├── routes/        # 路由
│   │   ├── middleware/    # 中间件
│   │   ├── prisma/        # 数据库模型
│   │   └── utils/         # 工具函数
│   └── package.json
├── frontend/               # 前端应用
│   ├── src/
│   │   ├── components/   # React 组件
│   │   ├── pages/        # 页面
│   │   ├── hooks/        # 自定义 hooks
│   │   ├── services/     # API 服务
│   │   ├── types/        # 类型定义
│   │   └── styles/       # 样式
│   └── package.json
└── README.md
```

---

## 3. 功能规格

### 3.1 用户系统

#### 注册
- 使用学校邮箱注册（如 xxx.edu.cn）
- 邮箱验证（发送验证码）
- 基本信息：姓名、性别、年级、专业

#### 登录
- 邮箱 + 密码登录
- 邮箱验证码登录（可选）

#### 用户资料
- 头像（可选）
- 个人简介
- 社交媒体链接（可选）

### 3.2 问卷系统

#### 问卷结构（66道题）

**核心价值观 (20题)**
- 对诚实、忠诚、自由、家庭等价值的重视程度
- 1-7 评分（1=完全不重要，7=极其重要）

**生活方式 (20题)**
- 作息时间、社交频率、爱好类型
-  Likert 5点量表

**政治立场 (10题)**
- 社会议题观点
- 1-7 评分

**恋爱观 (10题)**
- 对恋爱关系的期望
- 恋爱频率、认真程度

**必选项 (6题)**
- 必答的核心问题
- 影响匹配的关键因素

#### 问卷状态
- 未开始
- 进行中
- 已完成

### 3.3 匹配系统

#### 匹配周期
- 每周二晚 9:00 (Tuesday 21:00) 为匹配发放时间
- 用户需要在截止时间前 opt-in
- 每周期最多获得 1 个匹配

#### 匹配算法
1. **必选项匹配**：核心必答问题必须兼容
2. **价值观加权匹配**：计算价值观相似度（权重 40%）
3. **生活方式匹配**：生活习惯兼容性（权重 30%）
4. **政治立场匹配**：政治观点相似度（权重 20%）
5. **恋爱观匹配**：恋爱期望兼容性（权重 10%）

#### 匹配结果显示
- 匹配对象的基本信息（姓名、年级）
- 匹配兼容性原因说明（3-5 条）
- 匹配百分比

### 3.4 用户交互

#### Opt-in/Opt-out
- 每个匹配周期可以自由选择是否参与
- 截止时间前可以修改

#### 配对结果
- 收到匹配通知
- 查看匹配详情
- 选择是否联系对方（通过平台内消息）

#### 反馈系统
- 对匹配质量的反馈（帮助优化算法）
- 举报功能

---

## 4. 数据库设计

### 表结构

#### User
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| email | String | 学校邮箱（唯一） |
| passwordHash | String | 密码哈希 |
| name | String | 姓名 |
| gender | Enum | 性别 |
| grade | Integer | 年级 |
| major | String | 专业 |
| avatar | String? | 头像URL |
| bio | String? | 个人简介 |
| isEmailVerified | Boolean | 邮箱是否验证 |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |

#### Questionnaire
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| userId | UUID | 用户ID（外键） |
| answers | JSONB | 问卷答案 |
| status | Enum | 状态 |
| completedAt | DateTime? | 完成时间 |

#### Match
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| userId1 | UUID | 用户1 |
| userId2 | UUID | 用户2 |
| cycleId | UUID | 匹配周期 |
| compatibilityScore | Float | 兼容度分数 |
| matchReasons | JSONB | 匹配原因 |
| isActive | Boolean | 是否有效 |

#### Cycle (匹配周期)
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| startDate | DateTime | 开始日期 |
| endDate | DateTime | 截止日期 |
| matchDate | DateTime | 匹配发放时间 |
| isActive | Boolean | 是否进行中 |

#### UserOptIn
| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| userId | UUID | 用户ID |
| cycleId | UUID | 周期ID |
| optedIn | Boolean | 是否参与 |
| createdAt | DateTime | 操作时间 |

---

## 5. API 设计

### 认证
- `POST /api/auth/register` - 注册
- `POST /api/auth/login` - 登录
- `POST /api/auth/verify-email` - 验证邮箱

### 用户
- `GET /api/user/me` - 获取当前用户信息
- `PATCH /api/user/me` - 更新用户信息

### 问卷
- `GET /api/questionnaire` - 获取问卷内容
- `POST /api/questionnaire` - 提交问卷
- `GET /api/questionnaire/status` - 获取问卷状态

### 匹配
- `GET /api/match/current` - 获取当前周期匹配状态
- `POST /api/match/opt-in` - 参与当前匹配
- `POST /api/match/opt-out` - 退出当前匹配
- `GET /api/match/history` - 获取匹配历史

---

## 6. 安全考虑

- 密码使用 bcrypt 哈希存储
- JWT token 认证
- 邮箱验证码有时效性（15分钟）
- 敏感信息脱敏展示
- SQL 注入防护
- XSS 防护

---

## 7. 部署

### 本地部署
- Docker Compose 一键启动
- 需要 PostgreSQL 服务

### 云端部署
- 支持 Railway、Render、Vercel 等平台
- Supabase、Neon 等云数据库服务
