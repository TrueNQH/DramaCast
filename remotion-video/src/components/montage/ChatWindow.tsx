import { User } from "lucide-react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { fontFamily } from "../../fonts";

const PINK = "#F27BA8";
const PINK_LIGHT = "#F9B3CD";
const FRAMES_PER_CHAR = 0.8;

// His answer: retro pink "window" with an avatar and a chat bubble that types itself out.
export const ChatWindow: React.FC<{ text: string; startFrame: number; top: number }> = ({ text, startFrame, top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - startFrame;
  if (local < 0) return null;
  const s = spring({ frame: local, fps, config: { damping: 13, mass: 0.6 } });
  const chars = Math.floor(
    interpolate(local, [6, 6 + text.length * FRAMES_PER_CHAR], [0, text.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );

  return (
    <div
      className="absolute"
      style={{ top, left: 100, right: 100, transform: `scale(${0.5 + 0.5 * s})`, opacity: Math.min(1, s * 1.5) }}
    >
      <div style={{ filter: "drop-shadow(0 16px 28px rgba(0,0,0,0.38))" }}>
        <div
          className="flex items-center justify-end"
          style={{
            height: 46,
            background: PINK_LIGHT,
            border: `4px solid ${PINK}`,
            borderRadius: "14px 14px 0 0",
            padding: "0 16px",
            gap: 10,
          }}
        >
          {["#FFE27A", "#FF9DC0", "#9BE3C6"].map((c) => (
            <div key={c} style={{ width: 18, height: 18, borderRadius: 9, background: c, border: "3px solid #3a2a30" }} />
          ))}
        </div>
        <div
          className="flex items-center"
          style={{
            background: "#FFF6EC",
            border: `4px solid ${PINK}`,
            borderTop: "none",
            borderRadius: "0 0 14px 14px",
            padding: "26px 28px",
            gap: 20,
          }}
        >
          <div
            className="flex items-center justify-center"
            style={{ width: 78, height: 78, borderRadius: 39, background: "#FDE3EE", border: `4px solid ${PINK}`, flexShrink: 0 }}
          >
            <User size={46} color={PINK} strokeWidth={2.6} />
          </div>
          <div
            style={{
              flex: 1,
              background: "#fff",
              border: `4px solid ${PINK}`,
              borderRadius: 28,
              padding: "16px 26px",
              fontFamily,
              fontWeight: 700,
              fontSize: 36,
              lineHeight: 1.3,
              color: "#2B2226",
            }}
          >
            {text.slice(0, chars)}
            {/* The untyped rest keeps the bubble at its final size from the first frame. */}
            <span style={{ opacity: 0 }}>{text.slice(chars)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
