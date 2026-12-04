/** 테스트에 걸리는 시간(문항당 약 12초, 문항 수가 바뀌면 자동). 시작 화면·지인 검증 안내가 같이 쓴다. */
export const minutesFor = (total: number) => Math.max(1, Math.round((total * 12) / 60));
