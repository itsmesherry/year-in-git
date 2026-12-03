#!/usr/bin/env node
// One command: fetch someone's year, score their soundtrack, render their video.
//   node scripts/wrapped.mjs <username> [--year 2026] [--tz Area/City] [--outro glow|aurora|city|grid] [--music track.mp3]
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchWrapped } from "./fetch.mjs";

const [login, ...rest] = process.argv.slice(2);
const opt = (k) => {
  const i = rest.indexOf(`--${k}`);
  return i >= 0 ? rest[i + 1] : undefined;
};
if (!login || login.startsWith("--")) {
  console.error("usage: npx year-in-git <github-username> [--year 2026] [--tz Area/City] [--outro glow|aurora|city|grid] [--music track.mp3] [--out file.mp4]");
  process.exit(1);
}

// Under npx this package lives in npm's cache: scratch files go to a temp dir, the video to where you ran it.
const root = fileURLToPath(new URL("..", import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), "year-in-git-"));

console.log(`→ fetching ${login}'s year from GitHub`);
const data = await fetchWrapped(login, { year: Number(opt("year") ?? new Date().getFullYear()), tz: opt("tz") }).catch((e) => {
  console.error(`✗ ${e.message}`);
  process.exit(1);
});
data.repoUrl = opt("repo-url") ?? process.env.WRAPPED_REPO_URL ?? "github.com/itsmesherry/year-in-git";
const BGS = ["glow", "aurora", "city", "grid"];
data.outroBg = opt("outro") ?? "aurora";
if (!BGS.includes(data.outroBg)) throw new Error(`--outro must be one of ${BGS.join(", ")}`);
const music = opt("music");
if (music) {
  data.music = `music-${login}${extname(music)}`;
  copyFileSync(resolve(music), join(root, "public", data.music));
}
const props = join(tmp, "props.json");
writeFileSync(props, JSON.stringify({ d: data }));

console.log(`→ ${data.total.toLocaleString()} contributions, ${data.longestStreak}-day streak. Scoring the soundtrack`);
writeFileSync(join(tmp, "data.json"), JSON.stringify(data));
execFileSync(process.execPath, [join(root, "scripts/music.mjs"), join(tmp, "data.json"), ...(music ? ["--sfx-only"] : [])], { stdio: "inherit" });

const video = resolve(opt("out") ?? `${login}-${data.year}.mp4`);
const cli = join(dirname(createRequire(import.meta.url).resolve("@remotion/cli/package.json")), "remotion-cli.js");
console.log("→ rendering (a minute or two)");
try {
  execFileSync(process.execPath, [cli, "render", "Wrapped", video, `--props=${props}`], { stdio: "inherit", cwd: root });
} catch {
  console.error("\n✗ Rendering failed (Remotion's error is above).");
  process.exit(1);
}
console.log(`\n✓ ${video}`);
