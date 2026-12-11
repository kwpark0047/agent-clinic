type LayoutOptions = {
  title: string;
  body: string;
};

export function layout({ title, body }: LayoutOptions): string {
  return `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title}</title>
    <link rel="stylesheet" href="/pico.min.css">
  </head>
  <body>
    <main class="container">
      <nav>
        <a href="/">홈</a>
        <a href="/patients/new">환자 접수</a>
      </nav>
${body}
    </main>
    <footer><p>Agent Clinic — AI 에이전트를 위한 진료 기록장</p></footer>
  </body>
</html>`;
}
