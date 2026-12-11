import { layout, type LayoutUser } from "./layout.ts";

/** Google 버튼과 GIS 초기화 스크립트. 로그인·회원가입 화면에서 함께 쓴다. */
export function googleSignInHtml(clientId: string): string {
  return `      <div id="google-signin"></div>
      <script src="https://accounts.google.com/gsi/client" async defer></script>
      <script>
window.addEventListener("load", function () {
  google.accounts.id.initialize({
    client_id: ${JSON.stringify(clientId)},
    callback: function (response) {
      fetch("/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: response.credential }),
      })
        .then(function (res) {
          if (!res.ok) {
            window.location.href = "/login";
            return;
          }
          return res.json().catch(function () { return undefined; });
        })
        .then(function (data) {
          var isNewUser = data && data.data && data.data.isNewUser === true;
          window.location.href = isNewUser ? "/account" : "/";
        })
        .catch(function () {
          window.location.href = "/login";
        });
    },
  });
  google.accounts.id.renderButton(document.getElementById("google-signin"), {
    theme: "outline",
    size: "large",
    shape: "pill",
    text: "signin_with",
  });
});
</script>`;
}

/**
 * 로그인 화면. Client ID가 있으면 Google 버튼을, 없으면 설정 안내를 보인다.
 * GIS 스크립트는 이 페이지에서만 외부 로드한다 (tech-stack 예외 기록 참조).
 * 첫 로그인(회원가입 완료)이면 계정 페이지로, 재로그인이면 홈으로 이동한다.
 */
export function loginPage(clientId: string | undefined, user?: LayoutUser): string {
  const content =
    clientId === undefined
      ? `      <article>
        <h1>구글 로그인이 설정되지 않았습니다</h1>
        <p>구글 로그인을 켜려면 서버 환경변수를 설정한 뒤 다시 실행해 주세요.</p>
        <ul>
          <li><code>GOOGLE_CLIENT_ID</code>: Google Cloud Console의 OAuth 클라이언트 ID</li>
          <li><code>SESSION_SECRET</code>: 세션 쿠키 서명 키 (서버 기동 시 필수)</li>
        </ul>
        <p><code>.env.example</code>을 복사해 <code>.env</code>를 만든 뒤 값을 채우고 서버를 재실행하면 자동으로 불러옵니다. 설정하지 않으면 앱은 기존 로컬 모드로 동작합니다.</p>
      </article>`
      : `      <article>
        <h1>로그인</h1>
        <p>구글 계정으로 로그인하면 환자 접수부터 처방 기록까지 이용할 수 있습니다.</p>
        <p>처음 로그인하면 자동으로 회원가입됩니다.</p>
      </article>
${googleSignInHtml(clientId)}`;

  const body = `      <section>
${content}
      </section>`;

  return layout({
    title: "로그인 | Agent Clinic",
    body,
    user,
  });
}
