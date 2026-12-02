import type { AvatarSpec } from "@/lib/content/schema";

/**
 * 철학자 연필 소묘 캐릭터(사용자 요청 2026-12-02: 처음엔 카툰 → '너무 카툰 같다, 연필 소묘로').
 * 색 대신 흑연 회색과 빗금(PencilDefs의 무늬)을 쓰고, 모든 선을 살짝 흔들리게 해 손그림처럼 보이게 한다.
 * 부품(얼굴·눈·머리·수염·모자·옷)을 SVG로 조립한다. 61명이 같은 그림체를 갖고, 파일이 작고, 테마와 상관없이 선명하다.
 * 나중에 손그림 일러스트로 바꿀 때는 이 컴포넌트만 이미지로 갈아 끼우면 된다.
 */

const SKIN: Record<AvatarSpec["skin"], string> = { light: "#FBF8F1", medium: "#F6F1E6", tan: "#EEE7D9", deep: "#E2D9C8" };
const SKIN_SHADE: Record<AvatarSpec["skin"], string> = { light: "url(#pencil-light)", medium: "url(#pencil-light)", tan: "url(#pencil-light)", deep: "url(#pencil-mid)" };
const HAIR: Record<AvatarSpec["hairColor"], string> = {
  black: "url(#pencil-dark)", brown: "url(#pencil-dark)", blond: "url(#pencil-light)", gray: "url(#pencil-mid)", white: "url(#pencil-light)", red: "url(#pencil-mid)",
};
const LINE = "#3A3A3A";

/** 옷 색을 밝기에 따라 빗금 세기로 바꾼다. */
function tone(hex: string) {
  if (!hex.startsWith("#")) return hex;
  const n = parseInt(hex.slice(1), 16);
  const l = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l < 0.35 ? "url(#pencil-dark)" : l < 0.7 ? "url(#pencil-mid)" : "#F7F4EC";
}

const OUTFIT_BASE: Record<AvatarSpec["outfit"], string> = {
  toga: "#F4F1E8", robe: "#3E5C8A", dopo: "#F2F2EE", monk: "#D9822B", suit: "#3A3F4B", coat: "#6E4B3A", dress: "#7A5C9E", sweater: "#4F7A6B",
};

function Hair({ s, c }: { s: AvatarSpec["hair"]; c: string }) {
  switch (s) {
    case "bald":
      return null;
    case "balding": // 옆머리만
      return (
        <g fill={c}>
          <path d="M31 56c-2-10 2-18 7-21-2 6-2 13 0 21z" />
          <path d="M89 56c2-10-2-18-7-21 2 6 2 13 0 21z" />
        </g>
      );
    case "short":
      return <path fill={c} d="M30 52c-2-20 14-30 30-30s32 10 30 30c-4-9-12-13-18-14-6 5-18 7-30 6-6 2-9 5-12 8z" />;
    case "wavy":
      return (
        <path
          fill={c}
          d="M28 58c-4-22 12-36 32-36s36 14 32 36c-3-6-6-10-10-12 1 5-1 8-4 9 0-6-4-10-8-12-4 5-12 7-20 6-5 2-9 4-11 8-3 2-7 2-11 1z"
        />
      );
    case "long":
      return (
        <g fill={c}>
          <path d="M27 60c-4-24 12-38 33-38s37 14 33 38c-5-10-14-16-24-17-8 4-20 5-30 4-6 3-10 7-12 13z" />
          <path d="M27 58c-3 14-1 30 6 40l8-2c-6-10-7-24-5-36z" />
          <path d="M93 58c3 14 1 30-6 40l-8-2c6-10 7-24 5-36z" />
        </g>
      );
    case "bob":
      return (
        <path fill={c} d="M27 70c-6-30 10-48 33-48s39 18 33 48c-3 2-7 2-9 0 1-12-2-22-8-27-10 4-22 5-32 3-5 6-7 14-7 24-3 2-7 2-10 0z" />
      );
    case "bun":
      return (
        <g fill={c}>
          <circle cx="60" cy="18" r="10" />
          <path d="M29 56c-3-20 13-32 31-32s34 12 31 32c-5-8-12-12-19-13-7 4-17 5-26 4-7 2-12 5-17 9z" />
        </g>
      );
    case "curly":
      return (
        <g fill={c}>
          {[
            [36, 34], [46, 26], [58, 22], [70, 24], [81, 31], [88, 42], [31, 45], [90, 54], [29, 56],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="9" />
          ))}
        </g>
      );
    case "wig": // 18세기 가발: 흰 말린 머리
      return (
        <g fill={c} stroke="#C9C9D1" strokeWidth="1">
          <path d="M30 52c-2-18 13-28 30-28s32 10 30 28c-6-6-14-9-30-9s-24 3-30 9z" />
          <circle cx="30" cy="58" r="6" />
          <circle cx="30" cy="70" r="6" />
          <circle cx="90" cy="58" r="6" />
          <circle cx="90" cy="70" r="6" />
        </g>
      );
    case "shaved":
      return <path fill={c} opacity="0.25" d="M30 52c-2-20 14-30 30-30s32 10 30 30c-10-6-20-8-30-8s-20 2-30 8z" />;
    case "ushnisha": // 붓다의 나발(동그란 곱슬)과 정수리 육계
      return (
        <g fill={c}>
          <ellipse cx="60" cy="22" rx="11" ry="8" />
          <path d="M30 52c-2-18 13-28 30-28s32 10 30 28c-8-5-18-7-30-7s-22 2-30 7z" />
          {[38, 46, 54, 62, 70, 78].map((x) => (
            <circle key={x} cx={x} cy="34" r="2.2" fill="#3A3A3A" />
          ))}
        </g>
      );
  }
}

