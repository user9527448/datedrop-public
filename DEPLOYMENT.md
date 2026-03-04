# DateDrop 云端部署指南

## 部署方案概述

推荐使用免费/低成本方案：
- **数据库**: Neon (PostgreSQL)
- **后端**: Render (Node.js)
- **前端**: Vercel

---

## 第一步：部署数据库 (Neon)

### 1.1 注册账号
访问 https://neon.tech ，使用 GitHub 账号注册。

### 1.2 创建项目
1. 点击 "Create a new project"
2. 项目名称：`datedrop`
3. 区域选择：可以选择离你最近的区域（如 us-east-1）
4. 点击创建

### 1.3 获取连接字符串
1. 项目创建完成后，点击 "Connection Details"
2. 选择 "Pooled connection"（推荐，生产环境更稳定）
3. 复制连接字符串，格式类似：
   ```
   postgresql://username:password@ep-xxx.us-east-1.aws.neon.tech/datedrop?sslmode=require
   ```
4. **注意**：将 `?sslmode=require` 添加到连接字符串末尾（Neon 要求 SSL）

---

## 第二步：部署后端 (Render)

### 2.1 注册账号
访问 https://render.com ，使用 GitHub 账号注册。

### 2.2 创建 Web Service
1. 点击 "New" → "Web Service"
2. 连接你的 GitHub 仓库：`user9527448/datedrop-local`
3. 选择分支：`master`

### 2.3 配置部署
填写以下配置：

| 设置项 | 值 |
|--------|-----|
| Name | `datedrop-backend` |
| Runtime | `Node` |
| Build Command | `npm install && npm run build` |
| Start Command | `npm run start` |
| Free Instance | ✓ |

### 2.4 添加环境变量
在 "Environment" 部分添加：

```
DATABASE_URL=postgresql://username:password@ep-xxx.us-east-1.aws.neon.tech/datedrop?sslmode=require
JWT_SECRET=your-super-secret-random-string-at-least-32-characters
NODE_ENV=production
```

**生成随机 JWT_SECRET**：
```bash
# 方法1：Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 方法2：Linux/Mac
openssl rand -hex 32

# 方法3：使用在线工具
# 访问 https://generate-random-string.com/
```

### 2.5 部署
1. 点击 "Create Web Service"
2. 等待构建完成（通常 3-5 分钟）
3. 部署成功后，记录后端 URL，格式如：
   ```
   https://datedrop-backend.onrender.com
   ```

### 2.6 验证后端
访问 `https://datedrop-backend.onrender.com/api/health`，应返回：
```json
{"status":"ok","timestamp":"2026-02-27T..."}
```

---

## 第三步：部署前端 (Vercel)

### 3.1 注册账号
访问 https://vercel.com ，使用 GitHub 账号注册。

### 3.2 导入项目
1. 点击 "Add New..." → "Project"
2. 选择 `datedrop-local` 仓库
3. 点击 "Import"

### 3.3 配置部署
填写以下配置：

| 设置项 | 值 |
|--------|-----|
| Framework Preset | `Vite` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

### 3.4 添加环境变量
在 "Environment Variables" 部分添加：

```
VITE_API_URL=https://datedrop-backend.onrender.com
```

**注意**：变量名必须是 `VITE_` 开头，因为前端使用 Vite。

### 3.5 部署
1. 点击 "Deploy"
2. 等待构建完成（通常 1-2 分钟）
3. 部署成功后，记录前端 URL，格式如：
   ```
   https://datedrop-local.vercel.app
   ```

---

## 第四步：验证部署

部署完成后，按以下清单验证：

### 4.1 后端验证
- [ ] 访问 `/api/health` 返回正常
- [ ] 注册新用户成功
- [ ] 登录成功并获取 Token

### 4.2 前端验证
- [ ] 页面正常加载（无 404/500 错误）
- [ ] 登录页面可正常登录
- [ ] 填写问卷后可正常提交
- [ ] 匹配功能正常（opt-in/opt-out）

---

## 环境变量汇总

部署完成后，你的环境变量应如下：

### Render (后端)
| 变量名 | 值 |
|--------|-----|
| DATABASE_URL | `postgresql://...@neon.tech/datedrop?sslmode=require` |
| JWT_SECRET | `[随机32位字符串]` |
| NODE_ENV | `production` |

### Vercel (前端)
| 变量名 | 值 |
|--------|-----|
| VITE_API_URL | `https://datedrop-backend.onrender.com` |

---

## 常见问题

### Q1: 数据库连接失败
**原因**：SSL 配置错误
**解决**：确保 DATABASE_URL 包含 `?sslmode=require`

### Q2: 前端无法调用后端 API
**原因**：CORS 配置或环境变量未设置
**解决**：
1. 确认 VITE_API_URL 已正确设置
2. 确认后端 Render 已部署完成
3. 检查浏览器控制台 CORS 错误

### Q3: 登录后 Token 无效
**原因**：JWT_SECRET 不一致
**解决**：确保后端 JWT_SECRET 未更改（更改后所有现有 Token 失效）

### Q4: 构建失败
**原因**：依赖问题或内存不足（Render 免费套餐 512MB 内存）
**解决**：
1. 检查 package.json scripts 是否正确
2. 减少不必要的依赖
3. 查看 Build Logs 定位具体错误

---

## 免费额度说明

| 服务 | 免费额度 | 限制 |
|------|----------|------|
| Neon | 0.5GB 存储 | 每月 0.5GB 流量 |
| Render | 750 小时/月 | 15分钟无访问后休眠 |
| Vercel | 100GB 流量/月 | 无限制部署次数 |

**注意**：Render 免费套餐在无访问 15 分钟后会自动休眠，首次访问可能需要 30-60 秒唤醒。

---

## 生产环境建议

1. **自定义域名**：可在 Vercel 添加自定义域名（如 datedrop.com）
2. **SSL 证书**：Neon、Render、Vercel 均提供免费 SSL
3. **监控告警**：可添加 Sentry 进行错误监控
4. **备份**：Neon 提供 Point-in-time 恢复

---

## 回滚操作

如果部署失败：
1. **后端回滚**：在 Render 控制台，点击 "Back" 查看部署历史，选择 previous successful deployment
2. **前端回滚**：在 Vercel 控制台，点击 "Deployments" 标签，选择 previous deployment

---

## 部署完成后的后续步骤

- [ ] 替换为正式域名（可选）
- [ ] 配置邮件服务（SendGrid/AWS SES）
- [ ] 添加管理员后台
- [ ] 开启性能监控（Sentry）
