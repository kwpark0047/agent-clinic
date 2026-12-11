import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

export type SessionUser = {
  userId: number;
  email: string;
};

export type AuthConfig = {
  sessionSecret?: string;
};

export const SESSION_COOKIE_NAME = "session";

const SESSION_TTL_SECONDS = 86400;
const PASSWORD_KEY_LENGTH = 64;

/** 세션 서명 키가 있을 때만 로그인 보호가 활성화된다. */
export function authEnabled(auth: AuthConfig): boolean {
  return Boolean(auth.sessionSecret);
}

/** 비밀번호 해시와 솔트를 만든다. 평문 비밀번호는 저장하지 않는다. */
export function createPasswordCredentials(password: string): {
  salt: string;
  hash: string;
} {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, PASSWORD_KEY_LENGTH).toString("hex");
  return { salt, hash };
}

/** 저장된 해시와 후보 비밀번호를 상수 시간 비교로 검증한다. */
export function verifyPassword(
  password: string,
  salt: string | null,
  hash: string | null,
): boolean {
  if (salt === null || salt === "" || hash === null || hash === "") {
    return false;
  }

  const candidate = scryptSync(password, salt, PASSWORD_KEY_LENGTH);
  const stored = Buffer.from(hash, "hex");
  if (stored.length !== candidate.length) {
    return false;
  }
  return timingSafeEqual(stored, candidate);
}

type SessionPayload = {
  userId: number;
  email: string;
  exp: number;
};

function sign(payloadBase64: string, secret: string): string {
  return createHmac("sha256", secret).update(payloadBase64).digest("base64url");
}

/** 사용자 id와 이메일을 담은 서명 토큰을 만든다 (24시간 유효). */
export function createSessionToken(
  userId: number,
  email: string,
  secret: string,
  nowSec: number = Math.floor(Date.now() / 1000),
): string {
  const payload: SessionPayload = {
    userId,
    email,
    exp: nowSec + SESSION_TTL_SECONDS,
  };
  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString(
    "base64url",
  );
  return `${payloadBase64}.${sign(payloadBase64, secret)}`;
}

function parseCookies(
  cookieHeader: string | undefined,
): Map<string, string> {
  const cookies = new Map<string, string>();
  if (!cookieHeader) {
    return cookies;
  }

  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    const separator = trimmed.indexOf("=");
    if (separator <= 0) {
      continue;
    }
    cookies.set(trimmed.slice(0, separator), trimmed.slice(separator + 1));
  }
  return cookies;
}

/** 서명과 만료를 검증해 세션 사용자를 읽는다. 실패하면 undefined다. */
export function readSessionUser(
  cookieHeader: string | undefined,
  secret: string,
  nowSec: number = Math.floor(Date.now() / 1000),
): SessionUser | undefined {
  const token = parseCookies(cookieHeader).get(SESSION_COOKIE_NAME);
  if (!token) {
    return undefined;
  }

  const [payloadBase64, signature, ...rest] = token.split(".");
  if (!payloadBase64 || !signature || rest.length > 0) {
    return undefined;
  }

  const expected = sign(payloadBase64, secret);
  const givenBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (givenBuffer.length !== expectedBuffer.length) {
    return undefined;
  }
  if (!timingSafeEqual(givenBuffer, expectedBuffer)) {
    return undefined;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(payloadBase64, "base64url").toString("utf8"));
  } catch {
    return undefined;
  }

  if (typeof parsed !== "object" || parsed === null) {
    return undefined;
  }

  const payload = parsed as Record<string, unknown>;
  if (
    typeof payload.userId !== "number" ||
    !Number.isSafeInteger(payload.userId) ||
    payload.userId <= 0 ||
    typeof payload.email !== "string" ||
    payload.email === "" ||
    typeof payload.exp !== "number" ||
    payload.exp <= nowSec
  ) {
    return undefined;
  }

  return { userId: payload.userId, email: payload.email };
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
