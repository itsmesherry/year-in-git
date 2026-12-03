import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { C, DISPLAY, Odometer, Reveal, SANS, prog, shake } from "../lib";
import type { Wrapped } from "../data";

export const Total: React.FC<{ d: Wrapped }> = ({ d }) => {
  const f = useCurrentFrame();
  const perDay = (d.total / Math.max(1, d.daysSoFar)).toFixed(1);
  return (
    <AbsoluteFill style={{ background: C.green, color: "#03130a", overflow: "hidden" }}>
      {/* drifting squares */}
      {Array.from({ length: 34 }, (_, i) => {
        const x = random(`x${i}`) * 1920;
        const s = 20 + random(`s${i}`) * 70;
        const speed = 1 + random(`v${i}`) * 3;
        const y = 1100 - ((f * speed + random(`y${i}`) * 1300) % 1300);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: s,
              height: s,
              borderRadius: s * 0.18,
              background: i % 3 ? "#2fbf49" : "#26a641",
              transform: `rotate(${f * (i % 2 ? 0.6 : -0.6)}deg)`,
            }}
          />
        );
      })}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: shake(f, 48, 14) }}>
        <Reveal text="YOU MADE" delay={2} style={{ fontFamily: SANS, fontWeight: 700, fontSize: 72, letterSpacing: "0.08em" }} />
        <Odometer value={d.total} delay={8} style={{ fontFamily: DISPLAY, fontSize: 400, marginTop: 6 }} />
        <Reveal text="CONTRIBUTIONS" delay={44} style={{ fontFamily: DISPLAY, fontSize: 150, lineHeight: 1, marginTop: 36, letterSpacing: "0.02em" }} />
        <div
          style={{
            fontFamily: SANS,
            fontWeight: 500,
            fontSize: 46,
            marginTop: 34,
            opacity: prog(f, 72, 82),
            background: "#03130a",
            color: C.green,
            padding: "10px 26px",
            borderRadius: 999,
            transform: `scale(${0.9 + 0.1 * prog(f, 72, 82)})`,
          }}
        >
          That&apos;s {perDay} a day, on average, all year.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
