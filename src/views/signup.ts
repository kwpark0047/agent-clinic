import { escapeHtml } from "./escape.ts";
import { layout, type LayoutUser } from "./layout.ts";

export type SignupPageOptions = {
  error?: string;
  email?: string;
  user?: LayoutUser;
};

export function signupPage(options: SignupPageOptions = {}): string {
  const body = `      <section>
        <h1>회원가입</h1>
        <p>이메일과 비밀번호로 가입합니다. 비밀번호는 8자 이상이어야 하며, 가입 즉시 로그인됩니다.</p>
        ${options.error !== undefined ? `<p role="alert">${escapeHtml(options.error)}</p>` : ""}
        <form method="post" action="/auth/signup">
          <label for="signup-email">이메일</label>
          <input id="signup-email" name="email" type="email" required autocomplete="email" value="${escapeHtml(options.email ?? "")}">
          <label for="signup-password">비밀번호</label>
          <input id="signup-password" name="password" type="password" required minlength="8" autocomplete="new-password">
          <button type="submit">회원가입</button>
        </form>
        <p>이미 계정이 있으면 <a href="/login">로그인</a>을 해 주세요.</p>
      </section>`;

  return layout({ title: "회원가입 | Agent Clinic", body, user: options.user });
}
