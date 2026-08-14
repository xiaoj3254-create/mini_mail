import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError, apiError, apiSuccess } from "@/lib/api-utils";
import { productSchema } from "@/lib/validations";
import { parseImages } from "@/lib/images";

// GET /api/admin/products — 商品列表（含分类名，images 解析为数组）
export async function GET() {
  const admin = await requireAdmin();
  if (isAuthError(admin)) return admin;

  const products = await prisma.product.findMany({
    include: { category: { select: { id: true, name: true } } },
    orderBy: { id: "desc" },
  });

  return apiSuccess(products.map((p) => ({ ...p, images: parseImages(p.images) })));
}

// POST /api/admin/products — 创建商品
export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (isAuthError(admin)) return admin;

  const body = await request.json().catch(() => null);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || "参数错误", 400);
  }

  const { images, ...rest } = parsed.data;
  const product = await prisma.product.create({
    data: { ...rest, images: JSON.stringify(images) },
  });

  return apiSuccess(product, 201);
}
