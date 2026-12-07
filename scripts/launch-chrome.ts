import { chromium, type Browser } from "playwright-core";

/**
 * 이 컴퓨터에 설치된 Chrome으로 이미지를 그릴 때 쓴다(og·card-images·carousel·logo).
 * macOS의 Chrome은 실행할 때마다 앱 복제본(com.google.Chrome.code_sign_clone)을 만들고 정상 종료 때만 지운다.
 * 중간에 죽으면 남으므로 복제 자체를 끈다. 이 인자는 Playwright의 기본 --disable-features 목록을 덮어쓰지만
 * 여기서는 setContent로 만든 화면만 찍어 영향이 없다(E2E에는 쓰지 않는다).
 */
export const launchChrome = () => chromium.launch({ channel: "chrome", args: ["--disable-features=MacAppCodeSignClone"] });

/** Chrome을 띄워 fn을 실행하고, 도중에 오류가 나도 브라우저를 정상 종료한다. */
export async function withChrome<T>(fn: (browser: Browser) => Promise<T>): Promise<T> {
  const browser = await launchChrome();
  try {
    return await fn(browser);
  } finally {
    await browser.close();
  }
}
