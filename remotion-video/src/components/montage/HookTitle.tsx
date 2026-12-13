import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { condensedFont } from "../../fonts";
import { Outlined } from "./text";

// Opening headline over the first clip: yellow condensed capitals, the highlight in red.
export const HookTitle: React.FC<{ title: string; highlight: string; top: number }> = ({ title, highlight, top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 11, mass: 0.7 } });

  const at = highlight ? title.indexOf(highlight) : -1;
  const parts =
    at >= 0
      ? [title.slice(0, at), highlight, title.slice(at + highlight.length)]
      : [title, "", ""];

  return (
    <div
      className="absolute flex justify-center text-center"
      style={{ top, left: 60, right: 60, transform: `scale(${0.55 + 0.45 * s}) rotate(${(1 - s) * -6}deg)`, opacity: s }}
    >
      <div style={{ filter: "drop-shadow(0 8px 14px rgba(0,0,0,0.5))" }}>
        <Outlined
          fill="#FFE33B"
          stroke="#141414"
          strokeWidth={8}
          highlight="#FF2E2E"
          style={{
            fontFamily: condensedFont,
            fontWeight: 700,
            fontSize: 94,
            lineHeight: 1.1,
            textTransform: "uppercase",
            letterSpacing: 1,
          }}
        >
          {parts[0]}
          <span style={{ color: "var(--hl)" }}>{parts[1]}</span>
          {parts[2]}
        </Outlined>
      </div>
    </div>
  );
};
