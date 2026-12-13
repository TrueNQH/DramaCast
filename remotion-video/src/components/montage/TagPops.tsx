import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { condensedFont } from "../../fonts";
import { Subtitle } from "../../types/schema";
import { lineStartMs, Outlined } from "./text";

const SLOTS = [
  { left: 110, top: 860, rotate: -13, fill: "#FFE33B", stroke: "#141414" },
  { left: 470, top: 990, rotate: -8, fill: "#FF3B3B", stroke: "#FFFFFF" },
];

// Tilted reaction words ("Nhạt nhẽo?") stamped over the clip, staggered.
export const TagPops: React.FC<{ tags: string[]; subtitles: Subtitle[] }> = ({ tags, subtitles }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <>
      {tags.slice(0, SLOTS.length).map((tag, i) => {
        const slot = SLOTS[i];
        // Pop when the word is spoken, else one after another from the start of the scene.
        const ms = lineStartMs(subtitles, tag) ?? 350 + i * 700;
        const local = frame - Math.round((ms / 1000) * fps);
        if (local < 0) return null;
        const s = spring({ frame: local, fps, config: { damping: 9, mass: 0.5 } });
        return (
          <div
            key={tag}
            className="absolute"
            style={{
              left: slot.left,
              top: slot.top,
              transform: `rotate(${slot.rotate}deg) scale(${1.6 - 0.6 * s})`,
              opacity: Math.min(1, s * 2),
              filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.45))",
            }}
          >
            <Outlined
              fill={slot.fill}
              stroke={slot.stroke}
              strokeWidth={6}
              style={{ fontFamily: condensedFont, fontWeight: 700, fontSize: 76, whiteSpace: "nowrap" }}
            >
              {tag}
            </Outlined>
          </div>
        );
      })}
    </>
  );
};
