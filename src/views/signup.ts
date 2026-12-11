import { layout, type LayoutUser } from "./layout.ts";
import { googleSignInHtml } from "./login.ts";

/**
 * 회원가입 화면. 별도 비밀번호를 만들지 않고 구글 계정으로 가입한다.
 * 첫 구글 로그인 시 자동으로 회원가입되고 계정 페이지로 이동한다.
 * Client ID가 없으면 설정 안내를 보인다 (503 응답은 라우트에서 정한다).
 */
export function signupPage(clientId: string | undefined, user?: LayoutUser): string {
  const content =
    clientId === undefined
      ? `      <article>
        <h1>구글 회원가입이 설정되지 않았습니다</h1>
        <p>구글 회원가입을 켜려면 서버 환경변수를 설정한 뒤 다시 실행해 주세요.</p>
        <ul>
          <li><code>GOOGLE_CLIENT_ID</code>: Google Cloud Console의 OAuth 클라이언트 ID</li>
          <li><code>SESSION_SECRET</code>: 세션 쿠키 서명 키 (서버 기동 시 필수)</li>
        </ul>
        <p><code>.env.example</code>을 복사해 <code>.env</code>를 만든 뒤 값을 채우고 서버를 재실행하면 자동으로 불러옵니다. 설정하지 않으면 앱은 기존 로컬 모드로 동작합니다.</p>
      </article>`
      : `      <article>
        <h1>회원가입</h1>
        <p>구글 계정으로 회원가입합니다. 비밀번호를 새로 만들지 않으며, 구글 계정으로 바로 로그인됩니다.</p>
        <p>처음 로그인하면 자동으로 회원가입됩니다.</p>
        <p>이미 계정이 있으면 <a href="/login">로그인</a>하세요.</p>
      </article>
${googleSignInHtml(clientId)}`;

  const body = `      <section>
${content}
      </section>`;

  return layout({
    title: "회원가입 | Agent Clinic",
    body,
    user,
  });
}
