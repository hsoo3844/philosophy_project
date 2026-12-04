/**
 * 갈림길 로고 마크: 물음표 말풍선과 철학자 말풍선이 책에서 겹친다(docs/design.md 5장).
 * 파일(public/logo.svg, npm run logo)로 받아 HTML에 그림 좌표가 쪽마다 실리지 않게 한다. 장식이라 이름 글자와 함께 쓴다.
 */
export function LogoMark({ className = "" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- 정적 SVG라 이미지 최적화가 필요 없다
  return <img src="/logo.svg" alt="" width={49} height={32} className={className} />;
}
