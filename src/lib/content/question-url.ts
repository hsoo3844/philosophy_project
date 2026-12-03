/** 질문 JSON 주소(src/app/data/q/[file]/route.ts가 빌드 때 만든다). 브라우저 코드도 쓰므로 콘텐츠 읽기 모듈과 분리. */
export const questionPayloadUrl = (id: string) => `/data/q/${id}.json`;
