import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Actor } from "../../types/schema";
import { BLUSH, INK, IVORY, LINE, MUSTARD, SLATE, TERRACOTTA, handFont, inkStroke } from "./palette";

type Pose = Actor["pose"];
type Mood = Actor["mood"];

// Local units: feet on y = 0, head centre at y = -396 (figure ~470 units tall). Facing right.
export const FIGURE_HEIGHT = 470;
const HEAD_Y = -396;
const HEAD_R = 64;
const SHOULDER = { x: 34, y: -300 };
const HIP_Y = -150;
const UPPER = 92;
const LOWER = 86;

// Arm angles in degrees: [shoulder, elbow]. 0 = hanging straight down, positive = away from the body.
// "front" is the arm on the side the figure faces.
type ArmPair = { front: [number, number]; back: [number, number] };
const REST: [number, number] = [12, -6];

const armsFor = (pose: Pose, osc: number): ArmPair => {
  switch (pose) {
    case "wave":
      return { front: [150 + osc * 8, 25 + osc * 28], back: REST };
    case "phone":
      return { front: [25, -115], back: [15, -10] };
    case "think":
      return { front: [55, -160], back: [20, -95] };
    case "talk":
      return { front: [55 + osc * 10, -40 + osc * 18], back: REST };
    case "shrug":
      return { front: [45 + osc * 3, 80], back: [45 + osc * 3, 80] };
    case "cheer":
      return { front: [165 + osc * 7, 10], back: [165 - osc * 7, 10] };
    case "slump":
      return { front: [4, 0], back: [4, 0] };
    case "point":
      return { front: [95, -5], back: REST };
    case "cross":
      return { front: [20, -125], back: [20, -125] };
    case "heart": // hands clasped at the chest; floating hearts come from Fx
      return { front: [30, -120], back: [30, -120] };
    default:
      return { front: [REST[0] + osc * 2, REST[1]], back: [REST[0] - osc * 2, REST[1]] };
  }
};

const rad = (deg: number) => (deg * Math.PI) / 180;

// side = +1 for the arm on the +x side, -1 for the other one.
const armPoints = (side: 1 | -1, [a, b]: [number, number]) => {
  const sx = SHOULDER.x * side;
  const ex = sx + Math.sin(rad(a)) * UPPER * side;
  const ey = SHOULDER.y + Math.cos(rad(a)) * UPPER;
  const hx = ex + Math.sin(rad(a + b)) * LOWER * side;
  const hy = ey + Math.cos(rad(a + b)) * LOWER;
  return { sx, sy: SHOULDER.y, ex, ey, hx, hy };
};

const Arm: React.FC<{ side: 1 | -1; angles: [number, number]; phone?: boolean }> = ({ side, angles, phone }) => {
  const p = armPoints(side, angles);
  return (
    <g>
      <path d={`M ${p.sx} ${p.sy} L ${p.ex} ${p.ey} L ${p.hx} ${p.hy}`} fill="none" {...inkStroke} strokeWidth={LINE + 1} />
      {phone ? (
        <g transform={`translate(${p.hx} ${p.hy - 6}) rotate(${-12 * side})`}>
          <rect x={-22} y={-40} width={44} height={74} rx={9} fill={SLATE} {...inkStroke} strokeWidth={5} />
          <rect x={-14} y={-30} width={28} height={50} rx={4} fill="#DCE8EE" />
        </g>
      ) : null}
      <circle cx={p.hx} cy={p.hy} r={10} fill={IVORY} {...inkStroke} strokeWidth={5} />
    </g>
  );
};

