# 订单功能设计（2026-08-11）

## 范围

用户端订单全流程：下单 → 模拟支付 → 取消 + 订单列表/详情。发货/完成（SHIPPED/DELIVERED）状态留给后续管理后台任务，本次只预留状态字段。

## 需求缺口与决策

| 问题 | 决策 |
|------|------|
| 取消接口 | 新增 `PUT /api/orders/[id]/cancel`，与支付接口分离 |
| 状态命名 | 沿用数据库值 `DELIVERED`（UI 显示「已完成」），不改表 |
| SHIPPED→DELIVERED 触发方 | 本次不做，留给管理后台 |
| 下单入口 | 购物车页按钮原链到不存在的 /checkout（会 404），本次改为直接调 `POST /api/orders` |
| 订单号 | 用 `#id` 展示，不生成复杂单号 |
| 已支付订单取消 | 归还库存但不回退 totalSpent/等级（模拟支付无真实资金，YAGNI） |

## 数据模型

无数据库迁移。`Order`/`OrderItem` 模型已存在：

- `Order`：`status`（PENDING|PAID|SHIPPED|DELIVERED|CANCELLED）、`originalAmount`、`discountRate`、`totalAmount`、`membershipLevel`（快照）
- `OrderItem`：`productId?`（可空）、`productName`、`price`（快照）、`quantity`
- `src/types/index.ts`：`ApiOrderItem.productId` 改为 `number | null`

## API 设计

### POST /api/orders — 下单（需登录）

1. 读当前用户购物车（`getCartItems`），空车 → 400「购物车是空的」
2. 商品价格/库存取实时值（非购物车快照）
3. 事务 `prisma.$transaction`（交互式）：
   - 逐项校验库存，不足 → throw 带商品名的错误 → catch 后 400「{商品名} 库存不足」
   - 创建 Order + 批量创建 OrderItem（名称/单价快照）
   - 原子扣库存 `stock: { decrement: quantity }`
   - 清空购物车 `cartItem.deleteMany({ userId })`
4. 金额：`originalAmount = Σ 单价×数量`；`membershipLevel` 用 `computeMembership(user.totalSpent)` 重算当前等级；`discountRate` 取对应档位；`totalAmount = Math.round(originalAmount * discountRate * 100) / 100`
5. 返回完整订单（含 id）

### GET /api/orders — 我的订单列表（需登录）

- 按 `userId` 查询，`orderBy: { id: "desc" }`，含 items（用于统计总件数）

### GET /api/orders/[id] — 订单详情（需登录）

- 校验归属：`findFirst({ where: { id, userId } })`，不属于自己 → 404（不泄露他人订单存在性）

### PUT /api/orders/[id] — 模拟支付（需登录）

- 校验归属；状态必须 `PENDING`，否则 400「当前状态不可支付」
- 事务：`status → PAID`；`User.totalSpent += totalAmount`；按新 totalSpent 重算 `membershipLevel`
- 返回更新后订单

### PUT /api/orders/[id]/cancel — 取消订单（需登录）

- 校验归属；状态已是 `CANCELLED` → 400「订单已取消」
- 事务：`status → CANCELLED`；逐项归还库存 `stock: { increment: quantity }`
- 返回更新后订单

## 前端页面

### /orders — 订单列表（Server Component, force-dynamic）

- `getSession()` → userId，直接 prisma 查询（不经 API）
- 表格：订单号 `#id`、实付金额、状态标签、时间；空态「暂无订单」
- 整行点击进入详情

### /orders/[id] — 订单详情（Server Component, force-dynamic）

- 商品明细表（名称/单价/数量/小计）
- 合计区：原价 → 折扣率（心悦 X 折）→ 实付
- 状态标签 + 下单时间
- 操作区由 Client 组件 `OrderActions` 渲染

## 组件

### OrderActions.tsx（Client）

| 状态 | 按钮 |
|------|------|
| PENDING | 「模拟支付」+「取消订单」 |
| PAID / SHIPPED / DELIVERED | 「取消订单」 |
| CANCELLED | 无 |

- 支付：`PUT /api/orders/[id]`；取消：`PUT /api/orders/[id]/cancel`
- busy 状态防重复点击；错误 `alert` 展示；成功 `router.refresh()`

### OrderStatusBadge.tsx（Server，纯展示）

- PENDING→待付款（黄）、PAID→已支付（蓝）、SHIPPED→已发货（紫）、DELIVERED→已完成（绿）、CANCELLED→已取消（灰）

### SubmitOrderButton.tsx（Client）

- 替换购物车页断掉的 `/checkout` 链接
- 点击 → `POST /api/orders` → 成功 `router.push('/orders/' + id)`；缺货显示商品名；失败禁用并提示
- 购物车为空时按钮禁用

## 错误处理与安全

- 所有接口 `requireAuth` + `isAuthError`，沿用 `apiError`/`apiSuccess`
- 归属校验统一 `findFirst({ id, userId })`
- 金额展示 `toFixed(2)`；内部计算用 `Math.round(x*100)/100` 避免浮点误差
- 下单/支付/取消均在事务内保证原子性

## 验证计划

1. curl 全流程：注册/登录 → 加购 → 下单（校验：库存扣减、购物车清空、金额/折扣正确）→ 支付（校验：状态、totalSpent 累加、等级变化）→ 取消（校验：库存归还）
2. 缺货场景：购物车数量调到超库存 → 下单返回具体商品名
3. 归属校验：另一用户访问 → 404/400
4. CDP 浏览器截图验证 /orders 列表、/orders/[id] 详情、按钮状态切换
5. `npx tsc --noEmit` 类型检查
