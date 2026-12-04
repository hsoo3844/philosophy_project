// 배포 직후에는 Cloudflare의 일부 지점이 아직 별칭 주소를 몰라 'Deployment Not Found'(404)를 돌려준다
// (2026-12-04 develop 첫 배포: 빌드 ID·스모크는 통과했는데 바로 다음 POST만 이 응답). 이 응답은 요청이 프로젝트에
// 닿지 않은 것이라 아무것도 쓰이지 않았으므로 다시 보내도 된다. 그 밖의 응답은 그대로 돌려줘 확인이 판정한다.
export async function postWhenDeployed(
  send: () => Promise<Response>,
  { tries = 12, waitMs = 10_000 } = {},
): Promise<{ status: number; text: string }> {
  for (let i = 1; ; i++) {
    const res = await send();
    const text = await res.text();
    const notYet = res.status === 404 && text.includes("<title>Deployment Not Found</title>");
    if (!notYet || i >= tries) return { status: res.status, text };
    console.log(`(${i}/${tries}) 아직 배포가 퍼지지 않음(Deployment Not Found), 다시 시도`);
    await new Promise((r) => setTimeout(r, waitMs));
  }
}
