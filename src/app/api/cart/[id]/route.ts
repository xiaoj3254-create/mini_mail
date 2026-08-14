import { NextRequest } from "next/server";
import { requireAuth, isAuthError, apiError, apiSuccess } from "@/lib/api-utils";
import { cartUpdateSchema } from "@/lib/validations";
import { prisma } from "@/lib/prisma";
import { getCartItems } from "@/lib/cart";

/** 校验购物车项 ID 并确认其属于当前用户，返回该项（含商品库存） */
async function getOwnedItem(id: number, userId: number) {
  return prisma.cartItem.findFirst({
    where: { id, userId },
    include: { product: { select: { stock: true } } },
  });
}

/** PUT /api/cart/[id] — 修改数量（需登录，数量不能超过库存） */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth();
    if (isAuthError(auth)) return auth;

    const id = parseInt((await params).id);
    if (isNaN(id)) {
      return apiError("无效的购物车项 ID", 400);
    }

    const body = await request.json().catch(() => null);
    const parsed = cartUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.issues[0].message, 400);
    }

    const { quantity } = parsed.data;

    // 只允许操作自己的购物车项
    const item = await getOwnedItem(id, auth.userId);
    if (!item) {
      return apiError("购物车项不存在", 404);
    }
    if (quantity > item.product.stock) {
      return apiError("库存不足", 400);
    }

    await prisma.cartItem.update({ where: { id }, data: { quantity } });

    return apiSuccess(await getCartItems(auth.userId));
  } catch {
    return apiError("服务器错误", 500);
  }
}

/** DELETE /api/cart/[id] — 删除购物车项（需登录） */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth();
    if (isAuthError(auth)) return auth;

    const id = parseInt((await params).id);
    if (isNaN(id)) {
      return apiError("无效的购物车项 ID", 400);
    }

    // 只允许删除自己的购物车项
    const item = await getOwnedItem(id, auth.userId);
    if (!item) {
      return apiError("购物车项不存在", 404);
    }

    await prisma.cartItem.delete({ where: { id } });

    return apiSuccess(await getCartItems(auth.userId));
  } catch {
    return apiError("服务器错误", 500);
  }
}
