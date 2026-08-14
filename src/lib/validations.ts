import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("请输入有效的邮箱"),
  password: z.string().min(6, "密码至少6位"),
  name: z.string().min(1, "请输入姓名"),
});

export const loginSchema = z.object({
  email: z.string().email("请输入有效的邮箱"),
  password: z.string().min(1, "请输入密码"),
});

export const productSchema = z.object({
  name: z.string().min(1, "请输入商品名称"),
  description: z.string().min(1, "请输入商品描述"),
  price: z.number().positive("价格必须大于0"),
  stock: z.number().int().min(0, "库存不能为负数"),
  images: z.array(z.string()).default([]),
  categoryId: z.number().int().positive("请选择分类"),
});

export const categorySchema = z.object({
  name: z.string().min(1, "请输入分类名称"),
  slug: z.string().min(1, "请输入分类标识"),
  description: z.string().optional(),
});

export const cartAddSchema = z.object({
  productId: z.number().int().positive("请选择商品"),
  quantity: z.number().int().min(1, "数量至少为1").default(1),
});

export const cartUpdateSchema = z.object({
  quantity: z.number().int().min(1, "数量至少为1"),
});

export const orderStatusSchema = z.object({
  status: z.enum(["PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"]),
});
