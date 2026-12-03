// Synthesizes the soundtrack: a 120 BPM house groove with an arc (build, drop,
// breakdown under the clock, second drop on the persona reveal, reverb-tail
// ending) plus hits locked to the animation. Everything is generated, so
// there's nothing to license.
//
//   node scripts/music.mjs [data.json] [out.wav] [--sfx-only]
//
// --sfx-only leaves out the music (for when you bring your own track) and keeps
// the hits, ticks and whooshes.
import { readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const SFX_ONLY = args.includes("--sfx-only");
const [dataPath, outPath] = args.filter((a) => !a.startsWith("--"));

const TL = JSON.parse(readFileSync(new URL("../src/timeline.json", import.meta.url)));
const SR = 44100;
const FPS = TL.fps;
const BEAT = TL.beat / FPS;
const totalFrames = TL.scenes.reduce((a, [, d]) => a + d, 0) - TL.transition * (TL.scenes.length - 1);
const LEN = totalFrames / FPS;

const START = {};
{
  let s = 0;
  for (const [name, d] of TL.scenes) {
    START[name] = s / FPS;
    s += d - TL.transition;
  }
}
const at = (scene, frame) => START[scene] + frame / FPS;

// Deterministic randomness so renders are reproducible.
let seed = 20261203;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
const human = (amt = 0.004) => rnd() * amt; // timing jitter, seconds
const vel = (base, spread = 0.12) => base * (1 + rnd() * spread);

const N = Math.ceil(LEN * SR) + SR * 3;
// Buses: dry, reverb send, delay send. Each stereo.
const bus = () => [new Float32Array(N), new Float32Array(N)];
const DRY = bus();
const VERB = bus();
const DELAY = bus();

const add = (t, fn, dur, { gain = 1, pan = 0, verb = 0, delay = 0 } = {}) => {
  const i0 = Math.floor(t * SR);
  const n = Math.floor(dur * SR);
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
  for (let i = 0; i < n; i++) {
    const j = i0 + i;
    if (j < 0 || j >= N) continue;
    const v = fn(i / SR);
    DRY[0][j] += v * gl;
    DRY[1][j] += v * gr;
    if (verb) {
      VERB[0][j] += v * gl * verb;
      VERB[1][j] += v * gr * verb;
    }
    if (delay) {
      DELAY[0][j] += v * gl * delay;
      DELAY[1][j] += v * gr * delay;
    }
  }
};
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const coef = (fc) => 1 - Math.exp((-2 * Math.PI * Math.min(fc, SR * 0.45)) / SR);
const sat = (x, k = 1.5) => Math.tanh(x * k) / Math.tanh(k);

// --- drums -------------------------------------------------------------------
const kick = (t, g = 1) => {
  let ph = 0;
  add(t, (x) => {
    ph += (2 * Math.PI * (48 + 110 * Math.exp(-x * 38))) / SR;
    const body = Math.sin(ph) * Math.exp(-x * 5.5);
    const click = x < 0.006 ? Math.sin(2 * Math.PI * 1800 * x) * (1 - x / 0.006) * 0.4 : 0;
    return sat(body * 1.4 + click, 2);
  }, 0.5, { gain: g });
};
// Snare/clap: tuned body + filtered noise in three smeared bursts, into the room.
const clap = (t, g = 0.5) => {
  let lpS = 0;
  let hpS = 0;
  add(t, (x) => {
    const bursts = [0, 0.009, 0.019].reduce((s, o) => s + (x >= o ? Math.exp(-(x - o) * (o < 0.019 ? 160 : 17)) : 0), 0);
    const n = rnd();
    lpS += coef(4500) * (n - lpS);
    hpS += coef(900) * (lpS - hpS);
    const noise = (lpS - hpS) * bursts;
    const body = Math.sin(2 * Math.PI * 185 * x) * Math.exp(-x * 30) * 0.35;
    return noise * 1.3 + body;
  }, 0.4, { gain: g, verb: 0.35 });
};
// 808-style metallic hat: six detuned squares, band-passed.
const HAT_F = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0];
const hat = (t, g = 0.15, open = false, pan = 0.25) => {
  let lpS = 0;
  let hpS = 0;
  add(t, (x) => {
    const m = HAT_F.reduce((s, f) => s + (((x * f * 1.7) % 1) < 0.5 ? 1 : -1), 0) / 6;
    const n = m * 0.6 + rnd() * 0.4;
    lpS += coef(12000) * (n - lpS);
    hpS += coef(6500) * (lpS - hpS);
    return (lpS - hpS) * 2.2 * Math.exp(-x * (open ? 11 : 55));
  }, open ? 0.35 : 0.08, { gain: g, pan, verb: open ? 0.15 : 0.04 });
};
const shaker = (t, g = 0.05) => {
  let hpS = 0;
  add(t, (x) => {
    const n = rnd();
    hpS += coef(7000) * (n - hpS);
    return (n - hpS) * Math.min(1, x * 300) * Math.exp(-x * 40);
  }, 0.07, { gain: g, pan: -0.35 });
};

