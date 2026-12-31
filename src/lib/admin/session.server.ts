// Password hashing + signed admin session tokens.
// Web Crypto only (pbkdf2 + hmac) so the same code runs on node and on the
// cloudflare/edge runtime the shop deploys to.

// The deploy runtime rejects PBKDF2 iteration counts above 100000, so this is
// the highest supported value. Hashing (create-admin) and verification (login)
// both read this constant, and the stored hash records the count it used, so
// existing rows keep verifying with whatever count they were created with.
export const PBKDF2_MAX_ITERATIONS = 100_000;
const PBKDF2_ITERATIONS = PBKDF2_MAX_ITERATIONS;
const HASH_PREFIX = "pbkdf2-sha256";

export const ADMIN_COOKIE = "kz_admin";
export const SESSION_TTL_SECONDS = 60 * 60 * 12;

function subtle() {
  const c = globalThis.crypto;
  if (!c?.subtle) throw new Error("Web Crypto is unavailable in this runtime");
  return c.subtle;
}

function toHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1)
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

async function pbkdf2(password: string, salt: Uint8Array) {
  const key = await subtle().importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await subtle().deriveBits(
    {
      name: "PBKDF2",
      salt: salt as unknown as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return toHex(bits);
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt);
  return `${HASH_PREFIX}$${PBKDF2_ITERATIONS}$${toHex(salt.buffer as ArrayBuffer)}$${hash}`;
}

export async function verifyPassword(password: string, stored: string) {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== HASH_PREFIX) return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations)) return false;
  const salt = fromHex(parts[2] ?? "");
  const expected = parts[3] ?? "";
  const key = await subtle().importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  let bits: ArrayBuffer;
  try {
    bits = await subtle().deriveBits(
      { name: "PBKDF2", salt: salt as unknown as BufferSource, iterations, hash: "SHA-256" },
      key,
      256,
    );
  } catch {
    // Runtime refuses this iteration count: treat as a failed sign-in, not a 500.
    return false;
  }
  const candidate = toHex(bits);
  if (candidate.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < candidate.length; i += 1)
    diff |= candidate.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

function encodingKey() {
  const secret =
    process.env["ADMIN_SESSION_SECRET"] ??
    process.env["SUPABASE_SERVICE_ROLE_KEY"] ??
    "kinetic-shop-admin-dev-session-secret-change-me";
  return subtle().importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function b64url(input: string | Uint8Array) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i] as number);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(value: string) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export type SessionPayload = { sub: string; email: string; role: string; exp: number };

export async function signSession(payload: Omit<SessionPayload, "exp">) {
  const body: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = b64url(JSON.stringify(body));
  const signature = await subtle().sign(
    "HMAC",
    await encodingKey(),
    new TextEncoder().encode(encoded),
  );
  return `${encoded}.${b64url(new Uint8Array(signature))}`;
}

export async function readSession(
  token: string | undefined | null,
): Promise<SessionPayload | null> {
  if (!token) return null;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  try {
    const expected = new Uint8Array(
      await subtle().sign("HMAC", await encodingKey(), new TextEncoder().encode(encoded)),
    );
    const givenBinary = atob(signature.replace(/-/g, "+").replace(/_/g, "/"));
    const given = new Uint8Array(givenBinary.length);
    for (let i = 0; i < givenBinary.length; i += 1) given[i] = givenBinary.charCodeAt(i);
    if (given.length !== expected.length) return null;
    let diff = 0;
    for (let i = 0; i < expected.length; i += 1) diff |= (expected[i] ?? 0) ^ (given[i] ?? 0);
    if (diff !== 0) return null;
    const payload = JSON.parse(fromB64url(encoded)) as SessionPayload;
    if (!payload?.sub || !payload.exp || payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function readCookieHeader(header: string | undefined | null, name: string) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}
