import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { DISPLAY, Label, MONO, Reveal, SANS, prog, usePop } from "../lib";
import type { Wrapped } from "../data";

const CREAM = "#f4efe4";
const INK = "#121212";

export const Langs: React.FC<{ d: Wrapped }> = ({ d }) => {
  const f = useCurrentFrame();
  const langs = d.languages.length ? d.languages : [{ name: "Mystery", color: "#888", commits: 1, share: 1 }];
  const top = langs[0];
  const maxShare = top.share;
  return (
    <AbsoluteFill style={{ background: CREAM, color: INK, padding: "110px 130px" }}>
      <Label delay={2} color="#6b6457">
        your stack
      </Label>
      <div style={{ fontFamily: DISPLAY, fontSize: top.name.length > 16 ? 96 : 130, lineHeight: 1.05, marginTop: 12, display: "flex", gap: 30, whiteSpace: "nowrap" }}>
        <Reveal text="FLUENT IN" delay={4} />
        <span style={{ color: top.color === "#8b949e" ? INK : top.color, display: "inline-block", transform: `scale(${0.6 + 0.4 * usePop(16)})`, transformOrigin: "left bottom" }}>
          {top.name.toUpperCase()}
        </span>
      </div>
      <div style={{ marginTop: 56, display: "flex", flexDirection: "column", gap: 26 }}>
        {langs.map((l, i) => (
          <Bar key={l.name} name={l.name} color={l.color} share={l.share} width={(l.share / maxShare) * 1180} delay={24 + i * 7} />
        ))}
      </div>
      <div style={{ position: "absolute", bottom: 90, left: 130, fontFamily: SANS, fontWeight: 500, fontSize: 34, color: "#6b6457", opacity: prog(f, 70, 80) }}>
        by commits, across {d.repoCount} repos
      </div>
    </AbsoluteFill>
  );
};

const Bar: React.FC<{ name: string; color: string; share: number; width: number; delay: number }> = ({ name, color, share, width, delay }) => {
  const p = usePop(delay, 16, 120);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 30, height: 84 }}>
      <div style={{ width: 300, fontFamily: SANS, fontWeight: 700, fontSize: 44, textAlign: "right", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", opacity: Math.min(1, p * 2) }}>{name}</div>
      <div style={{ width: Math.max(16, width * p), height: 72, background: color, borderRadius: 14 }} />
      <div style={{ fontFamily: MONO, fontSize: 40, opacity: Math.min(1, p * 2) }}>{Math.round(share * 100 * Math.min(1, p))}%</div>
    </div>
  );
};