const Face: React.FC<{ mood: Mood; blink: boolean }> = ({ mood, blink }) => {
  const ey = HEAD_Y + 4;
  const big = mood === "surprised";
  const closedHappy = mood === "love";
  const eyes = closedHappy ? (
    <>
      <path d={`M -32 ${ey + 2} Q -22 ${ey - 10} -12 ${ey + 2}`} fill="none" {...inkStroke} strokeWidth={5} />
      <path d={`M 12 ${ey + 2} Q 22 ${ey - 10} 32 ${ey + 2}`} fill="none" {...inkStroke} strokeWidth={5} />
    </>
  ) : blink ? (
    <>
      <path d={`M -29 ${ey} L -15 ${ey}`} {...inkStroke} strokeWidth={5} />
      <path d={`M 15 ${ey} L 29 ${ey}`} {...inkStroke} strokeWidth={5} />
    </>
  ) : (
    <>
      <circle cx={-22} cy={ey} r={big ? 9 : 7} fill={INK} />
      <circle cx={22} cy={ey} r={big ? 9 : 7} fill={INK} />
    </>
  );

  const my = HEAD_Y + 34;
  let mouth: React.ReactNode;
  switch (mood) {
    case "happy":
    case "love":
      mouth = <path d={`M -18 ${my - 4} Q 0 ${my + 16} 18 ${my - 4}`} fill="none" {...inkStroke} strokeWidth={5} />;
      break;
    case "sad":
      mouth = <path d={`M -15 ${my + 6} Q 0 ${my - 8} 15 ${my + 6}`} fill="none" {...inkStroke} strokeWidth={5} />;
      break;
    case "surprised":
      mouth = <ellipse cx={0} cy={my + 2} rx={9} ry={12} fill={INK} />;
      break;
    case "shy":
      mouth = <path d={`M -9 ${my} Q 0 ${my + 7} 9 ${my}`} fill="none" {...inkStroke} strokeWidth={5} />;
      break;
    case "annoyed":
      mouth = <path d={`M -14 ${my + 4} L 14 ${my}`} {...inkStroke} strokeWidth={5} />;
      break;
    case "nervous":
      mouth = (
        <path d={`M -18 ${my + 2} Q -9 ${my - 6} 0 ${my + 2} Q 9 ${my + 10} 18 ${my + 2}`} fill="none" {...inkStroke} strokeWidth={5} />
      );
      break;
    default:
      mouth = <path d={`M -12 ${my + 2} L 12 ${my + 2}`} {...inkStroke} strokeWidth={5} />;
  }

  const brows =
    mood === "annoyed" ? (
      <>
        <path d={`M -36 ${ey - 24} L -12 ${ey - 14}`} {...inkStroke} strokeWidth={5} />
        <path d={`M 36 ${ey - 24} L 12 ${ey - 14}`} {...inkStroke} strokeWidth={5} />
      </>
    ) : mood === "sad" || mood === "nervous" ? (
      <>
        <path d={`M -34 ${ey - 14} L -12 ${ey - 22}`} {...inkStroke} strokeWidth={5} />
        <path d={`M 34 ${ey - 14} L 12 ${ey - 22}`} {...inkStroke} strokeWidth={5} />
      </>
    ) : null;

  const blush = mood === "shy" || mood === "love" || mood === "happy";
  return (
    <g>
      {blush ? (
        <>
          <ellipse cx={-38} cy={HEAD_Y + 24} rx={12} ry={7} fill={BLUSH} opacity={mood === "happy" ? 0.45 : 0.85} />
          <ellipse cx={38} cy={HEAD_Y + 24} rx={12} ry={7} fill={BLUSH} opacity={mood === "happy" ? 0.45 : 0.85} />
        </>
      ) : null}
      {eyes}
      {brows}
      {mouth}
    </g>
  );
};

