import { useCurrentFrame, useVideoConfig } from "remotion";
import { Scene } from "../../types/schema";
import { INK, IVORY, MUSTARD, PAPER, SAGE, SAGE_DARK, SLATE, TERRACOTTA, inkStroke } from "./palette";

export const GROUND = 1400; // feet line, px

const thin = { ...inkStroke, strokeWidth: 4 };

// Faint paper grain so flat fills read as printed paper rather than a sterile fill.
const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.07 }) => (
  <>
    <defs>
      <pattern id="grain" width="46" height="46" patternUnits="userSpaceOnUse">
        <circle cx="7" cy="9" r="1.6" fill={INK} />
        <circle cx="31" cy="21" r="1.2" fill={INK} />
        <circle cx="18" cy="38" r="1.4" fill={INK} />
        <circle cx="40" cy="42" r="1" fill={INK} />
      </pattern>
    </defs>
    <rect width="1080" height="1920" fill="url(#grain)" opacity={opacity} />
  </>
);

// Slightly wobbly horizontal ink line, like a hand-drawn floor edge.
const Wobble: React.FC<{ y: number; color?: string }> = ({ y, color = INK }) => (
  <path
    d={`M -10 ${y} Q 180 ${y - 6} 360 ${y + 2} T 720 ${y - 2} T 1090 ${y + 3}`}
    fill="none"
    stroke={color}
    strokeWidth={5}
    strokeLinecap="round"
  />
);

const Paper: React.FC = () => (
  <>
    <rect width="1080" height="1920" fill={PAPER} />
    <rect y={GROUND} width="1080" height={1920 - GROUND} fill="#E4DBC9" />
    <Wobble y={GROUND} />
    {/* sparse doodles */}
    <g opacity={0.55}>
      <path d="M 110 860 l 14 -30 l 14 30 l -32 -18 h 36 z" fill={MUSTARD} {...thin} strokeWidth={3} />
      <path d="M 950 1010 C 932 996 938 980 950 990 C 962 980 968 996 950 1010 Z" fill={TERRACOTTA} {...thin} strokeWidth={3} />
      <circle cx={990} cy={820} r={14} fill="none" {...thin} />
      <path d="M 80 1180 q 20 -24 40 0 t 40 0" fill="none" {...thin} stroke={SAGE_DARK} />
    </g>
  </>
);

const Bedroom: React.FC<{ t: number }> = ({ t }) => (
  <>
    <rect width="1080" height="1920" fill="#E9DDC9" />
    {[...Array(14)].map((_, i) => (
      <rect key={i} x={i * 80 + 30} y={0} width={18} height={GROUND} fill="#E1D2BA" />
    ))}
    {/* window with moon */}
    <rect x={70} y={760} width={300} height={290} rx={10} fill="#3E4A63" {...inkStroke} />
    <path d="M 220 760 V 1050 M 70 905 H 370" {...thin} stroke={IVORY} strokeWidth={8} />
    <path d="M 70 905 H 370 M 220 760 V 1050" {...thin} />
    <path d="M 310 800 a 32 32 0 1 0 22 52 a 26 26 0 1 1 -22 -52 z" fill="#F4E3B5" />
    {[[110, 800], [160, 860], [270, 960], [130, 990], [320, 1010]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={3 + ((Math.sin(t * 3 + i) + 1) * 1.5)} fill="#F4E3B5" />
    ))}
    {/* fairy lights */}
    <path d="M 420 740 Q 600 820 780 740 T 1100 760" fill="none" {...thin} strokeWidth={3} />
    {[460, 530, 600, 670, 740, 830, 910, 990, 1060].map((x, i) => (
      <circle key={x} cx={x} cy={770 + Math.sin(i * 1.3) * 22} r={9} fill={MUSTARD} opacity={0.6 + 0.4 * Math.sin(t * 4 + i)} />
    ))}
    {/* shelf with plant and books */}
    <path d="M 760 1010 H 1010" {...inkStroke} strokeWidth={8} />
    <rect x={780} y={930} width={26} height={80} fill={SLATE} {...thin} />
    <rect x={810} y={945} width={22} height={65} fill={TERRACOTTA} {...thin} />
    <rect x={836} y={925} width={24} height={85} fill={SAGE} {...thin} />
    <path d="M 930 1010 l -14 -46 h 60 l -14 46 z" fill={TERRACOTTA} {...thin} />
    <path d="M 946 964 q -30 -50 -6 -86 M 946 964 q 30 -40 50 -60 M 946 964 q 0 -60 20 -90" fill="none" {...thin} stroke={SAGE_DARK} strokeWidth={6} />
    {/* floor */}
    <rect y={GROUND - 30} width="1080" height="30" fill="#CDB896" />
    <rect y={GROUND} width="1080" height={1920 - GROUND} fill="#D7C3A3" />
    <Wobble y={GROUND - 30} />
    <Wobble y={GROUND} />
    <rect x={260} y={GROUND + 40} width={560} height={90} rx={45} fill="#C9A7A0" opacity={0.6} />
  </>
);

