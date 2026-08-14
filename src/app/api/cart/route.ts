import { NextRequest } from "next/server";
import { requireAuth, isAuthError, apiError, apiSuccess } from "@/lib/api-utils";
import { cartAddSchema } from "@/lib/validations";
import { prisma } from "@/lib/prisma";
import { getCartItems } from "@/lib/cart";

/** GET /api/cart — 获取当前用户购物车（需登录） */
export async function GET() {
  const auth = await requireAuth();
  if (isAuthError(auth)) return auth;

  const items = await getCartItems(auth.userId);
  return apiSuccess(items);
}

/** POST /api/cart — 加入购物车（需登录）；已有该商品则累加数量，超出库存报错 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth();
    if (isAuthError(auth)) return auth;

    const body = await request.json().catch(() => null);
    const parsed = cartAddSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.issues[0].message, 400);
    }

    const { productId, quantity } = parsed.data;

    // 商品存在性检查
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { stock: true },
    });
    if (!product) {
      return apiError("商品不存在", 404);
    }
    if (product.stock === 0) {
      return apiError("商品已售罄", 400);
    }

    // 已有数量 + 新增数量不能超过库存
    const existing = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId: auth.userId, productId } },
      select: { quantity: true },
    });
    const newQuantity = (existing?.quantity ?? 0) + quantity;
    if (newQuantity > product.stock) {
      return apiError("库存不足", 400);
    }

    // upsert：已有则更新数量，否则新建
    await prisma.cartItem.upsert({
      where: { userId_productId: { userId: auth.userId, productId } },
      update: { quantity: newQuantity },
      create: { userId: auth.userId, productId, quantity },
    });

    return apiSuccess(await getCartItems(auth.userId));
  } catch {
    return apiError("服务器错误", 500);
  }
}
