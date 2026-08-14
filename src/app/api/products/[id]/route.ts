import { NextRequest } from "next/server";
import { apiSuccess, apiError } from "@/lib/api-utils";
import { parseImages } from "@/lib/images";
import { getProductById } from "@/lib/products";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const productId = parseInt(id);

  if (isNaN(productId)) {
    return apiError("无效的商品 ID", 400);
  }

  const product = await getProductById(productId);

  if (!product) {
    return apiError("商品不存在", 404);
  }

  return apiSuccess({
    ...product,
    images: parseImages(product.images),
  });
}