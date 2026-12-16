import { describe, expect, it } from "vitest";
import { buildShareSvg, SHARE_BODY_LIMIT, wrap, type ShareImageData } from "./image";

const base: ShareImageData = {
  me: "민지님",
  personName: "세네카",
  grade: "아주 가까움 · 82점",
  persona: "평정형",
  you: "민지님",
  verdict: "평정형은 흔들리는 일 앞에서 바꿀 수 있는 것부터 가른다.",
  heard: "너는 어떻게 그렇게 덤덤해?",
  cheer: "위기에서 가장 침착한 사람",
  features: [{ text: "일이 꼬이면 화내기 전에 할 수 있는 일부터 적는다." }, { lead: "흔들리는 지점", text: "계획대로 해내려 하면서도 지금을 즐기고 싶어 한다" }],
  mainSchool: "stoic",
  personSchool: "stoic",
  siteHost: "example.dev",
  avatarSvg: '<svg viewBox="0 0 120 120"></svg>',
  defsSvg: "",
};

describe("공유 이미지(결론 카드 구성)", () => {
  it("이름·등급·'○○님은 평정형이다'·정의·응원·특징 줄·자주 듣는 말·주소가 들어가고, 결 색은 테두리·별명에", () => {
    const svg = buildShareSvg(base);
    for (const t of ["세네카", "아주 가까움 · 82점", ">민지님은<", "평정형</tspan>이다", "흔들리는 일 앞에서", "위기에서 가장 침착한 사람", "화내기 전에", "자주 듣는 말 “너는 어떻게 그렇게 덤덤해?”", "example.dev"]) expect(svg).toContain(t);
    expect(svg).toContain('<tspan font-weight="700">흔들리는 지점:</tspan>');
    expect(svg).not.toContain("통제와 받아들임");
    expect(svg).toContain('fill="#5b6767"'); // 별명 = 결 진한 색
    expect(svg).toContain('stroke="#b8c0c0"'); // 카드 테두리 = 결 중간 색
  });

  it("조사: '나와' · '민지님과'", () => {
    expect(buildShareSvg({ ...base, me: "나" })).toContain(">나와 가장 닮은 철학자<");
    expect(buildShareSvg(base)).toContain(">민지님과 가장 닮은 철학자<");
  });

  it("글자를 이스케이프하고, 긴 닉네임이면 '가장 닮은 철학자'만", () => {
    const svg = buildShareSvg({ ...base, me: "<열두글자닉네임까지되나요>님" });
    expect(svg).not.toContain("<열두");
    expect(svg).toContain(">가장 닮은 철학자<");
  });

  it("특징 줄이 넘치면 바닥 글 위에서 멈춘다", () => {
    const long = "아주 긴 특징 문장이 두 줄을 꽉 채우도록 계속 이어지고 또 이어지고 또 이어진다";
    const svg = buildShareSvg({ ...base, persona: "생각을 지켜보는 관찰자 그리고 더", features: Array.from({ length: 8 }, () => ({ text: long })) });
    const ys = [...svg.matchAll(/<text x="120" y="(\d+)"/g)].map((m) => Number(m[1]));
    expect(Math.max(...ys)).toBeLessThanOrEqual(SHARE_BODY_LIMIT);
  });

  it("wrap: 넘치면 마지막 줄을 …로", () => {
    expect(wrap("가나다라마바사", 3, 2)).toEqual(["가나다", "라마…"]);
    expect(wrap("가나다", 5, 2)).toEqual(["가나다"]);
  });
});
