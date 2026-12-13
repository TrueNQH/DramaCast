import { CSSProperties, ReactNode } from "react";
import { Subtitle } from "../../types/schema";

// Thick outline drawn as a stroked copy behind the fill, so the stroke never eats into the glyphs.
// Children may color parts with `color: var(--hl)`: the fill layer sets it to `highlight`,
// the stroke layer to the stroke color.
export const Outlined: React.FC<{
  children: ReactNode;
  fill: string;
  stroke: string;
  strokeWidth: number;
  highlight?: string;
  style?: CSSProperties;
}> = ({ children, fill, stroke, strokeWidth, highlight = fill, style }) => (
  <span style={{ display: "inline-grid", ...style }}>
    <span
      aria-hidden
      style={{
        gridArea: "1 / 1",
        color: stroke,
        WebkitTextStroke: `${strokeWidth * 2}px ${stroke}`,
        ["--hl" as string]: stroke,
      }}
    >
      {children}
    </span>
    <span style={{ gridArea: "1 / 1", color: fill, ["--hl" as string]: highlight }}>{children}</span>
  </span>
);

const norm = (s: string) => s.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

// When the narration starts saying `line`: its first words matched against the word-level subtitles.
export const lineStartMs = (subtitles: Subtitle[], line: string): number | null => {
  const words = line.split(/\s+/).map(norm).filter(Boolean);
  if (words.length === 0) return null;
  const n = Math.min(3, words.length);
  const heard = subtitles.map((s) => norm(s.text));
  for (let i = 0; i + n <= heard.length; i++) {
    let match = true;
    for (let k = 0; k < n && match; k++) match = heard[i + k] === words[k];
    if (match) return subtitles[i].startMs;
  }
  return null;
};
