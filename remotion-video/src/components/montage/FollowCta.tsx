import { Pointer, UserCheck, UserPlus } from "lucide-react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { fontFamily } from "../../fonts";

const BLUE = "#1D8CF0";

// Closing scene: a follow button that a hand cursor clicks, turning it into "Đã theo dõi".
export const FollowCta: React.FC<{ brandName: string; top: number; durationInFrames: number }> = ({
  brandName,
  top,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const clickAt = Math.min(Math.round(durationInFrames * 0.4), 45);
  const clicked = frame >= clickAt;

  const enter = spring({ frame, fps, config: { damping: 12 } });
  const press = interpolate(frame, [clickAt - 2, clickAt + 2, clickAt + 9], [1, 0.88, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const travel = interpolate(frame, [6, clickAt - 3], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const Icon = clicked ? UserCheck : UserPlus;

  return (
    <div className="absolute left-0 right-0 flex flex-col items-center" style={{ top }}>
      <div style={{ position: "relative", transform: `scale(${(0.5 + 0.5 * enter) * press})`, opacity: enter }}>
        <div
          className="flex items-center"
          style={{
            gap: 16,
            padding: "22px 40px",
            borderRadius: 18,
            background: clicked ? "#EAF4FF" : "#fff",
            boxShadow: "0 14px 34px rgba(0,0,0,0.4)",
            fontFamily,
            fontWeight: 800,
            fontSize: 50,
            color: BLUE,
          }}
        >
          <Icon size={56} color={BLUE} strokeWidth={2.6} />
          {clicked ? "Đã theo dõi" : "Theo dõi"}
        </div>
        <div
          style={{
            position: "absolute",
            left: "55%",
            top: "45%",
            transform: `translate(${(1 - travel) * 320}px, ${(1 - travel) * 420}px) scale(${press})`,
            filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.45))",
          }}
        >
          <Pointer size={110} color="#111" fill="#fff" strokeWidth={1.6} />
        </div>
      </div>
      <div style={{ marginTop: 40, fontFamily, fontWeight: 800, fontSize: 30, letterSpacing: 8, color: "#fff", opacity: 0.75 * enter }}>
        {brandName}
      </div>
    </div>
  );
};
