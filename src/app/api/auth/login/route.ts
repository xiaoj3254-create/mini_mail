import { NextRequest } from "next/server";
import { loginSchema } from "@/lib/validations";
import { verifyPassword, setSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { apiError, apiSuccess } from "@/lib/api-utils";

// 防计时侧信道攻击：即使用户不存在也执行 bcrypt 比对
const DUMMY_HASH =
  "$2b$12$jG/BTzi/aSNa61vX7Bl8yO35MW97lxpPaoTRGYH04nxKWHde464Wi";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return apiError(parsed.error.issues[0].message, 400);
    }

    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({ where: { email } });

    // 始终执行 bcrypt 比对 — 即使用户不存在也跑一次，防止通过响应时间判断邮箱是否已注册
    const match = await verifyPassword(password, user?.password ?? DUMMY_HASH);

    // 统一错误提示 — 不区分"用户不存在"和"密码错误"，防止撞库攻击
    if (!user || !match) {
      return apiError("邮箱或密码错误", 401);
    }

    // 写入 session Cookie
    await setSession(user.id, user.email, user.role);

    return apiSuccess({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
  } catch {
    return apiError("服务器错误", 500);
  }
}
