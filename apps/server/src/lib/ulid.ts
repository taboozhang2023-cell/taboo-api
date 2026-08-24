import crypto from 'node:crypto';

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function encodeBase32(value: bigint, length: number): string {
  let s = '';
  let v = value;
  for (let i = 0; i < length; i++) {
    s = CROCKFORD[Number(v & 31n)] + s;
    v >>= 5n;
  }
  return s;
}

/** 生成 26 位 ULID（对齐 Strapi 5 documentId 格式）：48 位时间戳 + 80 位随机 */
export function ulid(): string {
  const time = BigInt(Date.now());
  const ts = encodeBase32(time, 10);
  const rand = crypto.randomBytes(10);
  let randBig = 0n;
  for (const b of rand) randBig = (randBig << 8n) | BigInt(b);
  const rs = encodeBase32(randBig, 16);
  return ts + rs;
}
