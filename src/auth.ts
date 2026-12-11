import { createHmac, timingSafeEqual } from "node:crypto";

export type SessionUser = {
  sub: string;
  email: string;
  name: string;
  picture?: string;
  userId?: number;
};

export type AuthConfig = {
  googleClientId?: string;
  sessionSecret?: string;
  fetchFn?: typeof fetch;
};

export const SESSION_COOKIE_NAME = "session";

const SESSION_TTL_SECONDS = 24 * 60 * 60;
const GOOGLE_TOKENINFO_ENDPOINT = "https://oauth2.googleapis.com/tokeninfo";
const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

export function authEnabled(auth: AuthConfig): boolean {
  return Boolean(auth.googleClientId && auth.sessionSecret);
}

type TokenInfo = {
  iss?: unknown;
  aud?: unknown;
  exp?: unknown;
  sub?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
  picture?: unknown;
};

function parseExpirySeconds(exp: unknown): number | undefined {
  if (typeof exp === "number") {
    return Number.isFinite(exp) ? exp : undefined;
  }
  if (typeof exp === "string") {
    const parsed = Number(exp);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

/**
 * Google ID 토큰을 tokeninfo 엔드포인트로 검증한다.
 * 발급자·aud·만료·sub·email·email_verified를 모두 확인하고, 어긋나면 undefined를 반환한다.
 */
export async function verifyGoogleIdToken(
  idToken: string,
  auth: AuthConfig,
): Promise<SessionUser | undefined> {
  if (!auth.googleClientId) {
    return undefined;
  }
  const fetchFn = auth.fetchFn ?? fetch;

  let response: Response;
  try {
    response = await fetchFn(
      `${GOOGLE_TOKENINFO_ENDPOINT}?id_token=${encodeURIComponent(idToken)}`,
    );
  } catch {
    return undefined;
  }
  if (!response.ok) {
    return undefined;
  }

  const info = (await response.json().catch(() => undefined)) as
    | TokenInfo
    | undefined;
  if (info === undefined) {
    return undefined;
  }
  if (typeof info.iss !== "string" || !GOOGLE_ISSUERS.includes(info.iss)) {
    return undefined;
  }
  if (info.aud !== auth.googleClientId) {
    return undefined;
  }
  const expiresAt = parseExpirySeconds(info.exp);
  if (expiresAt === undefined || expiresAt <= Math.floor(Date.now() / 1000)) {
    return undefined;
  }
  if (typeof info.sub !== "string" || info.sub === "") {
    return undefined;
  }
  if (typeof info.email !== "string" || info.email === "") {
    return undefined;
  }
  if (info.email_verified !== true && info.email_verified !== "true") {
    return undefined;
  }

  return {
    sub: info.sub,
    email: info.email,
    name: typeof info.name === "string" && info.name !== "" ? info.name : info.email,
    ...(typeof info.picture === "string" && info.picture !== ""
      ? { picture: info.picture }
      : {}),
  };
}

type SessionPayload = SessionUser & { exp: number };

function sign(payloadBase64: string, secret: string): string {
  return createHmac("sha256", secret).update(payloadBase64).digest("base64url");
}

/** 사용자 정보에 만료(24시간)를 붙여 HMAC으로 서명한 세션 토큰을 만든다. */
export function createSessionToken(
  user: SessionUser,
  secret: string,
  nowSec: number = Math.floor(Date.now() / 1000),
  userId?: number,
): string {
  const payload: SessionPayload = {
    ...user,
    ...(userId === undefined ? {} : { userId }),
    exp: nowSec + SESSION_TTL_SECONDS,
  };
  const payloadBase64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  return `${payloadBase64}.${sign(payloadBase64, secret)}`;
}

function readCookie(cookieHeader: string, name: string): string | undefined {
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    const separator = trimmed.indexOf("=");
    if (separator > 0 && trimmed.slice(0, separator) === name) {
      return trimmed.slice(separator + 1);
    }
  }
  return undefined;
}

/** Cookie 헤더에서 세션 토큰을 검증해 사용자를 반환한다. 실패하면 undefined다. */
export function readSessionUser(
  cookieHeader: string | undefined,
  secret: string,
  nowSec: number = Math.floor(Date.now() / 1000),
): SessionUser | undefined {
  if (!cookieHeader) {
    return undefined;
  }
  const token = readCookie(cookieHeader, SESSION_COOKIE_NAME);
  if (!token) {
    return undefined;
  }
  const separator = token.indexOf(".");
  if (separator <= 0) {
    return undefined;
  }
  const payloadBase64 = token.slice(0, separator);
  const signature = Buffer.from(token.slice(separator + 1));
  const expected = Buffer.from(sign(payloadBase64, secret));
  if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) {
    return undefined;
  }

  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(payloadBase64, "base64url").toString("utf8"));
  } catch {
    return undefined;
  }
  if (typeof payload !== "object" || payload === null) {
    return undefined;
  }
  const parsed = payload as Partial<SessionPayload>;
  if (
    typeof parsed.sub !== "string" ||
    parsed.sub === "" ||
    typeof parsed.email !== "string" ||
    parsed.email === "" ||
    typeof parsed.exp !== "number" ||
    parsed.exp <= nowSec
  ) {
    return undefined;
  }
  return {
    sub: parsed.sub,
    email: parsed.email,
    name: typeof parsed.name === "string" && parsed.name !== "" ? parsed.name : parsed.email,
    ...(typeof parsed.picture === "string" && parsed.picture !== ""
      ? { picture: parsed.picture }
      : {}),
    ...(typeof parsed.userId === "number" &&
    Number.isSafeInteger(parsed.userId) &&
    parsed.userId > 0
      ? { userId: parsed.userId }
      : {}),
  };
}

/** 인증 설정에서 세션 사용자를 읽는 헬퍼. Secret이 없으면 undefined다. */
export function currentSessionUser(
  cookieHeader: string | undefined,
  auth: AuthConfig,
  nowSec?: number,
): SessionUser | undefined {
  if (!auth.sessionSecret) {
    return undefined;
  }
  return readSessionUser(cookieHeader, auth.sessionSecret, nowSec);
}

export function sessionCookieHeader(token: string): string {
  return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}`;
}

export function clearSessionCookieHeader(): string {
  return `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`;
}
