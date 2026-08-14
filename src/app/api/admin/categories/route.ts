import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError, apiError, apiSuccess } from "@/lib/api-utils";
import { categorySchema } from "@/lib/validations";

// GET /api/admin/categories — 分类列表（含商品数）
export async function GET() {
  const admin = await requireAdmin();
  if (isAuthError(admin)) return admin;

  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { id: "asc" },
  });

  return apiSuccess(categories);
}

// POST /api/admin/categories — 创建分类
export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (isAuthError(admin)) return admin;

  const body = await request.json().catch(() => null);
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || "参数错误", 400);
  }

  try {
    const category = await prisma.category.create({ data: parsed.data });
    return apiSuccess(category, 201);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return apiError("分类名称或标识已存在", 400);
    }
    return apiError("创建分类失败", 500);
  }
}