function Beard({ s, c }: { s: AvatarSpec["beard"]; c: string }) {
  switch (s) {
    case "none":
      return null;
    case "mustache":
      return <path fill={c} d="M48 72c4-3 8-3 12 0 4-3 8-3 12 0-3 4-8 5-12 2-4 3-9 2-12-2z" />;
    case "goatee":
      return (
        <g fill={c}>
          <path d="M50 72c3-2 7-2 10 0 3-2 7-2 10 0-3 3-7 3-10 1-3 2-7 2-10-1z" />
          <path d="M55 80c2 7 8 7 10 0z" />
        </g>
      );
    case "short":
      return <path fill={c} d="M32 62c2 18 14 28 28 28s26-10 28-28c-4 6-8 9-12 10-4 3-10 4-16 4s-12-1-16-4c-4-1-8-4-12-10z" />;
    case "full":
      return <path fill={c} d="M31 60c0 24 13 38 29 38s29-14 29-38c-4 8-9 12-14 13-4 3-9 4-15 4s-11-1-15-4c-5-1-10-5-14-13z" />;
    case "long":
      return (
        <path fill={c} d="M31 60c0 22 10 34 20 42 3 6 6 12 9 16 3-4 6-10 9-16 10-8 20-20 20-42-4 8-9 12-14 13-4 3-9 4-15 4s-11-1-15-4c-5-1-10-5-14-13z" />
      );
  }
}

function Headwear({ s }: { s: AvatarSpec["headwear"] }) {
  switch (s) {
    case "none":
      return null;
    case "laurel":
      return (
        <g fill="url(#pencil-mid)">
          {[-1, 1].map((side) =>
            [0, 1, 2, 3].map((i) => (
              <ellipse
                key={`${side}-${i}`}
                cx={60 + side * (14 + i * 6)}
                cy={30 + i * 4}
                rx="5"
                ry="2.6"
                transform={`rotate(${side * (20 + i * 12)} ${60 + side * (14 + i * 6)} ${30 + i * 4})`}
              />
            )),
          )}
        </g>
      );
    case "gat": // 조선 선비의 갓
      return (
        <g>
          <ellipse cx="60" cy="30" rx="40" ry="6" fill="url(#pencil-dark)" opacity="0.85" />
          <path d="M46 30c0-12 4-18 14-18s14 6 14 18z" fill="url(#pencil-dark)" />
        </g>
      );
    case "guan": // 중국 학자의 관
      return (
        <g fill="url(#pencil-dark)">
          <rect x="48" y="14" width="24" height="14" rx="3" />
          <rect x="36" y="20" width="48" height="4" rx="2" />
        </g>
      );
    case "turban": // 머리 감싼 천
      return <path fill="url(#pencil-mid)" d="M28 48c0-18 14-28 32-28s32 10 32 28c-8-6-18-8-32-8s-24 2-32 8z" />;
    case "beret":
      return <ellipse cx="60" cy="26" rx="26" ry="9" fill="#2B2A33" />;
    case "hood": // 수도사 두건
      return <path fill="url(#pencil-mid)" d="M24 66c-4-34 12-50 36-50s40 16 36 50c-4-16-14-26-36-26s-32 10-36 26z" />;
  }
}

function Outfit({ s, color }: { s: AvatarSpec["outfit"]; color: string }) {
  const body = "M22 120c2-20 16-30 38-30s36 10 38 30z";
  switch (s) {
    case "toga":
      return (
        <g>
          <path d={body} fill={color} stroke="#D8D3C4" strokeWidth="1.5" />
          <path d="M40 94c10 10 22 18 46 22" stroke="#D8D3C4" strokeWidth="3" fill="none" />
        </g>
      );
    case "robe":
    case "dopo":
      return (
        <g>
          <path d={body} fill={color} />
          <path d="M48 91l12 16 12-16" stroke={s === "dopo" ? "#2B2A33" : "#F2E6C8"} strokeWidth="3" fill="none" />
          {s === "dopo" && <path d="M60 107l-6 13M60 107l8 13" stroke="#3A3A3A" strokeWidth="2" />}
        </g>
      );
    case "monk":
      return (
        <g>
          <path d={body} fill={color} />
          <path d="M34 98c14 6 30 14 50 22" stroke="#3A3A3A" strokeWidth="6" fill="none" />
        </g>
      );
    case "suit":
      return (
        <g>
          <path d={body} fill={color} />
          <path d="M52 92l8 12 8-12z" fill="#FFFFFF" />
          <path d="M60 100l-3 4 3 12 3-12z" fill="url(#pencil-dark)" />
        </g>
      );
    case "coat":
      return (
        <g>
          <path d={body} fill={color} />
          <path d="M52 92c2 8 6 12 8 14 2-2 6-6 8-14z" fill="#FFFFFF" />
          <circle cx="60" cy="112" r="1.6" fill="#3A3A3A" />
        </g>
      );
    case "dress":
      return (
        <g>
          <path d={body} fill={color} />
          <path d="M48 92c4 6 8 8 12 8s8-2 12-8" stroke="#FFFFFF" strokeWidth="2.5" fill="none" />
        </g>
      );
    case "sweater":
      return (
        <g>
          <path d={body} fill={color} />
          <path d="M50 92c3 4 6 6 10 6s7-2 10-6" stroke="#FFFFFF66" strokeWidth="3" fill="none" />
        </g>
      );
  }
}

