import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAuthError, apiError, apiSuccess } from "@/lib/api-utils";

type Params = { params: Promise<{ id: string }> };

// DELETE /api/admin/categories/[id] — 删除分类（有关联商品时返回 400）
export async function DELETE(_request: NextRequest, { params }: Params) {
  const admin = await requireAdmin();
  if (isAuthError(admin)) return admin;

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return apiError("参数错误", 400);

  const exists = await prisma.category.findUnique({ where: { id } });
  if (!exists) return apiError("分类不存在", 404);

  try {
    await prisma.category.delete({ where: { id } });
    return apiSuccess({ ok: true });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2003") {
      return apiError("该分类下还有商品，请先删除或调整商品", 400);
    }
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
      return apiError("分类不存在", 404);
    }
    return apiError("删除分类失败", 500);
  }
}
