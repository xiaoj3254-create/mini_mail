import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError, apiError, apiSuccess } from "@/lib/api-utils";
import { orderStatusSchema } from "@/lib/validations";
import {
  canTransition,
  restoreStockForOrder,
  sumItemCount,
  ORDER_STATUS,
} from "@/lib/orders";
import { creditPayment, reversePaymentCredit } from "@/lib/membership";

type Params = { params: Promise<{ id: string }> };

/**
 * PUT /api/admin/orders/[id] — 更新订单状态。
 * 与用户端支付/取消保持一致：只能前进（PENDING→PAID→SHIPPED→DELIVERED，任意未完成状态可取消），
 * 且承担对应的账目副作用（支付累加会员消费、取消归还库存并回滚会员消费）。
 */
export async function PUT(request: NextRequest, { params }: Params) {
  const admin = await requireAdmin();
  if (isAuthError(admin)) return admin;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return apiError("参数错误", 400);

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, email: true, name: true } },
      items: { select: { productId: true, quantity: true } },
    },
  });
  if (!order) return apiError("订单不存在", 404);

  const body = await request.json().catch(() => null);
  const parsed = orderStatusSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || "参数错误", 400);
  }
  const newStatus = parsed.data.status;

  // 状态流转校验：不允许倒退（PAID→PENDING）或复活已取消订单（CANCELLED→PAID）
  if (!canTransition(order.status, newStatus)) {
    const from = ORDER_STATUS[order.status]?.label ?? order.status;
    const to = ORDER_STATUS[newStatus]?.label ?? newStatus;
    return apiError(`不能从「${from}」改为「${to}」`, 400);
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      // 条件更新，并发安全：仅当仍是读取时的状态才更新，count===0 说明状态已被并发修改
      const res = await tx.order.updateMany({
        where: { id, status: order.status },
        data: { status: newStatus },
      });
      if (res.count === 0) return null;

      // 支付：首次从待付款转已支付时累加会员消费（与用户端支付同一条账目）
      if (newStatus === "PAID" && order.status === "PENDING") {
        await creditPayment(tx, order.userId, order.totalAmount);
      }

      // 取消：归还库存；若该订单已支付过（PAID/SHIPPED 被取消），回滚会员消费
      if (newStatus === "CANCELLED") {
        await restoreStockForOrder(tx, order.items);
        if (order.status === "PAID" || order.status === "SHIPPED") {
          await reversePaymentCredit(tx, order.userId, order.totalAmount);
        }
      }

      return tx.order.findUnique({
        where: { id },
        include: {
          user: { select: { id: true, email: true, name: true } },
          items: { select: { quantity: true } },
        },
      });
    });

    if (!updated) return apiError("订单状态已被并发修改，请刷新后重试", 409);
    return apiSuccess({ ...updated, itemCount: sumItemCount(updated.items) });
  } catch {
    return apiError("服务器错误", 500);
  }
}