const Cafe: React.FC = () => (
  <>
    <rect width="1080" height="1920" fill="#CFD8C3" />
    {/* menu board */}
    <rect x={80} y={770} width={330} height={230} rx={12} fill="#3F4A45" {...inkStroke} />
    {[810, 850, 890, 930, 965].map((y, i) => (
      <path key={y} d={`M 110 ${y} H ${260 + (i % 3) * 30} M ${320} ${y} H 380`} stroke={IVORY} strokeWidth={5} strokeLinecap="round" opacity={0.85} />
    ))}
    {/* pendant lamps */}
    {[640, 880].map((x) => (
      <g key={x}>
        <path d={`M ${x} 0 V 800`} {...thin} />
        <path d={`M ${x - 60} 860 Q ${x} 770 ${x + 60} 860 Z`} fill={MUSTARD} {...inkStroke} />
        <ellipse cx={x} cy={880} rx={90} ry={26} fill={MUSTARD} opacity={0.25} />
      </g>
    ))}
    {/* counter */}
    <rect x={-10} y={1150} width={1100} height={26} fill="#9C7556" {...inkStroke} />
    <rect y={1176} width="1080" height={GROUND - 1176} fill="#B98F6A" />
    {[120, 360, 600, 840].map((x) => (
      <path key={x} d={`M ${x} 1196 V ${GROUND - 20}`} stroke="#9C7556" strokeWidth={6} />
    ))}
    {/* cups */}
    <path d="M 520 1150 l 6 -54 h 52 l 6 54 z" fill={IVORY} {...thin} />
    <path d="M 584 1108 q 22 4 0 30" fill="none" {...thin} />
    <path d="M 760 1150 l 4 -70 h 44 l 4 70 z" fill={TERRACOTTA} {...thin} />
    <path d="M 786 1080 l 10 -40" {...thin} />
    {/* checker floor */}
    <rect y={GROUND} width="1080" height={1920 - GROUND} fill="#E6DCCB" />
    {[...Array(12)].map((_, i) =>
      [...Array(6)].map((__, j) =>
        (i + j) % 2 ? <rect key={`${i}-${j}`} x={i * 90} y={GROUND + j * 90} width={90} height={90} fill="#D6C8B1" /> : null,
      ),
    )}
    <Wobble y={GROUND} />
  </>
);

const Park: React.FC<{ t: number }> = ({ t }) => (
  <>
    <rect width="1080" height="1920" fill="#DDE8E4" />
    <circle cx={880} cy={800} r={70} fill={MUSTARD} {...inkStroke} />
    {[0, 1].map((i) => {
      const x = ((t * 18 + i * 520) % 1400) - 200;
      return (
        <path
          key={i}
          d={`M ${x} ${880 + i * 90} q 20 -40 60 -20 q 30 -40 70 0 q 40 0 30 30 h -150 q -30 0 -10 -10 z`}
          fill={IVORY}
          {...thin}
        />
      );
    })}
    <path d="M -20 1180 Q 260 1060 540 1150 T 1100 1120 V 1420 H -20 Z" fill="#A9BC8F" {...inkStroke} />
    {/* trees */}
    {[
      [110, 1160, 1.1],
      [990, 1140, 1.25],
    ].map(([x, y, s]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M -12 0 L -8 -120 H 8 L 12 0 Z" fill="#8A6A4F" {...thin} />
        <circle cx={0} cy={-170} r={78} fill={SAGE} {...inkStroke} />
        <circle cx={-50} cy={-130} r={46} fill={SAGE} {...inkStroke} />
        <circle cx={52} cy={-128} r={44} fill={SAGE} {...inkStroke} />
      </g>
    ))}
    {/* bench */}
    <g>
      <rect x={390} y={1250} width={300} height={22} rx={6} fill={TERRACOTTA} {...thin} />
      <rect x={390} y={1205} width={300} height={22} rx={6} fill={TERRACOTTA} {...thin} />
      <path d="M 420 1272 V 1330 M 660 1272 V 1330" {...inkStroke} />
    </g>
    <rect y={GROUND - 60} width="1080" height={1920 - GROUND + 60} fill="#B7C79B" />
    <Wobble y={GROUND - 60} color={SAGE_DARK} />
    <path d="M 380 1920 Q 520 1600 540 1340 Q 560 1600 700 1920 Z" fill="#E6DCC0" opacity={0.8} />
    {[80, 230, 860, 990].map((x, i) => (
      <path key={x} d={`M ${x} ${GROUND + 80 + i * 30} l 8 -22 l 8 22 l 8 -18`} fill="none" stroke={SAGE_DARK} strokeWidth={4} strokeLinecap="round" />
    ))}
  </>
);

