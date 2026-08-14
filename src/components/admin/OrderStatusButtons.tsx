"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ORDER_STATUS } from "@/lib/orders";

// 状态流转：PENDING → PAID → SHIPPED → DELIVERED；任意状态可取消
const NEXT: Record<string, string> = {
  PENDING: "PAID",
  PAID: "SHIPPED",
  SHIPPED: "DELIVERED",
};

interface Props {
  orderId: number;
  status: string;
}

export default function OrderStatusButtons({ orderId, status }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function update(newStatus: string) {
    setBusy(true);

    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        alert(data?.error || "更新失败，请重试");
        return;
      }

      router.refresh();
    } catch {
      alert("网络错误，请重试");
    } finally {
      setBusy(false);
    }
  }

  if (status === "CANCELLED") {
    return <span className="text-sm text-gray-400">已取消</span>;
  }

  const next = NEXT[status];

  return (
    <div className="flex items-center gap-2">
      {next && (
        <button
          onClick={() => update(next)}
          disabled={busy}
          className="rounded-md bg-blue-600 px-3 py-1.5 text-xs text-white hover:bg-blue-700 disabled:opacity-50"
        >
          设为{ORDER_STATUS[next]?.label ?? next}
        </button>
      )}
      <button
        onClick={() => update("CANCELLED")}
        disabled={busy}
        className="text-xs text-red-600 hover:text-red-700 disabled:opacity-50"
      >
        取消订单
      </button>
    </div>
  );
}
