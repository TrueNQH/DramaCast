import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { fontFamily } from "../../fonts";
import { Line, Scene, Subtitle } from "../../types/schema";
import { BLUSH, INK, IVORY, MUSTARD, SAGE, SAGE_DARK, SLATE, TERRACOTTA, handFont } from "./palette";

const POINT_COLORS = [TERRACOTTA, SAGE_DARK, SLATE, "#B5873A", "#B9677A"];
export const pointColor = (point: number) => POINT_COLORS[(Math.max(1, point) - 1) % POINT_COLORS.length];

const usePopIn = (delay = 0, damping = 11): React.CSSProperties => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: { damping, stiffness: 150 } });
  return { opacity: Math.min(1, p * 1.6), transform: `scale(${interpolate(p, [0, 1], [0.7, 1])})` };
};

const paperCard: React.CSSProperties = {
  background: IVORY,
  border: `6px solid ${INK}`,
  borderRadius: 34,
  boxShadow: `10px 12px 0 ${INK}22`,
  color: INK,
};

// "CÂU 2/5" pill + the point's quoted line; springs in only when the point changes.
export const PointBanner: React.FC<{ scene: Scene; fresh: boolean }> = ({ scene, fresh }) => {
  const pill = usePopIn(fresh ? 0 : -60);
  const title = usePopIn(fresh ? 6 : -60, 13);
  if (scene.point < 1) return null;
  return (
    <div style={{ position: "absolute", top: 84, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      <div
        style={{
          ...pill,
          fontFamily: handFont,
          fontSize: 52,
          lineHeight: 1,
          padding: "12px 34px 8px",
          background: pointColor(scene.point),
          color: IVORY,
          border: `5px solid ${INK}`,
          borderRadius: 20,
          rotate: "-2deg",
          letterSpacing: 2,
        }}
      >
        CÂU {scene.point}/{scene.pointCount}
      </div>
      {scene.pointTitle ? (
        <div style={{ ...title, ...paperCard, fontFamily: handFont, fontSize: 64, lineHeight: 1.1, padding: "16px 40px 12px", maxWidth: 960, textAlign: "center" }}>
          {scene.pointTitle}
        </div>
      ) : null}
    </div>
  );
};

export const HookCard: React.FC<{ title: string; highlight: string; brand: string }> = ({ title, highlight, brand }) => {
  const badge = usePopIn(0);
  const card = usePopIn(4, 13);
  const at = highlight ? title.indexOf(highlight) : -1;
  const parts =
    at >= 0 ? (
      <>
        {title.slice(0, at)}
        <span style={{ color: TERRACOTTA, textDecoration: `underline wavy ${TERRACOTTA}`, textDecorationThickness: 5, textUnderlineOffset: 14 }}>
          {highlight}
        </span>
        {title.slice(at + highlight.length)}
      </>
    ) : (
      title
    );
  return (
    <div style={{ position: "absolute", top: 250, left: 70, right: 70, display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
      <div style={{ ...badge, fontFamily: handFont, fontSize: 44, background: INK, color: IVORY, padding: "8px 26px 4px", borderRadius: 14, letterSpacing: 3 }}>
        {brand}
      </div>
      <div style={{ ...card, ...paperCard, fontFamily: handFont, fontSize: 96, lineHeight: 1.12, padding: "34px 44px 30px", textAlign: "center" }}>
        {parts}
      </div>
    </div>
  );
};

const MiniGirl: React.FC = () => (
  <svg width={70} height={70} viewBox="-40 -44 80 80">
    <path d="M -34 30 V -6 A 34 36 0 0 1 34 -6 V 30 Z" fill="#4A3A32" />
    <circle cx={0} cy={-2} r={27} fill={IVORY} stroke={INK} strokeWidth={4} />
    <path d="M -26 -10 Q -20 -32 0 -32 Q 20 -32 26 -10 Q 10 -18 0 -14 Q -12 -20 -26 -10 Z" fill="#4A3A32" />
    <circle cx={-9} cy={0} r={3} fill={INK} />
    <circle cx={9} cy={0} r={3} fill={INK} />
    <path d="M -7 10 Q 0 16 7 10" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
  </svg>
);

const TypingDots: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{ display: "flex", gap: 10, padding: "22px 26px", background: "#EFE7D6", borderRadius: 28, border: `4px solid ${INK}` }}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{ width: 14, height: 14, borderRadius: 7, background: INK, opacity: 0.35 + 0.65 * Math.max(0, Math.sin(frame / 4 - i)) }} />
    ))}
  </div>
);

