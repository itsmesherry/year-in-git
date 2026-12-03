import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadAnton } from "@remotion/google-fonts/Anton";
import { loadFont as loadGrotesk } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import timeline from "./timeline.json";

export const DISPLAY = loadAnton("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;
export const SANS = loadGrotesk("normal", { weights: ["500", "700"], subsets: ["latin"] }).fontFamily;
export const MONO = loadMono("normal", { weights: ["400", "700"], subsets: ["latin"] }).fontFamily;

export const W = 1920;
export const H = 1080;
export const FPS = timeline.fps;
export const BEAT = timeline.beat;
// Overlap between scenes, in frames (not a CSS transition).
export const TRANSITION = timeline["transition"];
export const SCENES = timeline.scenes as [string, number][];
export const TOTAL_FRAMES =
  SCENES.reduce((a, [, d]) => a + d, 0) - TRANSITION * (SCENES.length - 1);

export const C = {
  bg: "#07080a",
  ink: "#f2f5f3",
  dim: "#7d8590",
  green: "#39d353",
  greens: ["#161b22", "#0e4429", "#006d32", "#26a641", "#39d353"],
  purple: "#8957e5",
  orange: "#ff7a1a",
  navy: "#0b1026",
  yellow: "#ffd23f",
};

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const prog = (f: number, a: number, b: number, easing = Easing.out(Easing.cubic)) =>
  interpolate(f, [a, b], [0, 1], { ...clamp, easing });

/** Bouncy 0→1 that starts at `delay` frames. */
export const usePop = (delay: number, damping = 11, stiffness = 180) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: f - delay, fps, config: { damping, stiffness, mass: 0.8 } });
};

/** Shake that decays after a hit at `at`. */
export const shake = (f: number, at: number, amp = 18, len = 12) => {
  const t = f - at;
  if (t < 0 || t > len) return "translate(0px,0px)";
  const k = amp * (1 - t / len);
  return `translate(${Math.sin(t * 9.1) * k}px, ${Math.cos(t * 7.3) * k}px)`;
};

export const level = (v: number) => (v === 0 ? 0 : v < 4 ? 1 : v < 10 ? 2 : v < 20 ? 3 : 4);

export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/** Text that slides up out of a mask, one word at a time. */
export const Reveal: React.FC<{
  text: string;
  delay: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({ text, delay, stagger = 3, style }) => {
  const f = useCurrentFrame();
  return (
    <span style={{ display: "inline-flex", flexWrap: "wrap", gap: "0 0.25em", ...style }}>
      {text.split(" ").map((w, i) => {
        const p = prog(f, delay + i * stagger, delay + i * stagger + 10, Easing.out(Easing.exp));
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: "0.08em" }}>
            <span style={{ display: "inline-block", transform: `translateY(${(1 - p) * 110}%)` }}>{w}</span>
          </span>
        );
      })}
    </span>
  );
};

// Drum pitch: digits sit further apart than the 1em window, so a neighbour never shows more than a sliver.
const STEP = 1.4;
const EDGE_FADE = "linear-gradient(transparent 0%, #000 12%, #000 88%, transparent 100%)";

/** Slot-machine digits that roll into place, left to right. */
export const Odometer: React.FC<{ value: number; delay: number; style?: React.CSSProperties }> = ({
  value,
  delay,
  style,
}) => {
  const f = useCurrentFrame();
  const chars = fmt(value).split("");
  let digitIndex = 0;
  return (
    // Each cell is as wide as its final digit, so the settled number keeps the
    // font's own spacing; the comma gets room below so it can't hit the next line.
    <span style={{ display: "inline-flex", alignItems: "flex-start", lineHeight: 1, ...style }}>
      {chars.map((ch, i) => {
        if (ch === ",") return <span key={i} style={{ marginRight: "0.03em" }}>,</span>;
        const d = Number(ch);
        const di = digitIndex++;
        const spins = 2 + (chars.length - i) * 0.6; // rightmost digits spin longest
        const p = prog(f, delay + di * 3, delay + di * 3 + 24 + spins * 4, Easing.out(Easing.cubic));
        const pos = (1 - p) * spins * 10 + d; // in digit units, wraps through 0-9
        const shown = ((pos % 10) + 10) % 10;
        return (
          // Edges fade like a slot window, so neighbouring digits never bleed into the lines above and below.
          <span key={i} style={{ display: "inline-block", height: "1em", overflow: "hidden", position: "relative", marginRight: "0.03em", maskImage: EDGE_FADE, WebkitMaskImage: EDGE_FADE }}>
            <span style={{ visibility: "hidden" }}>{d}</span>
            <span style={{ position: "absolute", left: "50%", top: 0, transform: `translate(-50%, ${-(shown * STEP + (STEP - 1) / 2)}em)` }}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n, k) => (
                <span key={k} style={{ display: "block", height: `${STEP}em`, paddingTop: `${(STEP - 1) / 2}em`, boxSizing: "border-box", textAlign: "center" }}>
                  {n}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
};

export const Label: React.FC<{ children: React.ReactNode; delay: number; color?: string }> = ({
  children,
  delay,
  color = C.dim,
}) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        fontFamily: MONO,
        fontSize: 30,
        letterSpacing: "0.2em",
        textTransform: "uppercase",
        color,
        opacity: prog(f, delay, delay + 8),
        transform: `translateY(${(1 - prog(f, delay, delay + 10)) * 14}px)`,
      }}
    >
      {children}
    </div>
  );
};
