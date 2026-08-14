"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * 订单操作区：PENDING → 模拟支付 + 取消订单；
 * PAID/SHIPPED/DELIVERED → 取消订单；CANCELLED → 无操作。
 */
export default function OrderActions({ orderId, status }: { orderId: number; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function act(endpoint: string) {
    setBusy(true);
    try {
      const res = await fetch(endpoint, { method: "PUT" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        alert(data?.error ?? "操作失败");
        return;
      }
      router.refresh();
    } catch {
      alert("网络错误，请重试");
    } finally {
      setBusy(false);
    }
  }

  if (status === "CANCELLED") return null;

  return (
    <div className="flex gap-3">
      {status === "PENDING" && (
        <button
          onClick={() => act(`/api/orders/${orderId}`)}
          disabled={busy}
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          模拟支付
        </button>
      )}
      <button
        onClick={() => act(`/api/orders/${orderId}/cancel`)}
        disabled={busy}
        className="rounded-lg border border-gray-300 px-5 py-2 text-sm text-gray-600 hover:border-red-400 hover:text-red-600 disabled:opacity-50"
      >
        取消订单
      </button>
    </div>
  );
}
