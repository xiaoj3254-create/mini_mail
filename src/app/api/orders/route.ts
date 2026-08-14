import { NextRequest } from "next/server";
import { requireAuth, isAuthError, apiError, apiSuccess } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { getOrderList, toOrderDto, calcOrderAmounts, OrderError } from "@/lib/orders";

/** GET /api/orders — 我的订单列表（需登录） */
export async function GET() {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;
  return apiSuccess(await getOrderList(auth.userId));
}

/**
 * POST /api/orders — 从购物车下单（需登录）
 * 单个事务：读购物车 → 创建订单+明细 → 条件扣库存（并发守卫） → 清空购物车。
 * 缺货时抛 OrderError，返回「{商品名} 库存不足」。
 */
export async function POST(_request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (isAuthError(auth)) return auth;

    const order = await prisma.$transaction(async (tx) => {
      // 1. 读购物车（商品实时价格/库存）
      const cartItems = await tx.cartItem.findMany({
        where: { userId: auth.userId },
        include: { product: true },
      });
      if (cartItems.length === 0) throw new OrderError("购物车是空的");

      // 2. 金额（按当前累计消费重算等级与折扣）
      const user = await tx.user.findUnique({ where: { id: auth.userId } });
      if (!user) throw new OrderError("用户不存在");
      const amounts = calcOrderAmounts(
        cartItems.map((i) => ({ price: i.product.price, quantity: i.quantity })),
        user.totalSpent
      );

      // 3. 创建订单 + 明细（名称/单价快照）
      const order = await tx.order.create({
        data: {
          userId: auth.userId,
          originalAmount: amounts.originalAmount,
          discountRate: amounts.discountRate,
          totalAmount: amounts.totalAmount,
          membershipLevel: amounts.membershipLevel,
          items: {
            create: cartItems.map((i) => ({
              productId: i.productId,
              productName: i.product.name,
              price: i.product.price,
              quantity: i.quantity,
            })),
          },
        },
        include: { items: true },
      });

      // 4. 条件扣库存（并发安全守卫：库存不足时 updateMany 匹配 0 条 → 抛 OrderError）
      for (const i of cartItems) {
        const r = await tx.product.updateMany({
          where: { id: i.productId, stock: { gte: i.quantity } },
          data: { stock: { decrement: i.quantity } },
        });
        if (r.count === 0) throw new OrderError(`${i.product.name} 库存不足`);
      }

      // 5. 清空购物车
      await tx.cartItem.deleteMany({ where: { userId: auth.userId } });
      return order;
    });

    return apiSuccess(toOrderDto(order), 201);
  } catch (e) {
    if (e instanceof OrderError) return apiError(e.message, 400);
    return apiError("服务器错误", 500);
  }
}
