import { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api-utils";
import { parseImages } from "@/lib/images";
import { getProducts, parseProductPage } from "@/lib/products";

export async function GET(request: NextRequest) {
  // 复用统一的页码解析（search/category/page 的取值与防 NaN 逻辑集中在 lib/products.ts）
  const { search, category, page } = parseProductPage(
    Object.fromEntries(request.nextUrl.searchParams.entries())
  );

  const result = await getProducts({
    search,
    category,
    page,
  });

  return apiSuccess({
    ...result,
    data: result.data.map((p) => ({ ...p, images: parseImages(p.images) })),
  });
}