const StreetNight: React.FC<{ t: number }> = ({ t }) => (
  <>
    <defs>
      <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#27324A" />
        <stop offset="1" stopColor="#3B4763" />
      </linearGradient>
      <radialGradient id="lampGlow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#F6E3B0" stopOpacity="0.55" />
        <stop offset="1" stopColor="#F6E3B0" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="1080" height="1920" fill="url(#nightSky)" />
    <path d="M 900 760 a 40 40 0 1 0 30 66 a 32 32 0 1 1 -30 -66 z" fill="#F4E3B5" />
    {[[120, 740], [300, 820], [520, 760], [700, 880], [980, 950], [60, 960]].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={3 + (Math.sin(t * 2.5 + i * 2) + 1)} fill="#F4E3B5" />
    ))}
    {/* buildings */}
    {[
      [0, 980, 220],
      [230, 1060, 180],
      [700, 1010, 200],
      [910, 940, 190],
    ].map(([x, y, w], i) => (
      <g key={i}>
        <rect x={x} y={y} width={w} height={GROUND - y} fill="#2F394F" stroke="#1E2535" strokeWidth={5} />
        {[...Array(Math.floor((GROUND - y - 60) / 80))].map((_, r) =>
          [0, 1].map((c) => (
            <rect
              key={`${r}-${c}`}
              x={x + 30 + c * (w / 2)}
              y={y + 40 + r * 80}
              width={w / 2 - 60}
              height={40}
              fill={(r + c + i) % 3 ? "#E9C77B" : "#45506A"}
              opacity={0.9}
            />
          )),
        )}
      </g>
    ))}
    <ellipse cx={540} cy={1180} rx={560} ry={420} fill="url(#lampGlow)" />
    {/* street lamp */}
    <path d="M 540 1400 V 800 Q 540 760 590 760 H 640" fill="none" stroke="#1E2535" strokeWidth={12} strokeLinecap="round" />
    <path d="M 610 760 h 70 l -14 34 h -42 z" fill={MUSTARD} stroke="#1E2535" strokeWidth={5} />
    <rect y={GROUND} width="1080" height={1920 - GROUND} fill="#3A4458" />
    <path d={`M 0 ${GROUND} H 1080`} stroke="#59647C" strokeWidth={8} />
    {[60, 300, 540, 780, 1020].map((x) => (
      <rect key={x} x={x - 50} y={GROUND + 170} width={100} height={14} rx={7} fill="#C9CED8" opacity={0.6} />
    ))}
  </>
);

const Sunset: React.FC = () => (
  <>
    <defs>
      <linearGradient id="sunsetSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F3D9B8" />
        <stop offset="1" stopColor="#E9A98B" />
      </linearGradient>
    </defs>
    <rect width="1080" height="1920" fill="url(#sunsetSky)" />
    <circle cx={540} cy={1100} r={170} fill="#F6E1A6" {...inkStroke} />
    <path
      d="M -10 1260 V 1080 H 90 V 1000 H 180 V 1120 H 260 V 960 H 360 V 1180 H 700 V 1020 H 790 V 1090 H 880 V 980 H 980 V 1130 H 1090 V 1260 Z"
      fill="#8E7B8C"
      stroke={INK}
      strokeWidth={5}
      strokeLinejoin="round"
    />
    {/* birds */}
    <path d="M 760 820 q 14 -14 28 0 q 14 -14 28 0 M 860 870 q 10 -10 20 0 q 10 -10 20 0" fill="none" {...thin} />
    {/* rooftop railing */}
    <rect y={1260} width="1080" height={GROUND - 1260} fill="#C9B49C" />
    <path d="M -10 1270 H 1090" {...inkStroke} strokeWidth={8} />
    {[...Array(12)].map((_, i) => (
      <path key={i} d={`M ${i * 96 + 20} 1270 V 1330`} {...thin} />
    ))}
    <path d="M -10 1330 H 1090" {...inkStroke} />
    <rect y={GROUND} width="1080" height={1920 - GROUND} fill="#B89F86" />
    <Wobble y={GROUND} />
    {/* potted plant */}
    <path d="M 940 1400 l -16 -70 h 92 l -16 70 z" fill={TERRACOTTA} {...thin} />
    <path d="M 970 1330 q -40 -60 -10 -110 M 970 1330 q 30 -70 60 -80 M 970 1330 q 0 -80 10 -120" fill="none" stroke={SAGE_DARK} strokeWidth={7} strokeLinecap="round" />
  </>
);

export const SettingBackground: React.FC<{ setting: Scene["setting"] }> = ({ setting }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  let body: React.ReactNode;
  switch (setting) {
    case "bedroom":
      body = <Bedroom t={t} />;
      break;
    case "cafe":
      body = <Cafe />;
      break;
    case "park":
      body = <Park t={t} />;
      break;
    case "street_night":
      body = <StreetNight t={t} />;
      break;
    case "sunset":
      body = <Sunset />;
      break;
    default:
      body = <Paper />;
  }
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      {body}
      <Grain opacity={setting === "street_night" ? 0.12 : 0.07} />
    </svg>
  );
};
