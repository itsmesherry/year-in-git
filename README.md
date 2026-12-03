# year-in-git

Your GitHub year as a 30-second video, with a soundtrack.

```bash
npx year-in-git <your-github-username>
```

You get `<username>-<year>.mp4` in the folder you ran it from: 1920×1080, about 34 seconds, made to post on X and Threads.

## What's in it

1. **The year slams in**, on the beat.
2. **Your total**, rolling in like a slot machine.
3. **Your year in 3D**: every day is a tower, and the tallest one gets called out.
4. **Your longest streak**, lit up one day at a time.
5. **Your coding clock** and your personality: Night Owl, Early Bird, Weekend Warrior, Sunset Shipper or Nine-to-Fiver.
6. **Your stack**: languages, weighted by your commits.
7. **Every PR you merged**, filling up a wall.
8. **A card to share**, with a link so your friends can make their own.

The soundtrack is synthesized for each video, so every hit lands on its animation and there's no music to license.

## Setup

You need Node 20+ and a GitHub token. If you use the GitHub CLI and have run `gh auth login`, it just works. Otherwise:

```bash
export GITHUB_TOKEN=ghp_...   # a classic token with read:user (and repo, to count your private work)
```

Run it on **your own** account to include private repos. Their names are never shown, but their commits, languages and PRs count. For anyone else's account, only public activity is visible.

Options:

```bash
npx year-in-git octocat --year 2025 --tz America/New_York
```

- `--tz` sets the time zone for the coding clock. It defaults to your machine's time zone.
- `--outro glow|aurora|city|grid` picks what's behind the last card: an aurora in your language colours (the default), a green glow, your 3D city orbiting, or your contribution graph with a light sweeping across it.
- `--music track.mp3` plays your own track instead of the built-in score. The hits, ticks and whooshes stay, so the animation still lands.
- `--out file.mp4` picks where the video goes.

## Develop

```bash
npm install
npx remotion studio           # live preview with the sample data in src/sample/
npm run wrapped -- <username> # full pipeline: fetch → soundtrack → render
```

- `scripts/fetch.mjs`: GitHub GraphQL → the stats in `src/data.ts`
- `scripts/music.mjs`: the synth soundtrack, timed from `src/timeline.json`
- `src/scenes/`: one file per scene. Scene lengths live in `src/timeline.json`, and the soundtrack reads them from there too.

If a render hangs on "Waiting for root component to load", Remotion's bundled browser is stuck. Point it at another Chromium:

```bash
REMOTION_BROWSER="$(ls ~/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell | head -1)" npx year-in-git <username>
```

Built with [Remotion](https://remotion.dev). Remotion is free for individuals and small teams; companies may need a [license](https://remotion.dev/license).
