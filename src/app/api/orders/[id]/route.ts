import { NextRequest } from "next/server";
import { requireAuth, isAuthError, apiError, apiSuccess } from "@/lib/api-utils";
import { prisma } from "@/lib/prisma";
import { getOrderDetail, toOrderDto } from "@/lib/orders";
import { creditPayment } from "@/lib/membership";

/** 解析订单 id，非法返回 null */
function parseId(raw: string): number | null {
  const id = parseInt(raw);
  return isNaN(id) ? null : id;
}

/** GET /api/orders/[id] — 订单详情（需登录，仅本人，他人订单 404） */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const id = parseId((await params).id);
  if (id === null) return apiError("无效的订单 ID", 400);

  const order = await getOrderDetail(auth.userId, id);
  if (!order) return apiError("订单不存在", 404);
  return apiSuccess(order);
}

/** PUT /api/orders/[id] — 模拟支付（PENDING → PAID，累加消费并重算会员等级） */
export async function PUT(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth();
    if (isAuthError(auth)) return auth;

    const id = parseId((await params).id);
    if (id === null) return apiError("无效的订单 ID", 400);

    const order = await prisma.order.findFirst({ where: { id, userId: auth.userId } });
    if (!order) return apiError("订单不存在", 404);

    const updated = await prisma.$transaction(async (tx) => {
      // 条件更新，并发安全：仅 PENDING 可被置为 PAID，count===0 说明已被支付/非 PENDING
      const res = await tx.order.updateMany({
        where: { id, userId: auth.userId, status: "PENDING" },
        data: { status: "PAID" },
      });
      if (res.count === 0) return null;

      const o = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });
      if (!o) return null; // 防御：订单不可能消失

      // 支付成功：累加累计消费并重算会员等级（集中在 lib/membership.ts）
      await creditPayment(tx, auth.userId, o.totalAmount);
      return o;
    });

    if (!updated) return apiError("当前状态不可支付", 400);
    return apiSuccess(toOrderDto(updated));
  } catch {
    return apiError("服务器错误", 500);
  }
}
