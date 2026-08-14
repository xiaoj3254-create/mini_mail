import Link from "next/link";
import { getSession } from "@/lib/auth";
import AuthButtons from "@/components/layout/AuthButtons";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <div className="flex min-h-screen flex-col">
      {/* 顶部导航 */}
      <header className="sticky top-0 z-50 border-b bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          <Link href="/products" className="text-lg font-bold text-blue-600">
            Mini Mall
          </Link>
          <nav className="flex items-center gap-4 text-sm text-gray-600">
            <Link href="/products" className="hover:text-gray-900">商品</Link>
            <Link href="/cart" className="hover:text-gray-900">购物车</Link>
            <Link href="/orders" className="hover:text-gray-900">订单</Link>
            <AuthButtons
              isLoggedIn={!!session}
              email={session?.email}
            />
          </nav>
        </div>
      </header>

      {/* 主内容 */}
      <main className="flex-1">{children}</main>

      {/* 底部 */}
      <footer className="border-t bg-white py-6 text-center text-sm text-gray-400">
        Mini Mall © 2026
      </footer>
    </div>
  );
}