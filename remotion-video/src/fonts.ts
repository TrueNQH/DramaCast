import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { loadFont as loadBaloo } from "@remotion/google-fonts/Baloo2";
import { loadFont as loadOswald } from "@remotion/google-fonts/Oswald";

export const { fontFamily } = loadFont("normal", {
  weights: ["400", "600", "700", "800"],
  subsets: ["vietnamese", "latin"],
});

// "montage": rounded one-word captions and the condensed hook headline.
export const { fontFamily: roundedFont } = loadBaloo("normal", {
  weights: ["800"],
  subsets: ["vietnamese", "latin"],
});
export const { fontFamily: condensedFont } = loadOswald("normal", {
  weights: ["700"],
  subsets: ["vietnamese", "latin"],
});
