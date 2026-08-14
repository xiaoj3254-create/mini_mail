# Mini Mall — 微型电商项目

## 技术栈

Next.js 16 (App Router) · TypeScript · Prisma 5 · SQLite · TailwindCSS 4 · JWT 认证 · Zustand

## 目录结构

```
prisma/schema.prisma         # 数据模型
prisma/dev.db                # SQLite 数据库
src/
├── proxy.ts                 # 路由守卫（JWT 验证 + 权限控制）⚠️ 必须放 src/ 下
├── app/
│   ├── layout.tsx           # 根布局
│   ├── globals.css          # @import "tailwindcss"
│   ├── (shop)/              # 用户端（公共 Header + Footer）
│   │   ├── layout.tsx
│   │   ├── page.tsx         # 首页
│   │   ├── products/        # 商品列表 + [id] 详情
│   │   ├── cart/            # 购物车
│   │   ├── checkout/        # 结算
│   │   ├── orders/          # 订单列表 + [id] 详情
│   │   ├── login/ register/ profile/
│   ├── (admin)/             # 管理后台（Sidebar + 认证）
│   │   ├── layout.tsx
│   │   └── admin/           # 仪表盘、商品/订单/分类管理
│   └── api/                 # RESTful API
│       ├── auth/            # register | login | logout | me
│       ├── products/        # GET(列表) | POST | GET/PUT/DELETE [id]
│       ├── categories/      # GET | POST | PUT/DELETE [id]
│       ├── cart/            # GET | POST | PUT/DELETE [id]
│       └── orders/          # POST | GET | GET [id] | PUT [id] | POST [id]/pay
├── components/
│   ├── ui/                  # Button, Input, Modal, Pagination, Spinner
│   ├── shop/                # ProductCard, SearchBar, AddToCartButton, CartItemRow...
│   ├── admin/               # AdminSidebar, ProductForm, ProductTable...
│   ├── auth/                # LoginForm, RegisterForm
│   └── layout/              # Header, Footer
├── lib/
│   ├── prisma.ts            # PrismaClient 单例
│   ├── auth.ts              # JWT 签发/验证 (jose)，getAuthUser()
│   ├── password.ts          # bcryptjs hash/compare
│   ├── membership.ts        # 会员等级计算 & 折扣率常量
│   ├── api-utils.ts         # getAuthUserOrThrow, getAdminOrThrow, apiError, apiSuccess
│   └── validations.ts       # Zod 校验 schema
├── store/cart-store.ts      # Zustand 购物车
├── types/index.ts           # ApiProduct, ApiOrder, ApiUser...
└── hooks/                   # use-auth, use-debounce
```

## 关键约定

### Server / Client 组件划分

| 类型 | 场景 | 示例 |
|------|------|------|
| **Server Component**（默认） | 纯数据展示、无交互 | 首页、商品列表详情、管理列表、Footer |
| **Client Component**（`'use client'`） | 需要状态/事件/hooks | 表单、搜索框、购物车按钮、结算、Header 菜单 |

列表类页面采用 **Server 容器 + Client 操作按钮** 模式：Table 是 Server，TableRow 是 Client。

### 数据获取

- **Server Component 页面**：直接 `import { prisma }` 在组件内查询，无需 API 调用
- **Client Component 页面**：通过 `fetch()` 调用 `/api/*` 路由

### API 认证模式

```typescript
// 每个需认证的 route.ts 开头：
import { requireAuth, requireAdmin, isAuthError } from "@/lib/api-utils";

const auth = await requireAuth();
if (isAuthError(auth)) return auth;    // 返回 401 JSON
const admin = await requireAdmin();
if (isAuthError(admin)) return admin;  // 返回 403 JSON
```

## 数据库核心模型

- **User** — email, password(bcrypt), name, role(CUSTOMER|ADMIN), totalSpent, membershipLevel
- **Category** — name, slug, description
- **Product** — name, description, price, stock, images(JSON字符串), categoryId
- **CartItem** — userId, productId, quantity, @@unique([userId, productId])
- **Order** — userId, status(PENDING|PAID|SHIPPED|DELIVERED|CANCELLED), originalAmount, discountRate, totalAmount, membershipLevel
- **OrderItem** — orderId, productId?, productName(快照), price(快照), quantity

> SQLite 无原生 enum/JSON：role/status 用 String + Zod 校验；images 存 `'["url1","url2"]'` 应用层 parse。

## 认证方案

- JWT 存 `token` cookie（httpOnly, sameSite=lax, maxAge=7d）
- `src/proxy.ts` 拦截路由：管理员路由 → 校验 role=ADMIN；用户路由 → 重定向 /login
  - ⚠️ proxy.ts 必须放在 `src/` 下：项目用 src 目录结构时，根目录的 proxy.ts 不会被 Next.js 识别（表现：未生效、无拦截）
  - ⚠️ proxy 环境不支持 `next/headers` 的 `cookies()`，需从 `request.cookies` 读 token 再用 `verifyToken` 校验
- API 层：`getAuthUserOrThrow()` / `getAdminOrThrow()` 从 cookie 提取验证
- 密码：bcryptjs, saltRounds=12

## 会员等级（心悦）

| 等级 | 累计消费门槛 | 折扣 |
|------|-------------|------|
| 普通 | — | 无 |
| 心悦1 | ≥ 8,000 元 | 9.8 折 |
| 心悦2 | ≥ 80,000 元 | 9.5 折 |
| 心悦3 | ≥ 800,000 元 | 9.0 折 |

