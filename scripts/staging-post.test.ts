import { describe, expect, it } from "vitest";
import { postWhenDeployed } from "./staging-post";

const notFound = () => new Response("<html><title>Deployment Not Found</title></html>", { status: 404 });
const run = (responses: Response[], tries = 3) => {
  let calls = 0;
  const result = postWhenDeployed(async () => responses[calls++], { tries, waitMs: 0 });
  return result.then((r) => ({ ...r, calls }));
};

describe("staging 쓰기 확인의 재시도", () => {
  it("배포가 아직 퍼지지 않은 404만 다시 보낸다", async () => {
    expect(await run([notFound(), new Response("ok", { status: 201 })])).toMatchObject({ status: 201, calls: 2 });
  });

  it("다른 404·오류 응답은 다시 보내지 않는다", async () => {
    expect(await run([new Response("없음", { status: 404 })])).toMatchObject({ status: 404, calls: 1 });
    expect(await run([new Response("boom", { status: 500 })])).toMatchObject({ status: 500, calls: 1 });
  });

  it("끝까지 퍼지지 않으면 404로 끝난다", async () => {
    expect(await run([notFound(), notFound(), notFound()])).toMatchObject({ status: 404, calls: 3 });
  });
});
