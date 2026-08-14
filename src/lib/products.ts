import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export const PAGE_SIZE = 9;

export const PRODUCT_SELECT = {
  id: true,
  name: true,
  price: true,
  stock: true,
  images: true,
  category: { select: { id: true, name: true, slug: true } as const },
} as const;

export interface ProductListParams {
  search?: string;
  category?: string;
  page?: number;
  pageSize?: number;
}

export function buildProductWhere(params: ProductListParams): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {};

  if (params.search) {
    where.OR = [
      { name: { contains: params.search } },
      { description: { contains: params.search } },
    ];
  }

  if (params.category) {
    where.category = { slug: params.category };
  }

  return where;
}

export async function getProducts(params: ProductListParams) {
  // NaN 守卫：params.page 为 undefined 时 ?? 1 使 isNaN(1)→false 走到 params.page!(=undefined)，Math.max(1, undefined)→NaN
  const page = Math.max(1, params.page != null && !isNaN(params.page) ? params.page : 1);
  const pageSize = params.pageSize || PAGE_SIZE;
  const where = buildProductWhere(params);

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: PRODUCT_SELECT,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.product.count({ where }),
  ]);

  return { data: products, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function getProductById(id: number) {
  return prisma.product.findUnique({
    where: { id },
    select: {
      ...PRODUCT_SELECT,
      description: true,
      categoryId: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function getCategoriesWithCount() {
  return prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });
}

export function parseProductPage(searchParams: Record<string, string | string[] | undefined>) {
  const search = typeof searchParams.search === "string" ? searchParams.search : "";
  const category = typeof searchParams.category === "string" ? searchParams.category : "";
  const pageRaw = typeof searchParams.page === "string" ? parseInt(searchParams.page) : 1;
  const page = Math.max(1, isNaN(pageRaw) ? 1 : pageRaw);

  return { search, category, page };
}