/**
 * labelled: 이름 글자가 옆에 없을 때만 true(스크린리더가 'OO 캐릭터'로 읽음).
 * 기본은 장식으로 숨긴다. 이름 옆에 붙어 있어 두 번 읽히지 않게.
 */
export function Avatar({
  spec,
  name,
  size = 96,
  bg,
  labelled = false,
}: {
  spec: AvatarSpec;
  name: string;
  size?: number;
  bg?: string;
  labelled?: boolean;
}) {
  const skin = SKIN[spec.skin];
  const shade = SKIN_SHADE[spec.skin];
  const hair = HAIR[spec.hairColor];
  const beard = HAIR[spec.beardColor ?? spec.hairColor];
  const outfit = tone(spec.outfitColor ?? OUTFIT_BASE[spec.outfit]);
  const headBehind = spec.hair === "long" || spec.hair === "bob";
  return (
    // 동그란 테두리는 CSS(border-radius)로 자른다. SVG clipPath를 쓰면 한 페이지에 여러 개일 때 id가 겹친다.
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      {...(labelled ? { role: "img", "aria-label": `${name} 캐릭터` } : { "aria-hidden": true })}
      className="shrink-0 overflow-hidden rounded-full"
    >
      <rect width="120" height="120" fill={bg ?? "#F3EFE6"} />
      <g stroke={LINE} strokeWidth="1.3" strokeLinejoin="round" filter="url(#pencil-line)">
        {headBehind && <Hair s={spec.hair} c={hair} />}
        <Outfit s={spec.outfit} color={outfit} />
        <rect x="53" y="80" width="14" height="12" rx="4" fill={shade} />
        {/* 귀·얼굴 */}
        <circle cx="30" cy="60" r="6" fill={shade} />
        <circle cx="90" cy="60" r="6" fill={shade} />
        <ellipse cx="60" cy="56" rx="30" ry="31" fill={skin} />
        {!headBehind && <Hair s={spec.hair} c={hair} />}
        {headBehind && spec.hair === "long" && (
          <path fill={hair} d="M30 50c-1-16 13-26 30-26s31 10 30 26c-5-8-13-12-21-13-8 4-19 5-28 4-5 2-8 5-11 9z" />
        )}
        {headBehind && spec.hair === "bob" && (
          <path fill={hair} d="M30 52c-1-17 13-27 30-27s31 10 30 27c-4-7-10-10-17-11-9 4-20 5-30 3-6 2-10 5-13 8z" />
        )}
        {/* 눈썹 */}
        <path d="M41 46c4-3 9-3 12-1M67 45c3-2 8-2 12 1" stroke={spec.hair === "bald" || spec.hair === "shaved" ? beard : hair} strokeWidth="2.6" strokeLinecap="round" fill="none" />
        {/* 소묘 눈매: 눈꺼풀 선 + 작은 눈동자 */}
        <g fill="none" strokeWidth="1.6">
          <path d="M41 57c3-3 9-3 12 0M67 57c3-3 9-3 12 0" />
        </g>
        <circle cx="47" cy="58" r="1.9" fill={LINE} stroke="none" />
        <circle cx="73" cy="58" r="1.9" fill={LINE} stroke="none" />
        <path d="M60 60c-1 4-2 7 1 8" fill="none" strokeWidth="1.1" />
        {spec.glasses && (
          <g stroke={LINE} strokeWidth="1.8" fill="none">
            <circle cx="47" cy="57" r="9" />
            <circle cx="73" cy="57" r="9" />
            <path d="M56 57h8M38 56l-6-2M82 56l6-2" />
          </g>
        )}
        <Beard s={spec.beard} c={beard} />
        {/* 입: 수염이 덮지 않을 때만 */}
        {spec.beard !== "full" && spec.beard !== "long" && (
          <path d="M55 74c3 3 7 3 10 0" stroke={LINE} strokeWidth="2" strokeLinecap="round" fill="none" />
        )}
        <Headwear s={spec.headwear} />
      </g>
    </svg>
  );
}
