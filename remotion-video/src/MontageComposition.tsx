import { AbsoluteFill, Audio, interpolate, Series, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { fontFamily } from "./fonts";
import { BackgroundMusic } from "./components/BackgroundMusic";
import { BrollMedia } from "./components/news/BrollMedia";
import { ChatWindow } from "./components/montage/ChatWindow";
import { FollowCta } from "./components/montage/FollowCta";
import { HookTitle } from "./components/montage/HookTitle";
import { QuoteBox } from "./components/montage/QuoteBox";
import { TagPops } from "./components/montage/TagPops";
import { lineStartMs } from "./components/montage/text";
import { WordCaption } from "./components/montage/WordCaption";
import { Segment, VideoProps } from "./types/schema";

// Layout (1080x1920): full-screen stock clip; hook / CTA in the middle; her quote box above
// his chat window; the one-word caption below both.
const HOOK_TOP = 640;
const CTA_TOP = 760;
const QUOTE_TOP = 1000;
const QUOTE_TOP_WITH_REPLY = 760;
const CHAT_TOP = 1060;
const CAPTION_TOP = 1430;
const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// "montage" template (dating-coach listicle reels): a stock clip per sentence, hard cuts,
// a light-leak flash + punch-in on each new list item.
export const MontageComposition: React.FC<VideoProps> = ({
  topicTitle,
  topicHighlight,
  brandName,
  bgmAudioFile,
  bgmVolume,
  segments,
}) => (
  <AbsoluteFill style={{ fontFamily, background: "#000" }}>
    <BackgroundMusic file={bgmAudioFile} volume={bgmVolume} />
    <Series>
      {segments.map((segment) => (
        <Series.Sequence key={segment.id} durationInFrames={segment.durationInFrames}>
          <Scene segment={segment} topicTitle={topicTitle} topicHighlight={topicHighlight} brandName={brandName} />
        </Series.Sequence>
      ))}
    </Series>
  </AbsoluteFill>
);

const Scene: React.FC<{ segment: Segment; topicTitle: string; topicHighlight: string; brandName: string }> = ({
  segment,
  topicTitle,
  topicHighlight,
  brandName,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const overlay = segment.overlay;
  const beat = overlay?.beat ?? "normal";
  const accent = beat === "point" || beat === "hook";
  const punch = accent ? interpolate(frame, [0, 10], [1.18, 1], CLAMP) : interpolate(frame, [0, 5], [1.05, 1], CLAMP);
  // Lines pop when the narration reaches them; if they cannot be found, shortly after the cut.
  const startOf = (line: string, fallbackMs: number) =>
    Math.round(((lineStartMs(segment.subtitles, line) ?? fallbackMs) / 1000) * fps);

  return (
    <AbsoluteFill>
      {segment.audioFile ? <Audio src={staticFile(segment.audioFile)} volume={1.0} /> : null}

      <AbsoluteFill style={{ transform: `scale(${punch})` }}>
        <BrollMedia segment={segment} />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.38) 100%)",
        }}
      />
      {accent ? <LightLeak /> : null}

      {beat === "hook" ? <HookTitle title={topicTitle} highlight={topicHighlight} top={HOOK_TOP} /> : null}
      {beat === "cta" ? <FollowCta brandName={brandName} top={CTA_TOP} durationInFrames={segment.durationInFrames} /> : null}
      {overlay?.tags.length ? <TagPops tags={overlay.tags} subtitles={segment.subtitles} /> : null}
      {overlay?.quote ? (
        <QuoteBox
          text={overlay.quote}
          startFrame={startOf(overlay.quote, 250)}
          top={overlay.reply ? QUOTE_TOP_WITH_REPLY : QUOTE_TOP}
        />
      ) : null}
      {overlay?.reply ? <ChatWindow text={overlay.reply} startFrame={startOf(overlay.reply, 400)} top={CHAT_TOP} /> : null}

      <WordCaption subtitles={segment.subtitles} top={CAPTION_TOP} />
    </AbsoluteFill>
  );
};

// Warm flash over the cut, like the light-leak transitions in the reference reels.
const LightLeak: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 2, 10], [0, 0.95, 0], CLAMP);
  if (opacity <= 0) return null;
  return (
    <AbsoluteFill
      style={{
        opacity,
        mixBlendMode: "screen",
        background:
          "radial-gradient(ellipse at 62% 38%, rgba(255,252,240,1) 0%, rgba(255,190,90,0.9) 30%, rgba(255,110,20,0.55) 55%, rgba(255,80,0,0) 80%)",
      }}
    />
  );
};