// --- tonal -------------------------------------------------------------------
// Sub bass with a little grit and a pitch glide in from above.
const bass = (t, m, dur, g = 0.5, glideFrom = 0) => {
  const f1 = hz(m);
  let ph = 0;
  let lpS = 0;
  add(t, (x) => {
    const f = glideFrom ? f1 * Math.pow(2, (glideFrom / 12) * Math.exp(-x * 30)) : f1;
    ph += f / SR;
    const sub = Math.sin(2 * Math.PI * ph);
    const saw = 2 * (ph % 1) - 1;
    lpS += coef(380 + 900 * Math.exp(-x * 14)) * (saw - lpS);
    const env = Math.min(1, x * 400) * Math.min(1, Math.max(0, (dur - x) * 60));
    return sat(sub * 0.85 + lpS * 0.45, 1.6) * env;
  }, dur, { gain: g });
};
// Supersaw chord stab, filter envelope, into reverb + delay. The house off-beat.
const stab = (t, notes, g = 0.12, cutoff = 2600, len = 0.32) => {
  const voices = notes.flatMap((m) => [-0.11, -0.04, 0.04, 0.11].map((d) => hz(m + d)));
  const ph = voices.map((_, k) => (k * 0.137) % 1);
  let l = 0;
  let l2 = 0;
  add(t, (x) => {
    let s = 0;
    for (let k = 0; k < voices.length; k++) {
      ph[k] += voices[k] / SR;
      s += 2 * (ph[k] % 1) - 1;
    }
    s /= voices.length;
    const fc = 300 + cutoff * Math.exp(-x * 9);
    l += coef(fc) * (s - l);
    l2 += coef(fc) * (l - l2);
    const env = Math.min(1, x * 250) * Math.exp(-x * 4) * Math.min(1, Math.max(0, (len - x) * 40));
    return l2 * env * 2.2;
  }, len + 0.02, { gain: g, verb: 0.45, delay: 0.25 });
};
const pad = (t, notes, dur, g = 0.07, cutoff = 1200) => {
  const voices = notes.flatMap((m) => [-0.08, 0.08].map((d) => hz(m + d)));
  const ph = voices.map((_, k) => k / voices.length);
  let l = 0;
  add(t, (x) => {
    let s = 0;
    for (let k = 0; k < voices.length; k++) {
      ph[k] += voices[k] / SR;
      s += 2 * (ph[k] % 1) - 1;
    }
    l += coef(cutoff * (1 + 0.25 * Math.sin(x * 1.3))) * (s / voices.length - l);
    return l * Math.min(1, x / 0.4) * Math.min(1, Math.max(0, (dur - x) / 0.5));
  }, dur, { gain: g, verb: 0.6 });
};
const bell = (t, m, g = 0.1, pan = 0) =>
  add(t, (x) => [1, 2.0, 3.01, 4.2].reduce((s, k, i) => s + (Math.sin(2 * Math.PI * hz(m) * k * x) * Math.exp(-x * (1.6 + i * 2.5))) / (i + 1), 0), 2.4, { gain: g, pan, verb: 0.5, delay: 0.2 });

