// Admin request guard: cookie in/out + "who is this session?".
//
// The admin console is protected by a signed httpOnly cookie issued by
// /api/admin/auth. Every admin server function starts with resolveAdmin()
// and bails out when it comes back null, so the shopfront can never fall
// into an admin code path by accident.

import {
  ADMIN_COOKIE,
  SESSION_TTL_SECONDS,
  readCookieHeader,
  readSession,
  signSession,
} from "@/lib/admin/session.server";
import { findAdminById } from "@/lib/admin/store.server";
import type { AdminSessionUser, AdminStatus } from "@/lib/admin/types";

export const ACTIONS = ["create", "read", "update", "delete"] as const;
export type AdminAction = (typeof ACTIONS)[number];

export async function getAdminSession(
  cookieHeader: string | null | undefined,
): Promise<AdminSessionUser | null> {
  const token = await readCookieHeader(cookieHeader, ADMIN_COOKIE);
  const session = await readSession(token);
  if (!session) return null;

  const row = await findAdminById(session.sub);
  if (!row) return null;

  return {
    id: row.id,
    email: (row.email ?? "").toLowerCase(),
    displayName: row.display_name ?? "Admin",
    role: row.role === "owner" ? "owner" : "admin",
  };
}

export async function sessionStatus(hasAdmin: boolean): Promise<AdminStatus> {
  const { getRequest } = await import("@tanstack/react-start/server");
  const request = getRequest();
  const admin = await getAdminSession(request.headers.get("cookie"));
  return {
    mode: process.env["SUPABASE_SERVICE_ROLE_KEY"] ? "supabase" : "local",
    hasAdmin,
    admin,
    firstAdminOpen: !hasAdmin,
  };
}

export async function issueAdminCookie(user: AdminSessionUser) {
  const token = await signSession({
    sub: user.id,
    email: user.email,
    role: user.role,
  });
  const { setResponseHeader } = await import("@tanstack/react-start/server");
  setResponseHeader(
    "set-cookie",
    [
      `${ADMIN_COOKIE}=${encodeURIComponent(token)}`,
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
      `Max-Age=${SESSION_TTL_SECONDS}`,
    ].join("; "),
  );
}

export async function clearAdminCookie() {
  const { setResponseHeader } = await import("@tanstack/react-start/server");
  setResponseHeader(
    "set-cookie",
    `${ADMIN_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`,
  );
}

/** Throw-free guard used at the top of every admin server function. */
export async function requireAdmin(): Promise<AdminSessionUser | null> {
  const { getRequest } = await import("@tanstack/react-start/server");
  return getAdminSession(getRequest().headers.get("cookie"));
}
