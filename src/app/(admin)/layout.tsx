import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminSidebar from "@/components/admin/AdminSidebar";

// 管理后台布局：Sidebar + 认证（proxy 已做路由级拦截，这里是 Server 端纵深防御）
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/");

  return (
    <div className="flex min-h-screen bg-gray-100">
      <AdminSidebar />
      <main className="min-w-0 flex-1 p-6">{children}</main>
    </div>
  );
}