// --- fx ----------------------------------------------------------------------
const riser = (t, dur, g = 0.3) => {
  let l = 0;
  let ph = 0;
  add(t, (x) => {
    const p = x / dur;
    l += coef(200 + 9000 * p * p) * (rnd() - l);
    ph += (hz(57) * (1 + p * 3)) / SR;
    return (l * 0.8 + Math.sin(2 * Math.PI * ph) * 0.15) * p * p;
  }, dur, { gain: g, verb: 0.3 });
};
const whoosh = (t, dur = 0.45, g = 0.25) => {
  let l = 0;
  let h = 0;
  add(t - dur * 0.55, (x) => {
    const p = x / dur;
    const fc = 300 + 6000 * Math.sin(Math.PI * p);
    l += coef(fc) * (rnd() - l);
    h += coef(fc * 0.3) * (l - h);
    return (l - h) * 1.6 * Math.sin(Math.PI * p);
  }, dur, { gain: g, verb: 0.2, pan: 0 });
};
const impact = (t, g = 0.8) => {
  kick(t, g);
  let ph = 0;
  add(t, (x) => {
    ph += (2 * Math.PI * (40 + 35 * Math.exp(-x * 5))) / SR;
    return Math.sin(ph) * Math.exp(-x * 2.4);
  }, 1.6, { gain: g * 0.55 });
  let l = 0;
  add(t, (x) => {
    l += coef(6000 * Math.exp(-x * 2.5) + 300) * (rnd() - l);
    return l * Math.exp(-x * 3);
  }, 1.4, { gain: g * 0.35, verb: 0.6 });
};
const tick = (t, f, g = 0.1, pan = 0) =>
  add(t, (x) => Math.sin(2 * Math.PI * f * x) * Math.exp(-x * 70) + Math.sin(2 * Math.PI * f * 2.01 * x) * Math.exp(-x * 120) * 0.3, 0.08, { gain: g, pan, verb: 0.15 });

// --- arrangement -------------------------------------------------------------
// i – VI – III – VII in A minor (Am F C G), voiced for stabs.
const CHORDS = [
  [57, 60, 64, 69],
  [57, 60, 65, 69],
  [55, 60, 64, 67],
  [55, 59, 62, 67],
];
const ROOTS = [33, 29, 36, 31];
// Syncopated bass, positions in 16ths within a bar, with optional octave jumps.
const BASS = [
  [0, 3, 0],
  [3, 2, 0],
  [6, 2, 12],
  [8, 3, 0],
  [11, 2, 0],
  [14, 2, 7],
];

const DROP = at("intro", 60);
const BREAK_START = at("clock", 0);
const DROP2 = at("clock", 75);
const OUTRO_HIT = at("outro", 30);
const END = LEN;

