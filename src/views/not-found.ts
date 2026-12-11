import { layout, type LayoutUser } from "./layout.ts";

export function notFoundPage(user?: LayoutUser): string {
  const body = `      <article>
        <h1 class="error-code">404</h1>
        <p>페이지를 찾을 수 없습니다.</p>
        <p><a href="/">홈으로 돌아가기</a></p>
      </article>`;

  return layout({ title: "404 | Agent Clinic", body, user });
}
