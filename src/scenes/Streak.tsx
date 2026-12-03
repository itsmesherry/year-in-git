import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, DISPLAY, Label, Odometer, SANS, clamp, prog, shake } from "../lib";
import type { Wrapped } from "../data";

export const FUSE_START = 34;
export const FUSE_STEP = 2;

export const Streak: React.FC<{ d: Wrapped }> = ({ d }) => {
  const f = useCurrentFrame();
  const n = Math.min(d.longestStreak, 60);
  const gap = 10;
  const cell = Math.min(56, (1600 - gap * (n - 1)) / Math.max(1, n));
  const done = FUSE_START + n * FUSE_STEP;
  const line =
    d.longestStreak >= 7 ? "Not a single day off. Weekends included." : "Small streak, big energy. 2027 is yours.";
  return (
    <AbsoluteFill style={{ background: C.purple, color: "#fff", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: 110 }}>
        <Label delay={2} color="#e2d4ff">
          longest streak
        </Label>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 30, transform: shake(f, done, 16), marginTop: 0 }}>
        <Odometer value={d.longestStreak} delay={6} style={{ fontFamily: DISPLAY, fontSize: 460 }} />
        <div style={{ fontFamily: DISPLAY, fontSize: 200, lineHeight: 1, paddingBottom: 40, opacity: prog(f, 20, 30) }}>{d.longestStreak === 1 ? "DAY" : "DAYS"}</div>
      </div>
      <div style={{ display: "flex", gap, marginTop: 30 }}>
        {Array.from({ length: n }, (_, i) => {
          const lit = interpolate(f, [FUSE_START + i * FUSE_STEP, FUSE_START + i * FUSE_STEP + 4], [0, 1], clamp);
          return (
            <div
              key={i}
              style={{
                width: cell,
                height: cell,
                borderRadius: cell * 0.2,
                background: lit > 0 ? C.green : "rgba(255,255,255,0.16)",
                transform: `scale(${1 + 0.35 * lit * (1 - lit) * 4})`,
                boxShadow: lit > 0.5 ? `0 0 20px ${C.green}` : "none",
              }}
            />
          );
        })}
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 48, marginTop: 44, opacity: prog(f, done + 4, done + 14) }}>{line}</div>
      <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 36, marginTop: 10, color: "#e2d4ff", opacity: prog(f, done + 12, done + 22) }}>
        {d.activeDays} active days in {d.year}
      </div>
    </AbsoluteFill>
  );
};
