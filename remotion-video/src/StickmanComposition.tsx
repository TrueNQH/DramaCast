import { AbsoluteFill, Audio, Series, staticFile } from "remotion";
import { fontFamily } from "./fonts";
import { BackgroundMusic } from "./components/BackgroundMusic";
import { Bubble, Caption, ChatPhone, CtaPanel, HookCard, PointBanner, Sticker, TipCard } from "./components/stickman/Overlays";
import { GROUND, SettingBackground } from "./components/stickman/Settings";
import { FIGURE_HEIGHT, Stickman } from "./components/stickman/Stickman";
import { handFont, INK } from "./components/stickman/palette";
import { Scene, Segment, VideoProps } from "./types/schema";

const BOY_X = 320;
const GIRL_X = 760;

const fallbackScene = (segment: Segment): Scene => ({
  kind: "signal",
  point: 0,
  pointCount: 5,
  pointTitle: "",
  setting: "paper",
  boy: { pose: "stand", mood: "neutral" },
  girl: { pose: "stand", mood: "neutral" },
  bubble: null,
  chat: [],
  sticker: "",
  tip: segment.subtitles.length ? "" : segment.cardContent,
});

const Shot: React.FC<{ segment: Segment; prev: Scene | null; props: VideoProps }> = ({ segment, prev, props }) => {
  const scene = segment.scene ?? fallbackScene(segment);
  // Characters walk in when the location changes; within one location the cut keeps them in place.
  const newPlace = !prev || prev.setting !== scene.setting;
  const enteredBefore = (who: "boy" | "girl") => !newPlace && Boolean(prev?.[who]);
  const freshPoint = !prev || prev.point !== scene.point;

  let info: React.ReactNode = null;
  if (scene.kind === "hook") {
    info = <HookCard title={props.topicTitle} highlight={props.topicHighlight} brand={props.brandName} />;
  } else if (scene.kind === "cta") {
    info = <CtaPanel question={scene.tip || "Bạn chọn câu số mấy?"} count={scene.pointCount} durationInFrames={segment.durationInFrames} />;
  } else if (scene.chat.length) {
    info = <ChatPhone chat={scene.chat} durationInFrames={segment.durationInFrames} />;
  } else if (scene.tip) {
    info = <TipCard text={scene.tip} label={scene.point ? "NÊN LÀM" : "NHỚ NHÉ"} />;
  }
  // The CTA card is tall; characters shrink there to keep their faces clear of it.
  const scale = scene.kind === "cta" ? 0.85 : 1.15;
  const headTop = GROUND - FIGURE_HEIGHT * scale;

  return (
    <AbsoluteFill>
      <SettingBackground setting={scene.setting} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        {scene.boy ? (
          <Stickman who="boy" actor={scene.boy} x={BOY_X} ground={GROUND} scale={scale} facing={1} enterFrom={enteredBefore("boy") ? 0 : -1} seed={0.3} />
        ) : null}
        {scene.girl ? (
          <Stickman who="girl" actor={scene.girl} x={GIRL_X} ground={GROUND} scale={scale} facing={-1} enterFrom={enteredBefore("girl") ? 0 : 1} seed={1.7} />
        ) : null}
      </svg>
      <PointBanner scene={scene} fresh={freshPoint} />
      {info}
      {scene.bubble && !scene.chat.length && scene.kind !== "cta" ? <Bubble line={scene.bubble} bottomY={headTop - 34} delay={scene.tip ? 22 : 8} /> : null}
      {scene.sticker ? <Sticker text={scene.sticker} /> : null}
      <Caption subtitles={segment.subtitles} />
    </AbsoluteFill>
  );
};

// "stickman" template: B2-style hand-drawn stickman listicle (CÂU 1/5 ... 5/5) with a boy and a girl.
export const StickmanComposition: React.FC<VideoProps> = (props) => (
  <AbsoluteFill style={{ fontFamily, backgroundColor: "#EFE9DC" }}>
    <BackgroundMusic file={props.bgmAudioFile} volume={props.bgmVolume} />
    <Series>
      {props.segments.map((segment, i) => (
        <Series.Sequence key={segment.id} durationInFrames={segment.durationInFrames}>
          {segment.audioFile ? <Audio src={staticFile(segment.audioFile)} volume={1.0} /> : null}
          <Shot segment={segment} prev={i > 0 ? props.segments[i - 1].scene ?? null : null} props={props} />
        </Series.Sequence>
      ))}
    </Series>
    <div
      style={{
        position: "absolute",
        top: 1640,
        left: 0,
        right: 0,
        textAlign: "center",
        fontFamily: handFont,
        fontSize: 40,
        letterSpacing: 6,
        color: INK,
        opacity: 0.45,
      }}
    >
      {props.brandName}
    </div>
  </AbsoluteFill>
);
