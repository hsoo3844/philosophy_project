/**
 * 사이트 전체 설정. 도메인·연락처가 정해지면 배포 환경 변수만 바꾼다.
 * - NEXT_PUBLIC_SITE_URL: 정식 주소(도메인 구매 전에는 Cloudflare pages.dev 주소)
 * - NEXT_PUBLIC_CONTACT_EMAIL: 연락용 전용 메일(할 일 탭, 12/20 개설 예정)
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://philosophy-project.pages.dev").replace(/\/$/, "");

export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? null;

/** 개인정보처리방침 시행일. 공개일에 맞춘다. */
export const PRIVACY_EFFECTIVE_DATE = "2027-02-15";
