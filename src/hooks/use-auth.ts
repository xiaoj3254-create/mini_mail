"use client";

import { useEffect, useState } from "react";

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: string;
}

// 登录状态由 httpOnly Cookie 持有，JS 无法直接读取，只能通过 /api/auth/me 判断。
// module 级缓存避免每个按钮都发请求；登录/退出后需调用 clearAuthCache() 失效。
let cached: AuthUser | null | undefined; // undefined = 尚未加载
let inflight: Promise<AuthUser | null> | null = null;

export async function fetchAuthUser(): Promise<AuthUser | null> {
  if (cached !== undefined) return cached;
  if (!inflight) {
    inflight = fetch("/api/auth/me", { cache: "no-store" })
      .then(async (res) => (res.ok ? res.json() : null))
      .then((data) => {
        cached = data;
        return data;
      })
      .catch(() => {
        // 网络错误/接口不可达：视为未登录，避免 loading 永久卡死（按钮一直禁用）
        cached = null;
        return null;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** 登录/退出成功后调用，使缓存失效，让下个挂载的组件重新拉取用户信息 */
export function clearAuthCache() {
  cached = undefined;
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    fetchAuthUser().then((u) => {
      if (active) setUser(u);
    });
    return () => {
      active = false;
    };
  }, []);

  return {
    user,
    loading: user === undefined,
    isLoggedIn: user !== null && user !== undefined,
  };
}
