import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { fontFamily } from "../../fonts";

const MARK: React.CSSProperties = {
  position: "absolute",
  fontFamily: "Georgia, serif",
  fontWeight: 900,
  fontSize: 120,
  lineHeight: 1,
  color: "#111",
};

// Her line: small white box with oversized quote marks, popping in when it is spoken.
export const QuoteBox: React.FC<{ text: string; startFrame: number; top: number }> = ({ text, startFrame, top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - startFrame;
  if (local < 0) return null;
  const s = spring({ frame: local, fps, config: { damping: 12, mass: 0.6 } });

  return (
    <div className="absolute left-0 right-0 flex justify-center" style={{ top }}>
      <div
        style={{
          position: "relative",
          maxWidth: 720,
          background: "#fff",
          borderRadius: 10,
          padding: "30px 46px",
          boxShadow: "0 14px 30px rgba(0,0,0,0.35)",
          transform: `scale(${0.4 + 0.6 * s})`,
          opacity: Math.min(1, s * 1.5),
        }}
      >
        <span style={{ ...MARK, left: -16, top: -44 }}>“</span>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 42, lineHeight: 1.3, color: "#111", textAlign: "center" }}>
          {text}
        </div>
        <span style={{ ...MARK, right: -16, bottom: -92 }}>”</span>
      </div>
    </div>
  );
};
