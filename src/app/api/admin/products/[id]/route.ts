import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError, apiError, apiSuccess } from "@/lib/api-utils";
import { productSchema } from "@/lib/validations";

type Params = { params: Promise<{ id: string }> };

function parseId(id: string): number | null {
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// PUT /api/admin/products/[id] — 更新商品（并发删除时返回 404 而非 500）
export async function PUT(request: NextRequest, { params }: Params) {
  const admin = await requireAdmin();
  if (isAuthError(admin)) return admin;

  const id = parseId((await params).id);
  if (id === null) return apiError("参数错误", 400);

  const body = await request.json().catch(() => null);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || "参数错误", 400);
  }

  const { images, ...rest } = parsed.data;
  try {
    const product = await prisma.product.update({
      where: { id },
      data: { ...rest, images: JSON.stringify(images) },
    });
    return apiSuccess(product);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
      return apiError("商品不存在", 404);
    }
    return apiError("更新商品失败", 500);
  }
}

// DELETE /api/admin/products/[id] — 删除商品
// 保护：有进行中的订单（未取消）引用时禁止删除；删除时同步清理购物车并返回数量提示
export async function DELETE(_request: NextRequest, { params }: Params) {
  const admin = await requireAdmin();
  if (isAuthError(admin)) return admin;

  const id = parseId((await params).id);
  if (id === null) return apiError("参数错误", 400);

  const exists = await prisma.product.findUnique({ where: { id } });
  if (!exists) return apiError("商品不存在", 404);

  // 未完成订单保护：否则删除后对应订单取消时无法归还库存
  const activeRefs = await prisma.orderItem.count({
    where: { productId: id, order: { status: { not: "CANCELLED" } } },
  });
  if (activeRefs > 0) {
    return apiError("该商品有进行中的订单，无法删除", 400);
  }

  try {
    const deletedCartItems = await prisma.$transaction(async (tx) => {
      const carts = await tx.cartItem.deleteMany({ where: { productId: id } });
      await tx.product.delete({ where: { id } });
      return carts.count;
    });
    return apiSuccess({ ok: true, deletedCartItems });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
      return apiError("商品不存在", 404);
    }
    return apiError("删除商品失败", 500);
  }
}
