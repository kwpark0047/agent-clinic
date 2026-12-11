import { escapeHtml } from "./escape.ts";
import { layout, type LayoutUser } from "./layout.ts";

export type LoginPageOptions = {
  error?: string;
  email?: string;
  user?: LayoutUser;
};

export function loginPage(options: LoginPageOptions = {}): string {
  const body = `      <section>
        <h1>로그인</h1>
        ${options.error !== undefined ? `<p role="alert">${escapeHtml(options.error)}</p>` : ""}
        <form method="post" action="/auth/login">
          <label for="login-email">이메일</label>
          <input id="login-email" name="email" type="email" required autocomplete="email" value="${escapeHtml(options.email ?? "")}">
          <label for="login-password">비밀번호</label>
          <input id="login-password" name="password" type="password" required autocomplete="current-password">
          <button type="submit">로그인</button>
        </form>
        <p>계정이 없으면 <a href="/signup">회원가입</a>을 해 주세요.</p>
      </section>`;

  return layout({ title: "로그인 | Agent Clinic", body, user: options.user });
}
