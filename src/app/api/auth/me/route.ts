import { getUserById } from "@/lib/auth";
import { requireAuth, isAuthError, apiError, apiSuccess } from "@/lib/api-utils";

export async function GET() {
  try {
    // 遵循项目约定：requireAuth() + isAuthError() 守卫；userId 直接用已验证的 payload，不再二次验签
    const auth = await requireAuth();
    if (isAuthError(auth)) return auth;

    const user = await getUserById(auth.userId);
    if (!user) {
      return apiError("用户不存在", 404);
    }
    return apiSuccess(user);
  } catch {
    return apiError("服务器错误", 500);
  }
}
