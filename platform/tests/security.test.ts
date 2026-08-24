import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword, sha256, randomToken, hashIp, timingSafeEqualStr } from '@/lib/crypto';
import { passwordIssues, passwordStrength } from '@/lib/password-policy';
import { registerSchema, loginSchema, contactSchema, contentSchema } from '@/lib/validation';

describe('password hashing', () => {
  it('never stores the plaintext', async () => {
    const h = await hashPassword('Str0ng!Passw0rd');
    expect(h).not.toContain('Str0ng!Passw0rd');
    expect(h.startsWith('scrypt$')).toBe(true);
  });
  it('verifies correct and rejects wrong passwords', async () => {
    const h = await hashPassword('Str0ng!Passw0rd');
    expect(await verifyPassword('Str0ng!Passw0rd', h)).toBe(true);
    expect(await verifyPassword('wrong', h)).toBe(false);
  });
  it('produces a unique salt per hash', async () => {
    expect(await hashPassword('same')).not.toBe(await hashPassword('same'));
  });
  it('fails closed on malformed hashes', async () => {
    expect(await verifyPassword('x', 'garbage')).toBe(false);
  });
});

describe('token & privacy helpers', () => {
  it('generates unpredictable tokens', () => {
    const set = new Set(Array.from({ length: 200 }, () => randomToken(16)));
    expect(set.size).toBe(200);
  });
  it('hashes are stable and one-way', () => {
    expect(sha256('a')).toBe(sha256('a'));
    expect(sha256('a')).not.toContain('a'.repeat(10));
  });
  it('never returns a raw IP', () => {
    const h = hashIp('192.168.1.44');
    expect(h).not.toContain('192.168');
    expect(h).toHaveLength(32);
  });
  it('timing-safe compare works for equal and unequal lengths', () => {
    expect(timingSafeEqualStr('abc', 'abc')).toBe(true);
    expect(timingSafeEqualStr('abc', 'abcd')).toBe(false);
  });
});

describe('password policy', () => {
  it('rejects weak passwords with reasons', () => {
    expect(passwordIssues('short').length).toBeGreaterThan(2);
  });
  it('accepts a strong password', () => {
    expect(passwordIssues('Str0ng!Passw0rd')).toHaveLength(0);
    expect(passwordStrength('Str0ng!Passw0rd')).toBeGreaterThan(70);
  });
});

describe('input validation schemas', () => {
  it('rejects invalid registration payloads', () => {
    expect(registerSchema.safeParse({ name: 'A', username: 'x', email: 'bad', password: 'weak', acceptTerms: false }).success).toBe(false);
  });
  it('accepts a valid registration payload', () => {
    expect(registerSchema.safeParse({
      name: 'Ali Karimi', username: 'ali_k', email: 'Ali@Example.COM', password: 'Str0ng!Passw0rd', acceptTerms: true,
    }).success).toBe(true);
  });
  it('normalizes emails to lowercase', () => {
    const r = loginSchema.parse({ email: '  ADMIN@Kavosh.DEV ', password: 'x' });
    expect(r.email).toBe('admin@kavosh.dev');
  });
  it('blocks the contact honeypot field', () => {
    expect(contactSchema.safeParse({
      name: 'Bot', email: 'b@b.com', subject: 'Spam', message: 'x'.repeat(30), website: 'http://spam',
    }).success).toBe(false);
  });
  it('enforces url-safe slugs on content', () => {
    const base = { type: 'ARTICLE', title: 'Test', excerpt: 'a'.repeat(20) };
    expect(contentSchema.safeParse({ ...base, slug: 'valid-slug' }).success).toBe(true);
    expect(contentSchema.safeParse({ ...base, slug: 'Invalid Slug!' }).success).toBe(false);
  });
});
