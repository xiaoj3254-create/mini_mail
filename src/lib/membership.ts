import type { Prisma } from "@prisma/client";

export interface MembershipTier {
  level: number;
  name: string;
  threshold: number;
  discountRate: number;
}

export const MEMBERSHIP_TIERS: MembershipTier[] = [
  { level: 0, name: "普通用户", threshold: 0, discountRate: 1.0 },
  { level: 1, name: "心悦1级", threshold: 8000, discountRate: 0.98 },
  { level: 2, name: "心悦2级", threshold: 80000, discountRate: 0.95 },
  { level: 3, name: "心悦3级", threshold: 800000, discountRate: 0.9 },
];

export function computeMembership(totalSpent: number): MembershipTier {
  // 从高到低遍历，返回第一个满足门槛的等级
  for (let i = MEMBERSHIP_TIERS.length - 1; i >= 0; i--) {
    if (totalSpent >= MEMBERSHIP_TIERS[i].threshold) {
      return MEMBERSHIP_TIERS[i];
    }
  }
  return MEMBERSHIP_TIERS[0];
}

/**
 * 支付成功：原子累加累计消费并重算会员等级（必须在事务 tx 内调用）。
 * 支付、以及后台把订单置为已支付，都走这里，保证两边账目一致。
 */
export async function creditPayment(
  tx: Prisma.TransactionClient,
  userId: number,
  amount: number
): Promise<{ totalSpent: number; tier: MembershipTier }> {
  const u = await tx.user.update({
    where: { id: userId },
    data: { totalSpent: { increment: amount } },
    select: { totalSpent: true },
  });
  const tier = computeMembership(u.totalSpent);
  await tx.user.update({
    where: { id: userId },
    data: { membershipLevel: tier.level },
  });
  return { totalSpent: u.totalSpent, tier };
}

/**
 * 取消已支付订单：回滚累计消费并重算会员等级（必须在事务 tx 内调用）。
 * 累计消费 clamp 到 0，防止历史数据异常导致负值。
 */
export async function reversePaymentCredit(
  tx: Prisma.TransactionClient,
  userId: number,
  amount: number
): Promise<{ totalSpent: number; tier: MembershipTier }> {
  const u = await tx.user.findUnique({ where: { id: userId }, select: { totalSpent: true } });
  const totalSpent = Math.max(0, (u?.totalSpent ?? 0) - amount);
  const tier = computeMembership(totalSpent);
  await tx.user.update({
    where: { id: userId },
    data: { totalSpent, membershipLevel: tier.level },
  });
  return { totalSpent, tier };
}
