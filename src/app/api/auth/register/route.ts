import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { registerSchema } from "@/lib/validations";
import { hashPassword, setSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { apiError, apiSuccess } from "@/lib/api-utils";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.issues[0].message, 400);
    }

    const { email, password, name } = parsed.data;

    // 邮箱唯一性检查
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return apiError("该邮箱已被注册", 409);
    }

    // 哈希密码并创建用户
    const hashed = await hashPassword(password);
    const user = await prisma.user.create({
      data: { email, password: hashed, name },
    });

    // 写入 session Cookie
    await setSession(user.id, user.email, user.role);

    return apiSuccess(
      {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      201
    );
  } catch (error) {
    // 并发注册时 findUnique 检查通过但 create 触发唯一约束冲突
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return apiError("该邮箱已被注册", 409);
    }
    return apiError("服务器错误", 500);
  }
}