// Small marks above the head, drawn unmirrored so "?" and "!" read correctly; side = facing direction.
const Fx: React.FC<{ mood: Mood; pose: Pose; t: number; side: 1 | -1 }> = ({ mood, pose, t, side }) => {
  const bob = Math.sin(t * Math.PI * 2 * 0.8) * 6;
  // Text glyphs are ~40 units wide; anchor them so they sit just beyond the head on the facing side.
  const tx = side === 1 ? 80 : -120;
  if (mood === "love" || pose === "heart") {
    return (
      <g>
        {[-1, 1].map((s, i) => {
          const rise = ((t * 0.6 + i * 0.5) % 1) * 90;
          return (
            <path
              key={s}
              transform={`translate(${s * 80} ${HEAD_Y - 70 - rise}) scale(${1.4 - rise / 160})`}
              d="M 0 8 C -18 -6 -10 -22 0 -12 C 10 -22 18 -6 0 8 Z"
              fill={TERRACOTTA}
              opacity={1 - rise / 110}
              {...inkStroke}
              strokeWidth={3}
            />
          );
        })}
      </g>
    );
  }
  if (pose === "think") {
    return (
      <text x={tx} y={HEAD_Y - 64 + bob} fontFamily={handFont} fontSize={72} fill={INK}>
        ?
      </text>
    );
  }
  if (mood === "surprised") {
    return (
      <text x={tx + 6} y={HEAD_Y - 56 + bob} fontFamily={handFont} fontSize={104} fill={TERRACOTTA} stroke={INK} strokeWidth={2}>
        !
      </text>
    );
  }
  if (mood === "nervous") {
    return (
      <path
        transform={`translate(${72 * side} ${HEAD_Y - 20 + Math.abs(bob)})`}
        d="M 0 -18 Q 12 0 0 12 Q -12 0 0 -18 Z"
        fill="#9CC6DE"
        {...inkStroke}
        strokeWidth={3}
      />
    );
  }
  if (mood === "annoyed") {
    return (
      <g transform={`translate(${80 * side} ${HEAD_Y - 70}) scale(${1 + Math.abs(bob) / 30})`} fill="none" stroke={TERRACOTTA} strokeWidth={6} strokeLinecap="round">
        <path d="M -14 -4 Q -4 -4 -4 -14" />
        <path d="M 14 -4 Q 4 -4 4 -14" />
        <path d="M -14 4 Q -4 4 -4 14" />
        <path d="M 14 4 Q 4 4 4 14" />
      </g>
    );
  }
  return null;
};

const BoyHair: React.FC = () => (
  <path
    d={`M -63 ${HEAD_Y - 6} Q -66 ${HEAD_Y - 72} 0 ${HEAD_Y - 70} Q 66 ${HEAD_Y - 72} 63 ${HEAD_Y - 6}
       L 50 ${HEAD_Y - 32} L 34 ${HEAD_Y - 18} L 18 ${HEAD_Y - 36} L -2 ${HEAD_Y - 20} L -20 ${HEAD_Y - 38} L -38 ${HEAD_Y - 20} L -52 ${HEAD_Y - 34} Z`}
    fill={INK}
    {...inkStroke}
    strokeWidth={4}
  />
);

const GirlHairBack: React.FC = () => (
  <path
    d={`M -74 ${HEAD_Y + 70} L -74 ${HEAD_Y} A 74 78 0 0 1 74 ${HEAD_Y} L 74 ${HEAD_Y + 70}
       Q 74 ${HEAD_Y + 86} 58 ${HEAD_Y + 86} L -58 ${HEAD_Y + 86} Q -74 ${HEAD_Y + 86} -74 ${HEAD_Y + 70} Z`}
    fill="#4A3A32"
    {...inkStroke}
    strokeWidth={5}
  />
);

const GirlFringe: React.FC = () => (
  <g>
    <path
      d={`M -62 ${HEAD_Y - 18} Q -52 ${HEAD_Y - 68} 0 ${HEAD_Y - 68} Q 52 ${HEAD_Y - 68} 62 ${HEAD_Y - 18}
         Q 34 ${HEAD_Y - 36} 6 ${HEAD_Y - 28} Q -22 ${HEAD_Y - 44} -62 ${HEAD_Y - 18} Z`}
      fill="#4A3A32"
      {...inkStroke}
      strokeWidth={4}
    />
    {/* hair clip */}
    <path
      transform={`translate(44 ${HEAD_Y - 52}) rotate(20)`}
      d="M -18 -10 L 0 0 L -18 10 Z M 18 -10 L 0 0 L 18 10 Z"
      fill={MUSTARD}
      {...inkStroke}
      strokeWidth={3}
    />
  </g>
);

