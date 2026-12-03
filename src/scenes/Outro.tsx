import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { City } from "./Skyline";
import { C, DISPLAY, MONO, Reveal, SANS, clamp, fmt, level, prog, usePop } from "../lib";
import { persona, type Wrapped } from "../data";

export const Outro: React.FC<{ d: Wrapped }> = ({ d }) => {
  const f = useCurrentFrame();
  const p = persona(d);
  const enter = usePop(2, 15, 90);
  const float = Math.sin(f / 22) * 10;
  const tiltY = interpolate(enter, [0, 1], [70, -12]) + Math.sin(f / 30) * 3;
  const url = d.repoUrl ?? "github.com/you/year-in-git";
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <Backdrop d={d} />
      <AbsoluteFill style={{ perspective: 1800 }}>
        <div
          style={{
            position: "absolute",
            left: 170,
            top: 120 + float,
            width: 620,
            height: 840,
            borderRadius: 36,
            background: "linear-gradient(160deg, #151a21, #0b0e12)",
            border: `2px solid ${C.green}`,
            boxShadow: `0 40px 120px rgba(0,0,0,0.6), 0 0 80px rgba(57,211,83,0.25)`,
            transform: `rotateY(${tiltY}deg) rotateX(4deg)`,
            padding: 48,
            color: C.ink,
            fontFamily: SANS,
            overflow: "hidden",
          }}
        >
          {/* sheen */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(115deg, transparent ${30 + (f % 120)}%, rgba(255,255,255,0.12) ${38 + (f % 120)}%, transparent ${46 + (f % 120)}%)`,
            }}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <Img src={d.avatarUrl} style={{ width: 104, height: 104, borderRadius: "50%", border: `3px solid ${C.green}` }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 40, lineHeight: 1.1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.name || d.login}</div>
              <div style={{ fontFamily: MONO, fontSize: 26, color: C.dim, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>@{d.login}</div>
            </div>
          </div>
          <div style={{ fontFamily: DISPLAY, fontSize: 92, lineHeight: 1, marginTop: 36, color: C.green }}>{p.title.toUpperCase()}</div>
          <div style={{ fontFamily: MONO, fontSize: 24, color: C.dim, letterSpacing: "0.2em" }}>{d.year} WRAPPED</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "26px 20px", marginTop: 40 }}>
            {(
              [
                [fmt(d.total), "contributions"],
                [`${d.longestStreak}d`, "longest streak"],
                [fmt(d.mergedPRs), "PRs merged"],
                [d.languages[0]?.name ?? "—", "top language"],
              ] as const
            ).map(([v, k]) => (
              <div key={k} style={{ minWidth: 0 }}>
                <div style={{ fontFamily: DISPLAY, fontSize: v.length > 9 ? 52 : 70, height: 70, lineHeight: "70px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{v}</div>
                <div style={{ fontSize: 24, color: C.dim }}>{k}</div>
              </div>
            ))}
          </div>
          <MiniGrid d={d} />
        </div>
      </AbsoluteFill>

      <div style={{ position: "absolute", left: 980, top: 300, color: C.ink }}>
        <Reveal text="GET YOURS" delay={30} style={{ fontFamily: DISPLAY, fontSize: 210, lineHeight: 1 }} />
        <div
          style={{
            fontFamily: MONO,
            fontSize: 38,
            whiteSpace: "nowrap",
            color: C.green,
            marginTop: 24,
            opacity: prog(f, 44, 54),
            transform: `translateX(${(1 - prog(f, 44, 56)) * -30}px)`,
          }}
        >
          → {url}
        </div>
        <div
          style={{
            fontFamily: MONO,
            fontSize: 32,
            color: C.ink,
            marginTop: 40,
            background: "#161b22",
            border: "1px solid #30363d",
            borderRadius: 14,
            padding: "20px 28px",
            opacity: prog(f, 60, 70),
            display: "inline-block",
          }}
        >
          <span style={{ color: C.dim }}>$ </span>npx year-in-git <span style={{ color: C.yellow }}>your-username</span>
          <span style={{ opacity: Math.floor(f / 12) % 2 ? 0 : 1 }}>▍</span>
        </div>
      </div>
      <AbsoluteFill style={{ background: C.bg, opacity: interpolate(f, [175, 190], [0, 1], clamp) }} />
    </AbsoluteFill>
  );
};

const MiniGrid: React.FC<{ d: Wrapped }> = ({ d }) => {
  const f = useCurrentFrame();
  const offset = new Date(d.firstDate + "T12:00:00Z").getUTCDay();
  const cell = 9.6;
  return (
    <div style={{ position: "relative", height: 7 * cell, marginTop: 46 }}>
      {d.days.map((v, i) => {
        const k = i + offset;
        const wk = Math.floor(k / 7);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: wk * cell,
              top: (k % 7) * cell,
              width: cell - 2,
              height: cell - 2,
              borderRadius: 2,
              background: C.greens[level(v)],
              opacity: prog(f, 10 + wk * 0.6, 16 + wk * 0.6),
            }}
          />
        );
      })}
    </div>
  );
};

/** Behind the card. Pick with the `outroBg` prop. */
const Backdrop: React.FC<{ d: Wrapped }> = ({ d }) => {
  const f = useCurrentFrame();
  const kind = d.outroBg ?? "aurora";
  if (kind === "aurora") {
    // Slow blurred blobs in the person's language colours.
    const colors = [C.green, ...d.languages.slice(0, 3).map((l) => l.color)];
    return (
      <AbsoluteFill style={{ filter: "blur(110px)", opacity: 0.55 }}>
        {colors.map((c, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              width: 760,
              height: 760,
              borderRadius: "50%",
              background: c,
              left: 960 + Math.cos(f / 70 + i * 1.7) * 620 - 380,
              top: 540 + Math.sin(f / 55 + i * 2.3) * 300 - 380,
            }}
          />
        ))}
      </AbsoluteFill>
    );
  }
  if (kind === "city") {
    // The year's city again, slowly orbiting behind everything.
    return (
      <AbsoluteFill style={{ opacity: 0.7 }}>
        <City d={d} orbit={-26 + f * 0.1} tilt={62} zoom={1.0} lift={330} growAt={-200} highlightAt={Infinity} />
        {/* keep the text column readable */}
        <AbsoluteFill style={{ background: `radial-gradient(760px 300px at 74% 36%, ${C.bg}f2 30%, transparent 100%), linear-gradient(180deg, ${C.bg} 0%, transparent 30%)` }} />
      </AbsoluteFill>
    );
  }
  if (kind === "grid") {
    // The whole contribution graph, huge and tilted, with a light sweeping across it.
    const offset = new Date(d.firstDate + "T12:00:00Z").getUTCDay();
    const cell = 44;
    const sweep = ((f * 9) % 3200) - 600;
    return (
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 1600 }}>
        <div style={{ position: "relative", width: 54 * cell, height: 7 * cell, transform: "rotateX(48deg) rotateZ(-14deg) scale(1.5)", opacity: 0.6 }}>
          {d.days.map((v, i) => {
            const k = i + offset;
            const x = Math.floor(k / 7) * cell;
            const lit = Math.max(0, 1 - Math.abs(x - sweep) / 260);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: x,
                  top: (k % 7) * cell,
                  width: cell - 8,
                  height: cell - 8,
                  borderRadius: 8,
                  background: C.greens[level(v)],
                  boxShadow: lit > 0.2 && v > 0 ? `0 0 ${24 * lit}px ${C.green}` : "none",
                  filter: `brightness(${1 + lit * 0.9})`,
                }}
              />
            );
          })}
        </div>
        <AbsoluteFill style={{ background: `radial-gradient(1100px 700px at 30% 50%, transparent, ${C.bg} 85%)` }} />
      </AbsoluteFill>
    );
  }
  return <AbsoluteFill style={{ background: `radial-gradient(900px 700px at 30% 50%, #0f3a1d, ${C.bg} 70%)` }} />;
};