if (!SFX_ONLY) {
  // Build: filtered pad, a riser and the four slams.
  pad(0, CHORDS[0], DROP + 0.2, 0.6, 900);
  riser(0.1, DROP - 0.1, 0.6);
  [30, 37, 45, 52].forEach((fr, i) => {
    kick(at("intro", fr), 0.6 + i * 0.08);
    stab(at("intro", fr), CHORDS[0].map((m) => m + (i % 2 ? 12 : 0)), 0.07, 900 + i * 500, 0.18);
  });

  const sixteenth = BEAT / 4;
  const bars = Math.ceil((END - DROP) / (BEAT * 4));
  for (let bar = 0; bar < bars; bar++) {
    const t0 = DROP + bar * BEAT * 4;
    const ch = CHORDS[bar % 4];
    for (let b = 0; b < 4; b++) {
      const t = t0 + b * BEAT;
      const inBreak = t >= BREAK_START && t < DROP2;
      const tail = t >= OUTRO_HIT + BEAT * 4; // after "GET YOURS": strip back
      if (t >= END - 0.3) continue;
      // Chord stabs on every off-beat; brighter as the song goes on.
      const bright = Math.min(1, (t - DROP) / 12);
      if (!inBreak) stab(t + BEAT / 2 + human(), ch, vel(tail ? 0.1 : 0.11), 1400 + 2400 * bright, tail ? 0.5 : 0.3);
      if (inBreak || tail) continue;
      kick(t + human(0.002), vel(0.95, 0.05));
      if (b % 2 === 1) clap(t + human(0.003), vel(0.5));
      hat(t + BEAT / 2 + human(), vel(0.16), b === 3 && bar % 2 === 1);
      hat(t + sixteenth + human(), vel(0.05, 0.4), false, -0.2);
      hat(t + 3 * sixteenth + human(), vel(0.06, 0.4), false, 0.4);
      for (let s = 0; s < 4; s++) shaker(t + s * sixteenth + human(0.006), vel(s % 2 ? 0.05 : 0.025, 0.5));
    }
    // Bass bar
    const t = DROP + bar * BEAT * 4;
    if (!((t >= BREAK_START - BEAT && t < DROP2) || t >= OUTRO_HIT + BEAT * 4)) {
      BASS.forEach(([pos, len, up], k) => {
        const tt = t + pos * sixteenth;
        if (tt < BREAK_START || tt >= DROP2) bass(tt, ROOTS[bar % 4] + up, len * sixteenth * 0.95, k === 0 ? 0.55 : 0.45, up ? -5 : 0);
      });
    }
  }
  // Breakdown: open pad + riser into the second drop.
  pad(BREAK_START, CHORDS[1], DROP2 - BREAK_START + 0.3, 0.7, 1300);
  pad(BREAK_START, CHORDS[1].map((m) => m - 12), DROP2 - BREAK_START + 0.3, 0.45, 500);
  riser(BREAK_START + 0.4, DROP2 - BREAK_START - 0.4, 0.7);
  // Ending: chords ring into the room.
  pad(OUTRO_HIT + BEAT * 4, CHORDS[0].map((m) => m + 12), END - OUTRO_HIT - BEAT * 4, 0.28, 1800);
  pad(OUTRO_HIT + BEAT * 4, CHORDS[0].map((m) => m - 12), END - OUTRO_HIT - BEAT * 4, 0.18, 500);
}

// Sidechain pump on the musical buses, keyed from the kick grid.
for (let i = 0; i < N; i++) {
  const t = i / SR;
  if (t < DROP || t > OUTRO_HIT + BEAT * 4 || (t >= BREAK_START && t < DROP2)) continue;
  const since = (t - DROP) % BEAT;
  const duck = 1 - 0.42 * Math.exp(-since * 12);
  for (const b of [VERB, DELAY]) {
    b[0][i] *= duck;
    b[1][i] *= duck;
  }
}

// --- hits locked to the animation ---------------------------------------------
const d = dataPath ? JSON.parse(readFileSync(dataPath, "utf8")) : { longestStreak: 20, mergedPRs: 200 };
if (SFX_ONLY) {
  [30, 37, 45, 52].forEach((fr) => kick(at("intro", fr), 0.7));
}
// Under the music the hits sit back; with your own track they carry the edit.
const S = SFX_ONLY ? 1 : 0.45; // ticks, whooshes, bells
const HIT = SFX_ONLY ? 1 : 0.65; // the big drop impacts stay present
impact(DROP, 0.95 * HIT);
for (const [name] of TL.scenes.slice(1)) whoosh(START[name] + 5 / FPS, 0.5, 0.26 * S);
for (let k = 0; k < 20; k++) tick(at("total", 8 + 40 * Math.pow(k / 20, 1.8)), 2400 + (k % 3) * 260, 0.05 * S, k % 2 ? 0.5 : -0.5);
impact(at("total", 48), 0.45 * S);
riser(at("skyline", 4), 2.4, 0.12 * S);
bell(at("skyline", 112), 76, 0.12 * S, 0.3);
bell(at("skyline", 112.5), 83, 0.08 * S, -0.3);
const n = Math.min(d.longestStreak, 60);
for (let i = 0; i < n; i++) tick(at("streak", 34 + i * 2), 700 * Math.pow(2, (i / Math.max(1, n)) * 1.5), 0.07 * S, (i / n) * 1.4 - 0.7);
impact(at("streak", 34 + n * 2), 0.5 * S);
impact(DROP2, HIT);
bell(DROP2, 69, 0.12 * S);
for (let i = 0; i < 5; i++) tick(at("langs", 24 + i * 7), 880 * Math.pow(2, [0, 3, 7, 10, 12][i] / 12), 0.12 * S);
for (let fr = 4; fr < 54; fr += 2) tick(at("prs", fr), 1200 + ((fr * 37) % 5) * 180, 0.035 * S, ((fr % 6) - 3) / 4);
impact(at("prs", 56), 0.55 * S);
impact(OUTRO_HIT, 0.75 * HIT);
bell(OUTRO_HIT, 81, 0.1 * S);