export type StickmanProps = {
  who: "boy" | "girl";
  actor: Actor;
  x: number; // feet centre, px
  ground: number; // feet y, px
  scale?: number;
  facing: 1 | -1; // 1 = looks right
  enterFrom?: number; // -1 / 1 slides in from that side, 0 = already there
  seed?: number;
};

export const Stickman: React.FC<StickmanProps> = ({ who, actor, x, ground, scale = 1, facing, enterFrom = 0, seed = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps + seed;
  const osc = Math.sin(t * Math.PI * 2 * 1.1);
  const arms = armsFor(actor.pose, osc);
  const bounce = actor.pose === "cheer" ? -Math.abs(Math.sin(t * Math.PI * 2 * 1.1)) * 26 : 0;
  const breathe = Math.sin(t * Math.PI * 2 * 0.45) * 3;
  const blink = (frame + Math.round(seed * 37)) % 96 < 4;
  const headTilt = actor.pose === "slump" ? 14 : actor.pose === "phone" ? 8 : actor.pose === "think" ? -8 : 0;
  const lean = actor.pose === "slump" ? 4 : 0;

  const enter = spring({ frame, fps, config: { damping: 16, mass: 0.9 } });
  const slide = enterFrom ? interpolate(enter, [0, 1], [enterFrom * 700, 0]) : 0;

  const girl = who === "girl";
  const legTop = girl ? -128 : HIP_Y;
  return (
    <g transform={`translate(${x + slide} ${ground + bounce}) scale(${scale})`}>
      {/* contact shadow */}
      <ellipse cx={0} cy={4} rx={70} ry={10} fill={INK} opacity={0.12} />
      <g transform={`scale(${facing} 1) rotate(${lean})`}>
        <g transform={`translate(0 ${breathe * 0.4})`}>
          {/* legs */}
          <path d={`M -16 ${legTop} L -26 -4 L -44 -2`} fill="none" {...inkStroke} strokeWidth={LINE + 1} />
          <path d={`M 16 ${legTop} L 26 -4 L 44 -2`} fill="none" {...inkStroke} strokeWidth={LINE + 1} />
          {/* back arm behind the body */}
          <Arm side={-1} angles={arms.back} />
          {/* torso */}
          {girl ? (
            <path
              d={`M -32 -322 Q 0 -332 32 -322 L 74 -126 Q 0 -112 -74 -126 Z`}
              fill={TERRACOTTA}
              {...inkStroke}
            />
          ) : (
            <path d={`M -38 -322 Q 0 -332 38 -322 L 44 -150 Q 0 -140 -44 -150 Z`} fill={SLATE} {...inkStroke} />
          )}
          {/* neck */}
          <path d={`M 0 ${HEAD_Y + HEAD_R - 4} L 0 -322`} {...inkStroke} strokeWidth={LINE + 1} />
          <g transform={`rotate(${headTilt} 0 ${HEAD_Y + HEAD_R})`}>
            {girl ? <GirlHairBack /> : null}
            <circle cx={0} cy={HEAD_Y} r={HEAD_R} fill={IVORY} {...inkStroke} />
            {girl ? <GirlFringe /> : <BoyHair />}
            <Face mood={actor.mood} blink={blink} />
          </g>
          <Arm side={1} angles={arms.front} phone={actor.pose === "phone"} />
        </g>
      </g>
      <Fx mood={actor.mood} pose={actor.pose} t={t} side={facing} />
    </g>
  );
};
