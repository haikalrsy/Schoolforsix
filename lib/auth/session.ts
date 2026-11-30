import crypto from "crypto";
import { cookies } from "next/headers";
import { SessionUser, UserRoleName, DEFAULT_ROLE_PERMISSIONS } from "@/types/rbac";

const SESSION_COOKIE_NAME = "schoolmind_session";
const SECRET = process.env.AUTH_SECRET || "default_fallback_secret_key_32_characters_minimum";

export function signToken(payload: SessionUser): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", SECRET)
    .update(data)
    .digest("base64url");
  return `${data}.${signature}`;
}

export function verifyToken(token: string): SessionUser | null {
  try {
    const [data, signature] = token.split(".");
    if (!data || !signature) return null;

    const expectedSignature = crypto
      .createHmac("sha256", SECRET)
      .update(data)
      .digest("base64url");

    if (
      !crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expectedSignature)
      )
    ) {
      return null;
    }

    const jsonStr = Buffer.from(data, "base64url").toString("utf8");
    return JSON.parse(jsonStr) as SessionUser;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function setSessionCookie(user: SessionUser) {
  const token = signToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export function createMockSessionUser(role: UserRoleName = "SCHOOL_PRINCIPAL"): SessionUser {
  return {
    id: "1",
    uuid: "11111111-1111-1111-1111-111111111111",
    schoolId: "1",
    email: "principal@nusantara.sch.id",
    fullName: "Dr. H. Bambang Soedirman, M.Pd.",
    avatarUrl: null,
    role,
    permissions: DEFAULT_ROLE_PERMISSIONS[role] || [],
  };
}