// The boy's phone: her messages on the left, his on the right, revealed one by one.
export const ChatPhone: React.FC<{ chat: Line[]; durationInFrames: number }> = ({ chat, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const shell = usePopIn(0, 14);
  const gap = Math.max(14, Math.min(42, (durationInFrames * 0.6) / Math.max(1, chat.length)));
  const TYPE = 14;
  return (
    <div style={{ position: "absolute", top: 330, left: 170, right: 170, ...shell }}>
      <div style={{ ...paperCard, background: "#FFFDF7", borderRadius: 52, overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "16px 28px", borderBottom: `4px solid ${INK}`, background: "#F3EBDA" }}>
          <div style={{ width: 70, height: 70, borderRadius: 35, overflow: "hidden", border: `4px solid ${INK}`, background: BLUSH }}>
            <MiniGirl />
          </div>
          <div style={{ fontFamily, color: INK }}>
            <div style={{ fontSize: 36, fontWeight: 800, lineHeight: 1.1 }}>Cô ấy</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: SAGE_DARK }}>● đang hoạt động</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: "20px 24px 24px", minHeight: 180 }}>
          {chat.map((m, i) => {
            const at = 10 + i * gap;
            const mine = m.speaker === "boy";
            if (frame < at - (mine ? 0 : TYPE)) return null;
            const align = mine ? "flex-end" : "flex-start";
            if (!mine && frame < at) {
              return (
                <div key={i} style={{ alignSelf: align }}>
                  <TypingDots frame={frame} />
                </div>
              );
            }
            const p = spring({ frame: frame - at, fps, config: { damping: 12, stiffness: 170 } });
            return (
              <div
                key={i}
                style={{
                  alignSelf: align,
                  maxWidth: "82%",
                  fontFamily,
                  fontSize: 36,
                  fontWeight: 600,
                  lineHeight: 1.22,
                  padding: "10px 24px",
                  borderRadius: 30,
                  border: `4px solid ${INK}`,
                  background: mine ? SLATE : "#EFE7D6",
                  color: mine ? IVORY : INK,
                  opacity: p,
                  transform: `translateY(${interpolate(p, [0, 1], [24, 0])}px) scale(${interpolate(p, [0, 1], [0.85, 1])})`,
                  transformOrigin: mine ? "right bottom" : "left bottom",
                }}
              >
                {m.text}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Speech bubble above the speaker's head (boy stands left, girl right).
export const Bubble: React.FC<{ line: Line; bottomY: number; delay?: number }> = ({ line, bottomY, delay = 8 }) => {
  const pop = usePopIn(delay, 10);
  const boy = line.speaker === "boy";
  return (
    <div
      style={{
        position: "absolute",
        bottom: 1920 - bottomY,
        ...(boy ? { left: 46 } : { right: 46 }),
        maxWidth: 680,
        ...pop,
        transformOrigin: boy ? "30% 100%" : "70% 100%",
      }}
    >
      <div style={{ ...paperCard, borderRadius: 44, fontFamily: handFont, fontSize: 56, lineHeight: 1.12, padding: "22px 36px 18px" }}>{line.text}</div>
      <svg width={60} height={50} style={{ position: "absolute", bottom: -40, ...(boy ? { left: 220 } : { right: 220 }) }}>
        <path d={boy ? "M 6 0 L 18 44 L 46 0" : "M 54 0 L 42 44 L 14 0"} fill={IVORY} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d={boy ? "M 4 -4 H 50" : "M 10 -4 H 56"} stroke={IVORY} strokeWidth={10} />
      </svg>
    </div>
  );
};

export const Sticker: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const pop = usePopIn(16, 8);
  const wiggle = Math.sin(frame / 7) * 1.5;
  return (
    <div
      style={{
        position: "absolute",
        top: 300,
        right: 48,
        ...pop,
        rotate: `${6 + wiggle}deg`,
        fontFamily: handFont,
        fontSize: 48,
        lineHeight: 1,
        padding: "14px 26px 10px",
        background: MUSTARD,
        color: INK,
        border: `5px solid ${INK}`,
        borderRadius: 14,
        boxShadow: `6px 8px 0 ${INK}33`,
        zIndex: 5,
      }}
    >
      {text}
    </div>
  );
};

export const TipCard: React.FC<{ text: string; label: string }> = ({ text, label }) => {
  const card = usePopIn(4, 13);
  const badge = usePopIn(12, 9);
  return (
    <div style={{ position: "absolute", top: 340, left: 76, right: 76, ...card }}>
      <div style={{ ...paperCard, padding: "60px 46px 34px", fontFamily: handFont, fontSize: 62, lineHeight: 1.16 }}>{text}</div>
      <div
        style={{
          position: "absolute",
          top: -30,
          left: 40,
          ...badge,
          fontFamily: handFont,
          fontSize: 46,
          lineHeight: 1,
          padding: "12px 26px 8px",
          background: SAGE,
          color: IVORY,
          border: `5px solid ${INK}`,
          borderRadius: 16,
          rotate: "-3deg",
        }}
      >
        ✓ {label}
      </div>
    </div>
  );
};

// Closing card: "which point?" tiles, a comment box being typed into, and a follow button that flips.
export const CtaPanel: React.FC<{ question: string; count: number; durationInFrames: number }> = ({ question, count, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = usePopIn(2, 13);
  const typed = "Câu 4 luôn 😭";
  const typeStart = Math.round(durationInFrames * 0.3);
  const shown = typed.slice(0, Math.max(0, Math.floor((frame - typeStart) / 3)));
  const followed = frame > durationInFrames * 0.6;
  const flip = spring({ frame: frame - durationInFrames * 0.6, fps, config: { damping: 10 } });
  return (
    <div style={{ position: "absolute", top: 260, left: 70, right: 70, ...card }}>
      <div style={{ ...paperCard, padding: "40px 40px 44px", display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
        <div style={{ fontFamily: handFont, fontSize: 78, lineHeight: 1.1, textAlign: "center" }}>{question}</div>
        <div style={{ display: "flex", gap: 22 }}>
          {[...Array(count)].map((_, i) => {
            const p = spring({ frame: frame - 10 - i * 5, fps, config: { damping: 9 } });
            return (
              <div
                key={i}
                style={{
                  width: 120,
                  height: 132,
                  borderRadius: 22,
                  border: `5px solid ${INK}`,
                  background: pointColor(i + 1),
                  color: IVORY,
                  fontFamily: handFont,
                  fontSize: 84,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transform: `scale(${p}) rotate(${(i % 2 ? 1 : -1) * 3}deg)`,
                }}
              >
                {i + 1}
              </div>
            );
          })}
        </div>
        <div style={{ alignSelf: "stretch", border: `4px solid ${INK}`, borderRadius: 24, padding: "18px 26px", fontFamily, fontSize: 38, fontWeight: 600, background: "#FFFDF7", color: shown ? INK : `${INK}66` }}>
          {shown || "Bình luận..."}
          <span style={{ opacity: Math.floor(frame / 12) % 2 ? 0 : 1 }}>|</span>
        </div>
        <div
          style={{
            fontFamily: handFont,
            fontSize: 58,
            lineHeight: 1,
            padding: "18px 44px 12px",
            borderRadius: 22,
            border: `5px solid ${INK}`,
            background: followed ? IVORY : TERRACOTTA,
            color: followed ? INK : IVORY,
            transform: `scale(${followed ? interpolate(flip, [0, 1], [1.25, 1]) : 1})`,
          }}
        >
          {followed ? "✓ ĐÃ THEO DÕI" : "+ THEO DÕI"}
        </div>
      </div>
    </div>
  );
};

type Chunk = { text: string; startMs: number };

// B2 captions: short semantic one-liners, no karaoke. Each phrase is split at word boundaries into
// the fewest chunks of ~maxChars, balanced in length (no dangling one-word tail), timed by length.
export const toChunks = (subtitles: Subtitle[], maxChars = 30): Chunk[] => {
  const out: Chunk[] = [];
  for (const s of subtitles) {
    const words = s.text.split(/\s+/).filter(Boolean);
    const target = s.text.length / Math.max(1, Math.ceil(s.text.length / maxChars));
    const groups: string[] = [];
    let cur = "";
    let used = 0; // characters (with spaces) already placed in finished groups
    for (const w of words) {
      // Break before a word whose middle would cross the next balanced boundary.
      if (cur && used + cur.length + 1 + w.length / 2 > target * (groups.length + 1)) {
        groups.push(cur);
        used += cur.length + 1;
        cur = w;
      } else {
        cur = cur ? `${cur} ${w}` : w;
      }
    }
    if (cur) groups.push(cur);
    const total = groups.reduce((n, g) => n + g.length, 0) || 1;
    let t = s.startMs;
    for (const g of groups) {
      out.push({ text: g, startMs: t });
      t += ((s.endMs - s.startMs) * g.length) / total;
    }
  }
  return out;
};

export const Caption: React.FC<{ subtitles: Subtitle[]; dark?: boolean }> = ({ subtitles }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000;
  const chunks = toChunks(subtitles);
  let idx = -1;
  for (let i = 0; i < chunks.length; i++) if (chunks[i].startMs <= ms) idx = i;
  if (idx < 0) return null;
  const since = frame - Math.floor((chunks[idx].startMs / 1000) * fps);
  const p = Math.min(1, since / 4);
  return (
    <div style={{ position: "absolute", top: 1478, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          fontFamily,
          fontWeight: 600,
          fontSize: 48,
          lineHeight: 1.2,
          color: INK,
          background: IVORY,
          border: `4px solid ${INK}`,
          borderRadius: 18,
          padding: "14px 30px",
          maxWidth: 980,
          textAlign: "center",
          transform: `scale(${0.96 + 0.04 * p})`,
          opacity: 0.6 + 0.4 * p,
        }}
      >
        {chunks[idx].text}
      </div>
    </div>
  );
};
