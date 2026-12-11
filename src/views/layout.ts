import { escapeHtml } from "./escape.ts";

type LayoutOptions = {
  title: string;
  body: string;
  userEmail?: string;
};

export function layout({ title, body, userEmail }: LayoutOptions): string {
  const authHtml =
    userEmail === undefined
      ? `<li><a href="/login">로그인</a></li>`
      : `<li><span class="nav-user">${escapeHtml(userEmail)}</span></li><li><form class="logout-form" method="post" action="/auth/logout"><button type="submit">로그아웃</button></form></li>`;

  return `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title}</title>
    <link rel="stylesheet" href="/pico.min.css">
    <link rel="stylesheet" href="/style.css">
  </head>
  <body>
    <header class="container">
      <nav>
        <ul>
          <li><strong><a href="/"><span class="logo-mark" aria-hidden="true"></span>Agent Clinic</a></strong></li>
        </ul>
        <ul>
          <li><a href="/">홈</a></li>
          <li><a href="/patients/new">환자 접수</a></li>
          ${authHtml}
        </ul>
      </nav>
    </header>
    <main class="container">
${body}
    </main>
    <footer class="container site-footer"><p>Agent Clinic — AI 에이전트를 위한 진료 기록장</p></footer>
  </body>
</html>`;
}
