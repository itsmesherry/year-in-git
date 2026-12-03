import React from "react";
import { AbsoluteFill, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming, type TransitionPresentation, type TransitionPresentationComponentProps } from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import { C, SCENES, TRANSITION, clamp } from "./lib";
import type { Wrapped } from "./data";
import { Intro } from "./scenes/Intro";
import { Total } from "./scenes/Total";
import { Skyline } from "./scenes/Skyline";
import { Streak } from "./scenes/Streak";
import { Clock } from "./scenes/Clock";
import { Langs } from "./scenes/Langs";
import { Prs } from "./scenes/Prs";
import { Outro } from "./scenes/Outro";

const SCENE: Record<string, React.FC<{ d: Wrapped }>> = {
  intro: Intro,
  total: Total,
  skyline: Skyline,
  streak: Streak,
  clock: Clock,
  langs: Langs,
  prs: Prs,
  outro: Outro,
};

/** Entering scene grows out of a circle in the middle of the frame. */
const Circle: React.FC<TransitionPresentationComponentProps<Record<string, never>>> = ({ children, presentationDirection, presentationProgress }) => {
  if (presentationDirection === "exiting") return <AbsoluteFill>{children}</AbsoluteFill>;
  const r = interpolate(presentationProgress, [0, 1], [0, 120]);
  return <AbsoluteFill style={{ clipPath: `circle(${r}% at 50% 50%)` }}>{children}</AbsoluteFill>;
};

/** Exiting scene punches toward the camera while the next one lands. */
const Punch: React.FC<TransitionPresentationComponentProps<Record<string, never>>> = ({ children, presentationDirection, presentationProgress }) => {
  const p = presentationProgress;
  if (presentationDirection === "exiting")
    return <AbsoluteFill style={{ transform: `scale(${1 + p * 0.5})`, opacity: 1 - p }}>{children}</AbsoluteFill>;
  return <AbsoluteFill style={{ transform: `scale(${1.25 - 0.25 * p})`, opacity: p }}>{children}</AbsoluteFill>;
};

const circle = () => ({ component: Circle, props: {} });
const punch = () => ({ component: Punch, props: {} });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const LINKS: TransitionPresentation<any>[] = [circle(), punch(), slide({ direction: "from-right" }), circle(), slide({ direction: "from-bottom" }), punch(), circle()];

export const Video: React.FC<{ d: Wrapped }> = ({ d }) => (
  <AbsoluteFill style={{ background: C.bg }}>
    <TransitionSeries>
      {SCENES.flatMap(([name, frames], i) => {
        const Scene = SCENE[name];
        const seq = (
          <TransitionSeries.Sequence key={name} name={name} durationInFrames={frames}>
            <Scene d={d} />
          </TransitionSeries.Sequence>
        );
        return i === 0
          ? [seq]
          : [
              <TransitionSeries.Transition
                key={`t-${name}`}
                presentation={LINKS[(i - 1) % LINKS.length]}
                timing={linearTiming({ durationInFrames: TRANSITION })}
              />,
              seq,
            ];
      })}
    </TransitionSeries>
    <Progress />
    {/* With your own track, soundtrack.wav holds only the hits and whooshes. */}
    {d.music ? <Audio src={staticFile(d.music)} volume={0.85} /> : null}
    <Audio src={staticFile("soundtrack.wav")} />
  </AbsoluteFill>
);

/** Story-style segmented progress bar across the top. */
// Scenes on a light background get a dark bar.
const LIGHT_SCENES = new Set(["total", "langs"]);

const Progress: React.FC = () => {
  const f = useCurrentFrame();
  const starts = SCENES.map((_, i) => SCENES.slice(0, i).reduce((a, [, d]) => a + d - TRANSITION, 0));
  // Switch colour halfway through the transition, when the new scene covers the bar.
  const current = SCENES[Math.max(0, starts.filter((s) => f >= s + TRANSITION / 2).length - 1)][0];
  const ink = LIGHT_SCENES.has(current) ? "0,0,0" : "255,255,255";
  return (
    <div style={{ position: "absolute", top: 34, left: 60, right: 60, display: "flex", gap: 10 }}>
      {SCENES.map(([name, frames], i) => {
        const len = i === SCENES.length - 1 ? frames : frames - TRANSITION;
        const p = interpolate(f, [starts[i], starts[i] + len], [0, 1], clamp);
        return (
          <div key={name} style={{ flex: 1, height: 6, borderRadius: 3, background: `rgba(${ink},0.25)`, overflow: "hidden" }}>
            <div style={{ width: `${p * 100}%`, height: "100%", background: `rgb(${ink})` }} />
          </div>
        );
      })}
    </div>
  );
};
