import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken, type JWTPayload } from "@/lib/jwt";

// proxy 运行环境不支持 next/headers 的 cookies()，只能从 request 直接读 token
async function getPayload(request: NextRequest): Promise<JWTPayload | null> {
  const token = request.cookies.get("token")?.value;
  if (!token) return null;
  return verifyToken(token);
}

// 需登录的用户路由
const USER_PROTECTED = ["/cart", "/checkout", "/orders", "/profile"];

function needsAuth(pathname: string): "admin" | "user" | "none" {
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")) {
    return "admin";
  }
  if (USER_PROTECTED.some((p) => pathname.startsWith(p))) {
    return "user";
  }
  return "none";
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. 先判断是否需要认证，避免公开页面执行无意义的 JWT 验证
  const authRequired = needsAuth(pathname);
  const isAuthPage = ["/login", "/register", "/admin/login"].some((p) =>
    pathname.startsWith(p)
  );

  // 2. 公开页面直接放行
  if (authRequired === "none" && !isAuthPage) {
    return NextResponse.next();
  }

  // 3. 仅在需要时才验证 token
  const payload = await getPayload(request);

  // 4. 管理后台保护
  if (authRequired === "admin") {
    if (!payload) {
      // /admin/login 页面不存在，复用前台 /login；带上 redirect 让登录后回到原页面
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (payload.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // 5. 用户路由保护
  if (authRequired === "user") {
    if (!payload) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 6. 已登录用户进入登录页 → 跳转
  if (isAuthPage && payload) {
    if (payload.role === "ADMIN") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return NextResponse.redirect(new URL("/", request.url));
  }

  // 其余受保护页面：放行（API 层会自己从 cookie 验签，proxy 不注入信任头）
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/cart/:path*",
    "/checkout/:path*",
    "/orders/:path*",
    "/profile/:path*",
    "/admin/:path*",
    "/login/:path*",
    "/register/:path*",
  ],
};
