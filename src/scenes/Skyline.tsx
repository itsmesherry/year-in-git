import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig, spring } from "remotion";
import { C, DISPLAY, Label, MONO, Reveal, SANS, clamp, level, prog } from "../lib";
import { shortDate, type Wrapped } from "../data";

const PITCH = 34;
const SIZE = 26;
const MAX_H = 420;

// Darker shades for the side faces so the bars read as solids.
const shadeOf = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.round(((n >> s) & 255) * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

export const Skyline: React.FC<{ d: Wrapped }> = ({ d }) => {
  const f = useCurrentFrame();
  const orbit = interpolate(f, [0, 180], [-24, -9], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const tilt = interpolate(f, [0, 180], [66, 58], clamp);
  const zoom = interpolate(f, [0, 180], [0.86, 0.98], clamp);
  const highlight = 112;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(1200px 700px at 50% 70%, #0d2a17, ${C.bg} 70%)`, overflow: "hidden" }}>
      <City d={d} orbit={orbit} tilt={tilt} zoom={zoom} lift={120} growAt={8} highlightAt={highlight} />

      <div style={{ position: "absolute", left: 110, top: 100 }}>
        <Label delay={2} color={C.green}>
          your year, in 3D
        </Label>
        <Reveal text={`THIS WAS ${d.year}.`} delay={6} style={{ fontFamily: DISPLAY, fontSize: 130, color: C.ink, marginTop: 10, lineHeight: 1 }} />
      </div>

      <div
        style={{
          position: "absolute",
          right: 110,
          bottom: 80,
          textAlign: "right",
          opacity: prog(f, highlight, highlight + 10),
          transform: `translateY(${(1 - prog(f, highlight, highlight + 12)) * 30}px)`,
        }}
      >
        <div style={{ fontFamily: MONO, fontSize: 28, letterSpacing: "0.2em", color: C.yellow }}>TALLEST TOWER</div>
        <div style={{ fontFamily: DISPLAY, fontSize: 120, color: C.ink, lineHeight: 1.05 }}>{shortDate(d.bestDay.date).toUpperCase()}</div>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 46, color: C.yellow }}>{d.bestDay.count} contributions in one day</div>
        <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 38, color: C.dim, marginTop: 6, opacity: prog(f, highlight + 22, highlight + 32) }}>
          what happened?
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The year as a 3D city: one tower per day. Camera angles come from the caller. */
export const City: React.FC<{
  d: Wrapped;
  orbit: number;
  tilt: number;
  zoom: number;
  lift: number;
  growAt: number;
  highlightAt: number;
}> = ({ d, orbit, tilt, zoom, lift, growAt, highlightAt }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const offset = new Date(d.firstDate + "T12:00:00Z").getUTCDay();
  const weeks = Math.ceil((d.days.length + offset) / 7);
  const max = Math.max(1, ...d.days);
  const peak = d.days.indexOf(d.bestDay.count);
  const pulse = f >= highlightAt ? 0.5 + 0.5 * Math.sin((f - highlightAt) / 3) : 0;
  return (
    <AbsoluteFill style={{ perspective: 2200, alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            position: "relative",
            width: weeks * PITCH,
            height: 7 * PITCH,
            transformStyle: "preserve-3d",
            transform: `translateY(${lift}px) scale(${zoom}) rotateX(${tilt}deg) rotateZ(${orbit}deg)`,
          }}
        >
          {d.days.map((v, i) => {
            const k = i + offset;
            const wk = Math.floor(k / 7);
            const grow = spring({ frame: f - growAt - wk * 1.5, fps, config: { damping: 14, stiffness: 120 } });
            const h = Math.max(3, (v / max) * MAX_H * grow);
            const isPeak = i === peak && f >= highlightAt;
            const top = isPeak ? C.yellow : C.greens[level(v)];
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: wk * PITCH,
                  top: (k % 7) * PITCH,
                  width: SIZE,
                  height: SIZE,
                  transformStyle: "preserve-3d",
                }}
              >
                {/* front (faces +y, toward the camera) */}
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: SIZE,
                    width: SIZE,
                    height: h,
                    background: shadeOf(top, 0.62),
                    transformOrigin: "top",
                    transform: "rotateX(90deg)",
                  }}
                />
                {/* side (faces +x) */}
                <div
                  style={{
                    position: "absolute",
                    left: SIZE,
                    top: 0,
                    width: h,
                    height: SIZE,
                    background: shadeOf(top, 0.42),
                    transformOrigin: "left",
                    transform: "rotateY(-90deg)",
                  }}
                />
                {/* top */}
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: top,
                    transform: `translateZ(${h}px)`,
                    boxShadow: isPeak ? `0 0 ${30 + pulse * 40}px ${C.yellow}` : v > 0 && level(v) === 4 ? `0 0 14px ${C.green}` : "none",
                  }}
                />
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
  );
};
