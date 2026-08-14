import { jwtVerify } from "jose";

export interface JWTPayload {
  userId: number;
  email: string;
  role: string;
}

// 缓存在模块顶层，避免每次 verifyToken/signToken 调用都重复 TextEncoder.encode
let _cachedSecret: Uint8Array | null = null;

function encodeSecret(secret: string): Uint8Array {
  if (!_cachedSecret) {
    _cachedSecret = new TextEncoder().encode(secret);
  }
  return _cachedSecret;
}

export function getJWTSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === "change-me-to-a-random-secret-string") {
    throw new Error(
      "JWT_SECRET 未设置或仍为默认占位符，请在 .env 中设置一个随机密钥"
    );
  }
  return encodeSecret(secret);
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const secret = getJWTSecret();
    const { payload } = await jwtVerify(token, secret);
    // 运行时校验 payload 结构：缺失字段 → 视为无效 token
    if (
      typeof payload.userId !== "number" ||
      typeof payload.email !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return payload as unknown as JWTPayload;
  } catch {
    return null;
  }
}