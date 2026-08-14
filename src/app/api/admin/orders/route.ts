import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError, apiSuccess } from "@/lib/api-utils";
import { sumItemCount } from "@/lib/orders";

// GET /api/admin/orders — 所有订单列表（含用户信息、商品件数）
export async function GET() {
  const admin = await requireAdmin();
  if (isAuthError(admin)) return admin;

  const orders = await prisma.order.findMany({
    include: {
      user: { select: { id: true, email: true, name: true } },
      items: { select: { quantity: true } },
    },
    orderBy: { id: "desc" },
  });

  return apiSuccess(
    orders.map((o) => ({
      ...o,
      itemCount: sumItemCount(o.items),
    }))
  );
}
