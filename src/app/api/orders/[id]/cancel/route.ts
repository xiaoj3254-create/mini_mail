import { NextRequest } from "next/server";
import { requireAuth, isAuthError, apiError, apiSuccess } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { toOrderDto, restoreStockForOrder } from "@/lib/orders";
import { reversePaymentCredit } from "@/lib/membership";

/** PUT /api/orders/[id]/cancel — 取消订单（仅待付款/已支付可取消，已发货后不可取消） */
export async function PUT(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth();
    if (isAuthError(auth)) return auth;

    const id = parseInt((await params).id);
    if (isNaN(id)) return apiError("无效的订单 ID", 400);

    const order = await prisma.order.findFirst({ where: { id, userId: auth.userId } });
    if (!order) return apiError("订单不存在", 404);

    // 只允许取消待付款/已支付订单；已发货/已完成订单不可取消
    if (order.status !== "PENDING" && order.status !== "PAID") {
      return apiError("已发货或已完成的订单不可取消", 400);
    }

    const updated = await prisma.$transaction(async (tx) => {
      // 条件更新，并发安全：仅 PENDING/PAID 可被取消，count===0 说明状态已变化
      const res = await tx.order.updateMany({
        where: { id, userId: auth.userId, status: { in: ["PENDING", "PAID"] } },
        data: { status: "CANCELLED" },
      });
      if (res.count === 0) return null;

      // 归还库存（商品被删则跳过）
      const items = await tx.orderItem.findMany({
        where: { orderId: id },
        select: { productId: true, quantity: true },
      });
      await restoreStockForOrder(tx, items);

      // 若该订单已支付过：回滚累计消费并重算会员等级（集中在 lib/membership.ts）
      if (order.status === "PAID") {
        await reversePaymentCredit(tx, auth.userId, order.totalAmount);
      }

      return tx.order.findUnique({
        where: { id },
        include: { items: true },
      });
    });

    if (!updated) return apiError("订单已取消或状态已变化", 400);
    return apiSuccess(toOrderDto(updated));
  } catch {
    return apiError("服务器错误", 500);
  }
}
