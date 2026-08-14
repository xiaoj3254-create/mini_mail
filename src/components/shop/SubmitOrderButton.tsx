"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** 购物车页「提交订单」：POST /api/orders，成功跳转订单详情，缺货弹具体商品名 */
export default function SubmitOrderButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    setBusy(true);
    try {
      const res = await fetch("/api/orders", { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        alert(data?.error ?? "下单失败");
        return;
      }
      router.push(`/orders/${data.id}`);
      router.refresh();
    } catch {
      alert("网络错误，请重试");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={handleSubmit}
      disabled={busy}
      className="rounded-lg bg-blue-600 px-8 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
    >
      {busy ? "提交中…" : "提交订单"}
    </button>
  );
}
