"use client";

import { useState } from "react";
import { useCartStore } from "@/store/cart-store";
import { useAuth } from "@/hooks/use-auth";

interface AddToCartButtonProps {
  productId: number;
  productName: string;
  price: number;
  image: string;
  stock: number;
}

export default function AddToCartButton({
  productId,
  productName,
  price,
  image,
  stock,
}: AddToCartButtonProps) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");
  const { isLoggedIn, loading } = useAuth();
  const addItem = useCartStore((s) => s.addItem);
  const isOutOfStock = stock === 0;

  const handleAdd = async () => {
    if (loading) return;
    setError("");

    try {
      if (isLoggedIn) {
        // 登录用户：走服务端购物车 API
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, quantity }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "加入购物车失败");
          return;
        }
      } else {
        // 未登录：写入 localStorage 本地购物车，登录时合并
        addItem({ productId, name: productName, price, image, quantity, stock });
      }

      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch {
      setError("网络错误，请重试");
    }
  };

  return (
    <div>
      <div className="flex items-center gap-4">
        <div className="flex items-center rounded-lg border">
          <button
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-3 py-2 text-gray-600 hover:bg-gray-100"
          >
            −
          </button>
          <span className="min-w-[2rem] text-center text-sm">{quantity}</span>
          <button
            onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
            className="px-3 py-2 text-gray-600 hover:bg-gray-100"
          >
            +
          </button>
        </div>
        <button
          onClick={handleAdd}
          disabled={isOutOfStock || loading}
          className={`rounded-lg px-6 py-2.5 text-sm font-medium text-white transition-colors ${
            added
              ? "bg-green-600"
              : isOutOfStock
                ? "cursor-not-allowed bg-gray-400"
                : loading
                  ? "cursor-wait bg-blue-400"
                  : "bg-blue-600 hover:bg-blue-700"
          }`}
        >
          {isOutOfStock ? "已售罄" : added ? "已加入 ✓" : loading ? "..." : "加入购物车"}
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
