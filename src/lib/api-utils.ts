import { NextResponse } from "next/server";
import { getSession } from "./auth";
import type { JWTPayload } from "./jwt";

export function apiError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

/** 要求登录，未认证时返回 401 响应；调用方需检查返回值类型 */
export async function requireAuth(): Promise<JWTPayload | ReturnType<typeof apiError>> {
  const user = await getSession();
  if (!user) {
    return apiError("请先登录", 401);
  }
  return user;
}

/** 要求管理员，非管理员返回 403 响应；调用方需检查返回值类型 */
export async function requireAdmin(): Promise<JWTPayload | ReturnType<typeof apiError>> {
  const result = await requireAuth();
  // 401 错误直接透传
  if (isAuthError(result)) return result;
  if (result.role !== "ADMIN") {
    return apiError("无权限访问", 403);
  }
  return result;
}

/** 类型守卫：检查 requireAuth/requireAdmin 的返回值是否为错误响应 */
export function isAuthError(
  result: JWTPayload | NextResponse
): result is NextResponse {
  return result instanceof NextResponse;
}