- 下单时根据当前等级计算折扣（写入 Order 快照）
- 支付成功后累加 User.totalSpent 并重新计算等级
- 逻辑集中在 `src/lib/membership.ts`

## 购物车

- **登录用户**：服务端 CartItem 表为数据源 → `/api/cart` API → 页面 `router.refresh()` 重渲染
- **未登录用户**：Zustand + localStorage；登录/注册成功时 `mergeGuestCartToServer()` 合并到服务端
- 登录状态判断：`src/hooks/use-auth.ts`（fetch `/api/auth/me` + module 缓存；登录/退出后调 `clearAuthCache()` 失效）
- 共享查询：`src/lib/cart.ts`（`getCartItems`）；合并逻辑：`src/lib/merge-guest-cart.ts`
- `/cart` 页面为 Server Component，行操作用 Client 组件 `CartItemRow`（+/-/删除后 `router.refresh()`）
- Store 文件：`src/store/cart-store.ts`

## 开发命令

```bash
npm run dev              # 启动开发服务器
npx prisma studio        # 数据库管理界面
npx prisma migrate dev   # 数据库迁移
npx prisma db seed       # 填充种子数据
```

<!-- superpowers-zh:begin (do not edit between these markers) -->
# Superpowers-ZH 中文增强版

本项目已安装 superpowers-zh 技能框架（20 个 skills）。

## 核心规则

1. **收到任务时，先检查是否有匹配的 skill** — 哪怕只有 1% 的可能性也要检查
2. **设计先于编码** — 收到功能需求时，先用 brainstorming skill 做需求分析
3. **测试先于实现** — 写代码前先写测试（TDD）
4. **验证先于完成** — 声称完成前必须运行验证命令

## 可用 Skills

Skills 位于 `.claude/skills/` 目录，每个 skill 有独立的 `SKILL.md` 文件。

- **brainstorming**: 在任何创造性工作之前必须使用此技能——创建功能、构建组件、添加功能或修改行为。在实现之前先探索用户意图、需求和设计。
- **chinese-code-review**: 中文 review 沟通参考——话术模板、分级标注（必须修复/建议修改/仅供参考）、国内团队常见反模式应对。仅在用户显式 /chinese-code-review 时调用，不要根据上下文自动触发。
- **chinese-commit-conventions**: 中文 commit 与 changelog 配置参考——Conventional Commits 中文适配、commitlint/husky/commitizen 中文模板、conventional-changelog 中文配置。仅在用户显式 /chinese-commit-conventions 时调用，不要根据上下文自动触发。
- **chinese-documentation**: 中文文档排版参考——中英文空格、全半角标点、术语保留、链接格式、中文文案排版指北约定。仅在用户显式 /chinese-documentation 时调用，不要根据上下文自动触发。
- **chinese-git-workflow**: 国内 Git 平台配置参考——Gitee、Coding.net、极狐 GitLab、CNB 的 SSH/HTTPS/凭据/CI 接入差异与镜像同步配置。仅在用户显式 /chinese-git-workflow 时调用，不要根据上下文自动触发。
- **dispatching-parallel-agents**: 当面对 2 个以上可以独立进行、无共享状态或顺序依赖的任务时使用
- **executing-plans**: 当你有一份书面实现计划需要在单独的会话中执行，并设有审查检查点时使用
- **finishing-a-development-branch**: 当实现完成、所有测试通过、需要决定如何集成这份工作时使用
- **mcp-builder**: MCP 服务器构建方法论 — 系统化构建生产级 MCP 工具，让 AI 助手连接外部能力
- **receiving-code-review**: 收到代码审查反馈后、实施建议之前使用，尤其当反馈不明确或技术上有疑问时——需要技术严谨性和验证，而非敷衍附和或盲目执行
- **requesting-code-review**: 完成任务、实现重要功能或合并前使用，用于验证工作成果是否符合要求
- **subagent-driven-development**: 当在当前会话中执行包含独立任务的实现计划时使用
- **systematic-debugging**: 遇到任何 bug、测试失败或异常行为时使用，在提出修复方案之前执行
- **test-driven-development**: 在实现任何功能或修复 bug 时使用，在编写实现代码之前
- **using-git-worktrees**: 当需要开始与当前工作区隔离的功能开发，或在执行实现计划之前使用——通过原生工具或 git worktree 回退机制确保隔离工作区存在
- **using-superpowers**: 在开始任何对话时使用——确立如何查找和使用技能，要求在任何响应（包括澄清性问题）之前调用 Skill 工具
- **verification-before-completion**: 在宣称工作完成、已修复或测试通过之前使用，在提交或创建 PR 之前——必须运行验证命令并确认输出后才能声称成功；始终用证据支撑断言
- **workflow-runner**: 在 Claude Code / OpenClaw / Cursor 中直接运行 agency-orchestrator YAML 工作流——无需 API key，使用当前会话的 LLM 作为执行引擎。当用户提供 .yaml 工作流文件或要求多角色协作完成任务时触发。
- **writing-plans**: 当你有规格说明或需求用于多步骤任务时使用，在动手写代码之前
- **writing-skills**: 当创建新技能、编辑现有技能或在部署前验证技能是否有效时使用

## 如何使用

当任务匹配某个 skill 时，使用 `Skill` 工具加载对应 skill 并严格遵循其流程。绝不要用 Read 工具读取 SKILL.md 文件。

如果你认为哪怕只有 1% 的可能性某个 skill 适用于你正在做的事情，你必须调用该 skill 检查。
<!-- superpowers-zh:end -->
