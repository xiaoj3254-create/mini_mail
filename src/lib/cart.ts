import { prisma } from "@/lib/prisma";
import { parseImages } from "@/lib/images";

/** 购物车项（前端消费的扁平结构） */
export interface CartItemDto {
  id: number;
  productId: number;
  name: string;
  price: number;
  stock: number;
  image: string;
  quantity: number;
}

/** 查询某用户全部购物车项，带商品快照信息（名称/价格/库存/图片） */
export async function getCartItems(userId: number): Promise<CartItemDto[]> {
  const items = await prisma.cartItem.findMany({
    where: { userId },
    include: { product: true },
    orderBy: { id: "desc" },
  });

  return items.map((i) => ({
    id: i.id,
    productId: i.productId,
    name: i.product.name,
    price: i.product.price,
    stock: i.product.stock,
    image: parseImages(i.product.images)[0] ?? "",
    quantity: i.quantity,
  }));
}
