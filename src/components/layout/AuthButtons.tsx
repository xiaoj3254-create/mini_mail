"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { clearAuthCache } from "@/hooks/use-auth";

interface AuthButtonsProps {
  isLoggedIn: boolean;
  /** 登录用户的邮箱（显示在导航栏） */
  email?: string;
}

/**
 * 导航栏右侧的登录态区域：
 * 未登录 → "登录 / 注册"链接；已登录 → 邮箱 + "退出"按钮。
 * 登录态由 Server layout 通过 getSession() 传入（避免客户端额外请求）。
 */
export default function AuthButtons({ isLoggedIn, email }: AuthButtonsProps) {
  const router = useRouter();

  if (!isLoggedIn) {
    return (
      <>
        <Link href="/login" className="hover:text-gray-900">
          登录
        </Link>
        <Link
          href="/register"
          className="rounded-md bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-700"
        >
          注册
        </Link>
      </>
    );
  }

  async function handleLogout() {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) return;
      // 让 useAuth 缓存失效，避免其他组件仍以为已登录
      clearAuthCache();
      router.push("/");
      router.refresh();
    } catch {
      alert("退出失败，请重试");
    }
  }

  return (
    <>
      <span className="max-w-[10rem] truncate text-gray-500">{email}</span>
      <button onClick={handleLogout} className="text-gray-600 hover:text-red-600">
        退出
      </button>
    </>
  );
}
