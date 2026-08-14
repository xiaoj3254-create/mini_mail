import { useCartStore } from "@/store/cart-store";

/**
 * 登录/注册成功后调用：把 localStorage 里的未登录购物车合并到服务端。
 * 采用差量合并保证幂等：先读服务器已有数量，只 POST「本地比服务器多出的部分」。
 * 服务器数量已 ≥ 本地时直接移除本地项（服务器已覆盖），避免响应丢失后重复累加数量。
 * 失败的（库存不足/下架/网络错误）保留，不阻塞登录。
 */
export async function mergeGuestCartToServer(): Promise<void> {
  const { items, removeItem } = useCartStore.getState();
  if (items.length === 0) return;

  // 读取服务器已有购物车（登录态 cookie 已生效）
  let server: { productId: number; quantity: number }[] = [];
  try {
    const res = await fetch("/api/cart", { cache: "no-store" });
    if (res.ok) {
      server = await res.json().catch(() => []);
    }
  } catch {
    // 网络错误：无法读取服务器状态，保守起见全部保留，待下次登录再合并
    return;
  }

  await Promise.all(
    items.map(async (item) => {
      try {
        const existing = server.find((s) => s.productId === item.productId);
        const delta = existing ? item.quantity - existing.quantity : item.quantity;

        // 服务器数量已覆盖本地：无需再合并，直接移除本地项
        if (delta <= 0) {
          removeItem(item.productId);
          return;
        }

        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: item.productId, quantity: delta }),
        });
        if (res.ok) {
          removeItem(item.productId);
        }
      } catch {
        // 网络错误：保留该项，待下次登录再合并
      }
    })
  );
}
