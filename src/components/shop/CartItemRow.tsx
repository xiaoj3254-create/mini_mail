"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CartItemDto } from "@/lib/cart";

interface CartItemRowProps {
  item: CartItemDto;
}

export default function CartItemRow({ item }: CartItemRowProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const subtotal = item.price * item.quantity;
  const minusDisabled = busy || item.quantity <= 1;
  const plusDisabled = busy || item.quantity >= item.stock;

  /** 调 API 更新数量，成功后刷新服务端渲染的页面 */
  async function updateQuantity(quantity: number) {
    if (quantity === item.quantity) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/cart/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        router.refresh();
      } else {
        alert(data?.error || "修改失败");
      }
    } catch {
      alert("网络错误，请重试");
    } finally {
      setBusy(false);
    }
  }

  /** 调 API 删除该项，成功后刷新 */
  async function removeItem() {
    setBusy(true);
    try {
      const res = await fetch(`/api/cart/${item.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        router.refresh();
      } else {
        alert(data?.error || "删除失败");
      }
    } catch {
      alert("网络错误，请重试");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-4 px-4 py-4">
      {item.image ? (
        <img
          src={item.image}
          alt={item.name}
          className="h-16 w-16 rounded object-cover"
        />
      ) : (
        <div className="h-16 w-16 rounded bg-gray-100" />
      )}

      <div className="flex-1">
        <p className="font-medium text-gray-900">{item.name}</p>
        <p className="mt-0.5 text-sm text-gray-500">
          ¥{item.price.toFixed(2)}
          {item.quantity >= item.stock && (
            <span className="ml-2 text-xs text-amber-600">已达库存上限</span>
          )}
        </p>
      </div>

      <div className="flex items-center rounded-lg border">
        <button
          onClick={() => updateQuantity(item.quantity - 1)}
          disabled={minusDisabled}
          className="px-3 py-2 text-gray-600 hover:bg-gray-100 disabled:opacity-40"
        >
          −
        </button>
        <span className="min-w-[2rem] text-center text-sm">{item.quantity}</span>
        <button
          onClick={() => updateQuantity(item.quantity + 1)}
          disabled={plusDisabled}
          className="px-3 py-2 text-gray-600 hover:bg-gray-100 disabled:opacity-40"
        >
          +
        </button>
      </div>

      <p className="w-24 text-right font-medium text-gray-900">
        ¥{subtotal.toFixed(2)}
      </p>

      <button
        onClick={removeItem}
        disabled={busy}
        className="text-sm text-gray-400 hover:text-red-600 disabled:opacity-40"
      >
        删除
      </button>
    </div>
  );
}
