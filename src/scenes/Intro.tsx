import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { C, DISPLAY, Label, MONO, clamp, level, prog, shake, usePop } from "../lib";
import type { Wrapped } from "../data";

// Drop lands on beat 4 (frame 60); the soundtrack hits there too.
const SLAMS = [30, 37, 45, 52];
const DROP = 60;

export const Intro: React.FC<{ d: Wrapped }> = ({ d }) => {
  const f = useCurrentFrame();
  const digits = String(d.year).split("");
  const flash = f < DROP ? 0 : interpolate(f, [DROP, DROP + 8], [0.9, 0], clamp);
  const lastSlam = [...SLAMS, DROP].filter((s) => f >= s).pop() ?? -99;
  const zoom = interpolate(f, [DROP, 100], [1, 1.12], clamp);
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <BootGrid d={d} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `${shake(f, lastSlam, f >= DROP ? 26 : 12)} scale(${zoom})` }}>
        <div style={{ position: "absolute", top: 150 }}>
          <Label delay={4} color={C.green}>
            @{d.login} · your year in code
          </Label>
        </div>
        <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: 470, lineHeight: 1, color: f >= DROP ? C.green : C.ink }}>
          {digits.map((ch, i) => (
            <Digit key={i} ch={ch} at={SLAMS[i]} />
          ))}
        </div>
        <Wrapped_ at={DROP} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
    </AbsoluteFill>
  );
};

const Digit: React.FC<{ ch: string; at: number }> = ({ ch, at }) => {
  const f = useCurrentFrame();
  const p = usePop(at, 9, 260);
  if (f < at) return <span style={{ opacity: 0 }}>{ch}</span>;
  return (
    <span style={{ display: "inline-block", transform: `scale(${interpolate(p, [0, 1], [2.6, 1])})`, opacity: Math.min(1, p * 3) }}>
      {ch}
    </span>
  );
};

const Wrapped_: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const p = prog(f, at, at + 14);
  return (
    <div
      style={{
        fontFamily: MONO,
        fontWeight: 700,
        fontSize: 64,
        color: C.ink,
        marginTop: 10,
        letterSpacing: `${interpolate(p, [0, 1], [1.4, 0.55])}em`,
        opacity: p,
        paddingLeft: "0.55em",
      }}
    >
      WRAPPED
    </div>
  );
};

/** The year's contribution grid flickering on behind the title. */
const BootGrid: React.FC<{ d: Wrapped }> = ({ d }) => {
  const f = useCurrentFrame();
  const cell = 34;
  const offset = new Date(d.firstDate + "T12:00:00Z").getUTCDay();
  const fadeOut = interpolate(f, [DROP - 4, DROP + 6], [0.55, 0.16], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: fadeOut }}>
      <div style={{ position: "relative", width: 54 * cell, height: 7 * cell, transform: `rotate(-8deg) scale(${1.25 + f * 0.002})` }}>
        {d.days.map((v, i) => {
          const k = i + offset;
          const on = f > random(`boot-${i}`) * 45;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: Math.floor(k / 7) * cell,
                top: (k % 7) * cell,
                width: cell - 6,
                height: cell - 6,
                borderRadius: 6,
                background: on ? C.greens[level(v)] : "transparent",
              }}
            />
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
