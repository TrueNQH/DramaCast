import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { roundedFont } from "../../fonts";
import { Subtitle } from "../../types/schema";
import { Outlined } from "./text";

// Longer silences than this hide the caption instead of holding the last word.
const HOLD_MS = 650;

// One spoken word at a time, pink with a white outline, popping in on each word.
export const WordCaption: React.FC<{ subtitles: Subtitle[]; top: number }> = ({ subtitles, top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ms = (frame / fps) * 1000;

  let idx = -1;
  for (let i = 0; i < subtitles.length && subtitles[i].startMs <= ms; i++) idx = i;
  if (idx < 0) return null;
  const word = subtitles[idx];
  const next = subtitles[idx + 1];
  if (ms > word.endMs + HOLD_MS && (!next || ms < next.startMs)) return null;

  const local = frame - Math.round((word.startMs / 1000) * fps);
  const scale = interpolate(local, [0, 3, 6], [0.72, 1.12, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <div className="absolute left-0 right-0 flex justify-center" style={{ top }}>
      <div style={{ transform: `scale(${scale})`, filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.35))" }}>
        <Outlined
          fill="#FF4F98"
          stroke="#FFFFFF"
          strokeWidth={9}
          style={{ fontFamily: roundedFont, fontWeight: 800, fontSize: 104, lineHeight: 1.25, whiteSpace: "nowrap" }}
        >
          {word.text}
        </Outlined>
      </div>
    </div>
  );
};
