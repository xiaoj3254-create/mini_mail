"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  url: string;
  message?: string;
}

// 通用删除按钮：确认后 DELETE，成功后刷新列表；网络错误不卡死按钮
export default function DeleteButton({ url, message = "确定要删除吗？此操作不可恢复。" }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!confirm(message)) return;
    setBusy(true);

    try {
      const res = await fetch(url, { method: "DELETE" });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        alert(data?.error || "删除失败，请重试");
        return;
      }

      // 删除商品时若同步移除了购物车条目，给出提示
      if (typeof data?.deletedCartItems === "number" && data.deletedCartItems > 0) {
        alert(`已删除该商品，并同步移除了 ${data.deletedCartItems} 个购物车条目`);
      }

      router.refresh();
    } catch {
      alert("网络错误，请重试");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={busy}
      className="text-sm text-red-600 hover:text-red-700 disabled:opacity-50"
    >
      {busy ? "删除中…" : "删除"}
    </button>
  );
}
