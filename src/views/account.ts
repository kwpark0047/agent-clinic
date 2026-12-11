import type { DbUser } from "../db.ts";
import { escapeHtml } from "./escape.ts";
import { layout, type LayoutUser } from "./layout.ts";

function dateLabel(iso: string): string {
  return iso.slice(0, 10);
}

/** 내 계정 정보 (구글 프로필 + 가입일·마지막 로그인)와 회원탈퇴 폼. */
export function accountPage(account: DbUser, user?: LayoutUser): string {
  const nameLabel = account.name ?? "이름 없음";
  const body = `      <section>
        <h1>계정 정보</h1>
        <p>구글 계정으로 자동 등록된 내 정보입니다.</p>
        <dl>
          <dt>이름</dt>
          <dd>${escapeHtml(nameLabel)}</dd>
          <dt>이메일</dt>
          <dd>${escapeHtml(account.email)}</dd>
          <dt>가입일</dt>
          <dd><time datetime="${escapeHtml(account.createdAt)}">${dateLabel(account.createdAt)}</time></dd>
          <dt>마지막 로그인</dt>
          <dd><time datetime="${escapeHtml(account.lastLoginAt)}">${dateLabel(account.lastLoginAt)}</time></dd>
        </dl>
        <article>
          <h2>회원 탈퇴</h2>
          <p>탈퇴하면 이 계정 정보가 삭제되고 현재 세션은 즉시 무효가 됩니다. 환자 진료 기록은 계정과 분리되어 그대로 남습니다.</p>
          <form method="post" action="/account/delete">
            <button type="submit">회원 탈퇴</button>
          </form>
        </article>
      </section>`;

  return layout({ title: "계정 | Agent Clinic", body, user });
}
