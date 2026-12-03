import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { C, DISPLAY, Label, MONO, Reveal, SANS, clamp, prog, usePop } from "../lib";
import { hourLabel, peakHour, persona, type Persona, type Wrapped } from "../data";

const SWEEP = 54; // frames for the hand to go round once
const REVEAL = 67; // persona pops at REVEAL+8 = frame 75, on the beat the soundtrack drops

export const Clock: React.FC<{ d: Wrapped }> = ({ d }) => {
  const f = useCurrentFrame();
  const p = persona(d);
  const max = Math.max(1, ...d.hours);
  const hand = interpolate(f, [4, 4 + SWEEP], [0, 360], clamp);
  const pop = usePop(REVEAL + 8, 10, 200);
  const R0 = 190;
  const R1 = 390;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(1100px 800px at 28% 50%, #1b2560, ${C.navy})`, color: "#fff", overflow: "hidden" }}>
      {Array.from({ length: 70 }, (_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: random(`sx${i}`) * 1920,
            top: random(`sy${i}`) * 1080,
            width: 3,
            height: 3,
            borderRadius: 2,
            background: "#fff",
            opacity: 0.2 + 0.5 * Math.abs(Math.sin(f / 9 + i)),
          }}
        />
      ))}

      {/* 24-hour radial chart */}
      <svg width={900} height={900} viewBox="-450 -450 900 900" style={{ position: "absolute", left: 90, top: 90 }}>
        <circle r={R0 - 14} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={2} />
        {d.hours.map((v, h) => {
          const a = (h / 24) * 360;
          const shown = hand >= a ? prog(f, 4 + (a / 360) * SWEEP, 14 + (a / 360) * SWEEP) : 0;
          const len = 10 + ((R1 - R0) * v * shown) / max;
          const night = h >= 22 || h < 5;
          const rad = ((a - 90) * Math.PI) / 180;
          return (
            <line
              key={h}
              x1={Math.cos(rad) * R0}
              y1={Math.sin(rad) * R0}
              x2={Math.cos(rad) * (R0 + len)}
              y2={Math.sin(rad) * (R0 + len)}
              stroke={night ? "#8fa8ff" : C.yellow}
              strokeWidth={30}
              strokeLinecap="round"
              opacity={0.95}
            />
          );
        })}
        {[0, 6, 12, 18].map((h) => {
          const rad = ((h / 24) * 360 - 90) * (Math.PI / 180);
          return (
            <text key={h} x={Math.cos(rad) * (R0 - 50)} y={Math.sin(rad) * (R0 - 50) + 10} fill="rgba(255,255,255,0.55)" fontFamily={MONO} fontSize={26} textAnchor="middle">
              {h === 0 ? "12A" : h === 12 ? "12P" : h < 12 ? `${h}A` : `${h - 12}P`}
            </text>
          );
        })}
        <line
          x1={0}
          y1={0}
          x2={Math.cos(((hand - 90) * Math.PI) / 180) * (R1 + 20)}
          y2={Math.sin(((hand - 90) * Math.PI) / 180) * (R1 + 20)}
          stroke="#fff"
          strokeWidth={4}
          opacity={interpolate(f, [SWEEP, SWEEP + 10], [1, 0], clamp)}
        />
        <g transform={`scale(${0.6 + 0.4 * pop})`}>
          <Icon kind={p.icon} />
        </g>
      </svg>

      <div style={{ position: "absolute", left: 1040, top: 260, width: 800 }}>
        <Label delay={REVEAL - 6} color="#b9c6ff">
          you&apos;re a
        </Label>
        <div
          style={{
            fontFamily: DISPLAY,
            fontSize: 210,
            lineHeight: 0.95,
            marginTop: 12,
            transform: `scale(${interpolate(pop, [0, 1], [1.6, 1])})`,
            transformOrigin: "left top", // grows down, away from the label
            opacity: Math.min(1, pop * 2),
            textShadow: `0 0 60px ${p.icon === "moon" ? "#5a74ff" : "#ffb02e"}`,
          }}
        >
          {p.title.toUpperCase()}
        </div>
        <Reveal text={p.line} delay={REVEAL + 26} stagger={2} style={{ fontFamily: SANS, fontWeight: 500, fontSize: 44, marginTop: 30, lineHeight: 1.25 }} />
        <div style={{ fontFamily: MONO, fontSize: 30, color: "#b9c6ff", marginTop: 26, opacity: prog(f, REVEAL + 44, REVEAL + 54) }}>
          {d.hours.some((h) => h > 0) ? `peak hour · ${hourLabel(peakHour(d.hours))}` : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Icon: React.FC<{ kind: Persona["icon"] }> = ({ kind }) => {
  if (kind === "moon")
    return (
      <>
        <defs>
          <mask id="moon">
            <rect x={-100} y={-100} width={200} height={200} fill="#fff" />
            <circle cx={34} cy={-26} r={70} fill="#000" />
          </mask>
        </defs>
        <circle r={86} fill="#e8ecff" mask="url(#moon)" />
      </>
    );
  if (kind === "calendar")
    return (
      <g>
        <rect x={-80} y={-70} width={160} height={150} rx={18} fill="#fff" />
        <rect x={-80} y={-70} width={160} height={42} rx={18} fill={C.orange} />
      </g>
    );
  return (
    <g>
      <circle r={64} fill={C.yellow} />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={-6} y={-112} width={12} height={30} rx={6} fill={C.yellow} transform={`rotate(${i * 30})`} />
      ))}
      {kind === "sunset" ? <rect x={-130} y={10} width={260} height={130} fill={C.navy} /> : null}
    </g>
  );
};
