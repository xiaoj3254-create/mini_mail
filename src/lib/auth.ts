import { SignJWT } from "jose";
import { cookies } from "next/headers";
import { verifyToken, getJWTSecret, type JWTPayload } from "@/lib/jwt";
import { hashPassword, comparePassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

// ── 类型导出 ──
export type { JWTPayload };

// ── 密码工具 ──
export { hashPassword };
export { comparePassword as verifyPassword };

// ── JWT ──
export { verifyToken };

/** 签发 JWT token */
export async function signToken(payload: JWTPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(getJWTSecret());
}

// ── Session 管理 ──

/** 写入 httpOnly Cookie（登录/注册成功后调用） */
export async function setSession(
  userId: number,
  email: string,
  role: string
): Promise<void> {
  const token = await signToken({ userId, email, role });
  const cookieStore = await cookies();
  cookieStore.set("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7, // 7 天
    path: "/",
  });
}

/** 从 Cookie 读取 JWT payload（不查数据库） */
export async function getSession(): Promise<JWTPayload | null> {
  const token = (await cookies()).get("token")?.value;
  if (!token) return null;
  return verifyToken(token);
}

/** 按用户 ID 查完整信息（不含密码）；userId 来自已验证的 JWT payload，避免二次验签 */
export async function getUserById(userId: number) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      totalSpent: true,
      membershipLevel: true,
      createdAt: true,
    },
  });
}

/** 清除 Cookie（退出登录） */
export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set("token", "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0, // 立即过期
    path: "/",
  });
}
