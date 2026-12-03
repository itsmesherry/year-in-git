import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { C, DISPLAY, Label, Odometer, SANS, prog, shake } from "../lib";
import type { Wrapped } from "../data";

const MERGE =
  "M5.45 5.154A4.25 4.25 0 0 0 9.25 7.5h1.378a2.251 2.251 0 1 1 0 1.5H9.25A5.734 5.734 0 0 1 5 7.123v3.505a2.25 2.25 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.95-.218ZM4.25 13.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm8.5-4.5a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM5 3.25a.75.75 0 1 0 0 .005V3.25Z";

const COLS = 24;
const ROWS = 14;
const CELL = 1920 / COLS;

export const Prs: React.FC<{ d: Wrapped }> = ({ d }) => {
  const f = useCurrentFrame();
  const tiles = Math.min(d.mergedPRs, COLS * ROWS);
  // Fill the wall in random order, faster as it goes.
  const order = Array.from({ length: COLS * ROWS }, (_, i) => i).sort((a, b) => random(`o${a}`) - random(`o${b}`));
  const shown = Math.floor(tiles * Math.min(1, Math.pow(Math.max(0, f - 4) / 50, 1.6)));
  const lit = new Set(order.slice(0, shown));
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      {Array.from({ length: COLS * ROWS }, (_, i) => (
        <svg
          key={i}
          viewBox="0 0 16 16"
          width={CELL * 0.5}
          height={CELL * 0.5}
          style={{ position: "absolute", left: (i % COLS) * CELL + CELL * 0.25, top: 70 + Math.floor(i / COLS) * (1010 / ROWS) + 1010 / ROWS / 2 - CELL * 0.25 }}
        >
          <path d={MERGE} fill={lit.has(i) ? C.purple : "#161b22"} />
        </svg>
      ))}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: shake(f, 56, 16) }}>
        <div
          style={{
            background: C.bg,
            padding: "50px 110px 60px",
            borderRadius: 40,
            boxShadow: `0 0 0 3px ${C.purple}, 0 0 120px rgba(137,87,229,0.55)`,
            textAlign: "center",
            color: "#fff",
            transform: `scale(${0.85 + 0.15 * prog(f, 0, 14)})`,
          }}
        >
          <Label delay={2} color="#c7a6ff">
            you shipped
          </Label>
          <Odometer value={d.mergedPRs} delay={6} style={{ fontFamily: DISPLAY, fontSize: 300, marginTop: 18 }} />
          <div style={{ fontFamily: DISPLAY, fontSize: 96, lineHeight: 1, marginTop: 6, color: C.purple }}>PULL REQUEST{d.mergedPRs === 1 ? "" : "S"} MERGED</div>
          <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 38, color: "#c7a6ff", marginTop: 18, opacity: prog(f, 60, 70) }}>
            {d.mergedPRs >= 100 ? "Ship it. Ship it again." : "Every merge counts."}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
