#!/usr/bin/env node
// One command: fetch someone's year, score their soundtrack, render their video.
//   node scripts/wrapped.mjs <username> [--year 2026] [--tz Area/City] [--outro glow|aurora|city|grid] [--music track.mp3]
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { fetchWrapped } from "./fetch.mjs";

const [login, ...rest] = process.argv.slice(2);
const opt = (k) => {
  const i = rest.indexOf(`--${k}`);
  return i >= 0 ? rest[i + 1] : undefined;
};
if (!login || login.startsWith("--")) {
  console.error("usage: npx year-in-git <github-username> [--year 2026] [--tz Area/City] [--outro glow|aurora|city|grid] [--music track.mp3]");
  process.exit(1);
}

const root = new URL("..", import.meta.url).pathname;
mkdirSync(`${root}out`, { recursive: true });

console.log(`→ fetching ${login}'s year from GitHub`);
const data = await fetchWrapped(login, { year: Number(opt("year") ?? new Date().getFullYear()), tz: opt("tz") });
data.repoUrl = opt("repo-url") ?? process.env.WRAPPED_REPO_URL ?? "github.com/itsmesherry/year-in-git";
const BGS = ["glow", "aurora", "city", "grid"];
data.outroBg = opt("outro") ?? "aurora";
if (!BGS.includes(data.outroBg)) throw new Error(`--outro must be one of ${BGS.join(", ")}`);
const music = opt("music");
if (music) {
  data.music = `music-${login}${extname(music)}`;
  copyFileSync(resolve(music), `${root}public/${data.music}`);
}
const props = `${root}out/${login}.json`;
writeFileSync(props, JSON.stringify({ d: data }));

console.log(`→ ${data.total.toLocaleString()} contributions, ${data.longestStreak}-day streak. Scoring the soundtrack`);
writeFileSync(`${root}out/${login}.data.json`, JSON.stringify(data));
execFileSync("node", [`${root}scripts/music.mjs`, `${root}out/${login}.data.json`, ...(music ? ["--sfx-only"] : [])], { stdio: "inherit" });

const video = `${root}out/${login}-${data.year}.mp4`;
console.log("→ rendering (a minute or two)");
execFileSync("npx", ["remotion", "render", "Wrapped", video, `--props=${props}`], { stdio: "inherit", cwd: root });
console.log(`\n✓ ${video}`);
