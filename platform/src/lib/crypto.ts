import crypto from 'crypto';

/** scrypt password hashing (no native deps, constant-time verify). */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const key = await new Promise<Buffer>((res, rej) =>
    crypto.scrypt(password.normalize('NFKC'), salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) =>
      e ? rej(e) : res(k as Buffer),
    ),
  );
  return `scrypt$16384$8$1$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  try {
    const [alg, N, r, p, saltB64, keyB64] = stored.split('$');
    if (alg !== 'scrypt') return false;
    const salt = Buffer.from(saltB64, 'base64');
    const expected = Buffer.from(keyB64, 'base64');
    const key = await new Promise<Buffer>((res, rej) =>
      crypto.scrypt(
        password.normalize('NFKC'), salt, expected.length,
        { N: Number(N), r: Number(r), p: Number(p) },
        (e, k) => (e ? rej(e) : res(k as Buffer)),
      ),
    );
    return crypto.timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}

export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');
export const sha256 = (v: string) => crypto.createHash('sha256').update(v).digest('hex');
/** Privacy-friendly: IPs are never stored raw. */
export const hashIp = (ip: string | null | undefined) =>
  ip ? crypto.createHash('sha256').update(ip + process.env.AUTH_SECRET).digest('hex').slice(0, 32) : null;
export const timingSafeEqualStr = (a: string, b: string) => {
  const ab = Buffer.from(a), bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
};
