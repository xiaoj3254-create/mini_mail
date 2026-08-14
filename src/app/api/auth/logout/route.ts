import { clearSession } from "@/lib/auth";
import { apiSuccess, apiError } from "@/lib/api-utils";

export async function POST() {
  try {
    await clearSession();
    return apiSuccess({ message: "已退出登录" });
  } catch {
    return apiError("服务器错误", 500);
  }
}
