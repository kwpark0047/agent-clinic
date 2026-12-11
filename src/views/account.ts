import type { DbUser } from "../db.ts";
import { escapeHtml } from "./escape.ts";
import { layout, type LayoutUser } from "./layout.ts";

function dateLabel(iso: string): string {
  return iso.slice(0, 10);
}

/** 내 계정 정보 (이메일 + 가입일·마지막 로그인)와 회원탈퇴 폼. */
export function accountPage(account: DbUser, user?: LayoutUser, error?: string): string {
  const nameLabel = account.name ?? "이름 없음";
  const body = `      <section>
        <h1>계정 정보</h1>
        <p>이메일 계정 정보입니다.</p>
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
        <details class="account-withdrawal"${error !== undefined ? " open" : ""}>
          <summary>회원 탈퇴</summary>
          <p>탈퇴하면 이 계정 정보가 삭제되고 현재 세션은 즉시 무효가 됩니다. 환자 진료 기록은 계정과 분리되어 그대로 남습니다.</p>
          ${error !== undefined ? `<p role="alert">${escapeHtml(error)}</p>` : ""}
          <form method="post" action="/account/delete">
            <label for="delete-password">비밀번호 확인</label>
            <input id="delete-password" name="password" type="password" required autocomplete="current-password">
            <button type="submit">회원 탈퇴</button>
          </form>
        </details>
      </section>`;

  return layout({ title: "계정 | Agent Clinic", body, user });
}