// --- effects + master ----------------------------------------------------------
// Freeverb-style room: 8 combs + 4 allpasses per channel.
const reverb = (inp, spread) => {
  const out = new Float32Array(N);
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map((l) => ({ buf: new Float32Array(l + spread), i: 0, lp: 0 }));
  const aps = [556, 441, 341, 225].map((l) => ({ buf: new Float32Array(l + spread), i: 0 }));
  const fb = 0.86;
  const damp = 0.3;
  for (let s = 0; s < N; s++) {
    const x = inp[s] * 0.015;
    let y = 0;
    for (const c of combs) {
      const o = c.buf[c.i];
      c.lp = o * (1 - damp) + c.lp * damp;
      c.buf[c.i] = x + c.lp * fb;
      c.i = (c.i + 1) % c.buf.length;
      y += o;
    }
    for (const a of aps) {
      const o = a.buf[a.i];
      a.buf[a.i] = y + o * 0.5;
      a.i = (a.i + 1) % a.buf.length;
      y = o - y;
    }
    out[s] = y;
  }
  return out;
};
const wetL = reverb(VERB[0], 0);
const wetR = reverb(VERB[1], 23);
// Ping-pong dotted-eighth delay.
const dl = Math.round(BEAT * 0.75 * SR);
const dL = new Float32Array(N);
const dR = new Float32Array(N);
for (let s = 0; s < N; s++) {
  const fromR = s >= dl ? dR[s - dl] : 0;
  const fromL = s >= dl ? dL[s - dl] : 0;
  dL[s] = DELAY[0][s] + fromR * 0.42;
  dR[s] = DELAY[1][s] * 0.3 + fromL * 0.42;
}

// Glue: slow RMS compressor, gentle saturation, a soft top-end roll-off.
const L = new Float32Array(N);
const R = new Float32Array(N);
let env = 0;
let tl = 0;
let tr = 0;
for (let s = 0; s < N; s++) {
  let l = DRY[0][s] + wetL[s] * 0.9 + dL[s] * 0.6;
  let r = DRY[1][s] + wetR[s] * 0.9 + dR[s] * 0.6;
  const lvl = Math.max(Math.abs(l), Math.abs(r));
  env += (lvl > env ? 0.01 : 0.0004) * (lvl - env);
  const gr = env > 0.5 ? 0.5 / env : 1;
  l = sat(l * Math.pow(gr, 0.6) * 0.9, 1.2);
  r = sat(r * Math.pow(gr, 0.6) * 0.9, 1.2);
  tl += coef(15000) * (l - tl);
  tr += coef(15000) * (r - tr);
  L[s] = tl;
  R[s] = tr;
}

let peak = 0;
const frames = Math.ceil(LEN * SR);
for (let i = 0; i < frames; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const norm = 0.89 / (peak || 1);
const fadeOut = SR * 1.2;
const out = Buffer.alloc(44 + frames * 4);
out.write("RIFF", 0);
out.writeUInt32LE(36 + frames * 4, 4);
out.write("WAVEfmt ", 8);
out.writeUInt32LE(16, 16);
out.writeUInt16LE(1, 20);
out.writeUInt16LE(2, 22);
out.writeUInt32LE(SR, 24);
out.writeUInt32LE(SR * 4, 28);
out.writeUInt16LE(4, 32);
out.writeUInt16LE(16, 34);
out.write("data", 36);
out.writeUInt32LE(frames * 4, 40);
for (let i = 0; i < frames; i++) {
  const g = norm * Math.min(1, (frames - i) / fadeOut);
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g)) * 32767), 44 + i * 4);
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g)) * 32767), 46 + i * 4);
}
const dest = outPath ?? new URL("../public/soundtrack.wav", import.meta.url).pathname;
writeFileSync(dest, out);
console.error(`soundtrack${SFX_ONLY ? " (sfx only)" : ""}: ${LEN.toFixed(1)}s → ${dest}`);
