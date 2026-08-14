import Link from "next/link";
import { getSession } from "@/lib/auth";
import NavLink from "./NavLink";

const NAV = [
  { href: "/admin", label: "仪表盘" },
  { href: "/admin/products", label: "商品管理" },
  { href: "/admin/orders", label: "订单管理" },
  { href: "/admin/categories", label: "分类管理" },
];

export default async function AdminSidebar() {
  const session = await getSession();

  return (
    <aside className="flex w-56 shrink-0 flex-col bg-slate-900 text-slate-300">
      {/* 品牌区 */}
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
          M
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-white">Mini Mall</p>
          <p className="text-[11px] text-slate-400">管理后台</p>
        </div>
      </div>

      {/* 导航 */}
      <nav className="flex-1 space-y-1 px-3 py-2">
        {NAV.map((item) => (
          <NavLink key={item.href} href={item.href} label={item.label} />
        ))}
      </nav>

      {/* 底部：管理员信息 */}
      <div className="border-t border-slate-800 px-5 py-4">
        <p className="mb-2 truncate text-xs text-slate-400">{session?.email}</p>
        <Link
          href="/products"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 transition hover:text-white"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-3.5 w-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          返回商城
        </Link>
      </div>
    </aside>
  );
}
