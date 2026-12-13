import { loadFont } from "@remotion/google-fonts/PatrickHand";

// B2 "Colorful Hand-Drawn" look (kaomei/stickman-video-director): matte warm paper, uniform fine ink
// contours, flat muted sage / terracotta / slate props, compact ivory caption labels.
export const PAPER = "#EFE9DC";
export const INK = "#2B2622";
export const IVORY = "#FBF5E8";
export const SAGE = "#8FA876";
export const SAGE_DARK = "#6E8A5B";
export const TERRACOTTA = "#C8734F";
export const SLATE = "#6F8FA6";
export const MUSTARD = "#F2C46D";
export const BLUSH = "#E8A39A";
export const LINE = 6; // ink stroke width at 1080px

// Handwritten face for headings, bubbles and stickers (B2: scene headings use a separate font).
export const { fontFamily: handFont } = loadFont("normal", { weights: ["400"], subsets: ["vietnamese", "latin"] });

export const inkStroke = {
  stroke: INK,
  strokeWidth: LINE,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};
