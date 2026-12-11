import { layout, type LayoutUser } from "./layout.ts";

export function serverErrorPage(user?: LayoutUser): string {
  const body = `      <article>
        <h1 class="error-code">500</h1>
        <p>서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.</p>
        <p><a href="/">홈으로 돌아가기</a></p>
      </article>`;

  return layout({ title: "500 | Agent Clinic", body, user });
}
