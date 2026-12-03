// Pulls one user's year from the GitHub GraphQL API and boils it down to the
// stats the video shows. Usage: node scripts/fetch.mjs <username> [--year 2026] [--tz Europe/Berlin]
import { execSync } from "node:child_process";

const token = () => {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  try {
    return execSync("gh auth token", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    throw new Error("Need a GitHub token: set GITHUB_TOKEN or run `gh auth login`.");
  }
};

const gql = async (query, variables) => {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (body.errors) throw new Error(body.errors.map((e) => e.message).join("; "));
  return body.data;
};

const MAIN = `query($login:String!,$from:DateTime!,$to:DateTime!){
  user(login:$login){
    id login name avatarUrl
    contributionsCollection(from:$from,to:$to){
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      totalPullRequestReviewContributions restrictedContributionsCount
      contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } }
      commitContributionsByRepository(maxRepositories:25){
        repository{ name owner{login} isPrivate stargazerCount primaryLanguage{ name color } }
        contributions{ totalCount }
      }
    }
    repositories(first:30,ownerAffiliations:[OWNER],orderBy:{field:PUSHED_AT,direction:DESC}){
      nodes{ name owner{login} isPrivate stargazerCount primaryLanguage{ name color } }
    }
  }
}`;

const HISTORY = `query($owner:String!,$name:String!,$since:GitTimestamp!,$until:GitTimestamp!,$author:ID!){
  repository(owner:$owner,name:$name){
    defaultBranchRef{ target{ ... on Commit{
      history(first:100,since:$since,until:$until,author:{id:$author}){ totalCount nodes{ authoredDate } }
    } } }
  }
}`;

export async function fetchWrapped(login, { year = new Date().getFullYear(), tz } = {}) {
  tz ??= Intl.DateTimeFormat().resolvedOptions().timeZone;
  const from = `${year}-01-01T00:00:00Z`;
  const to = `${year}-12-31T23:59:59Z`;
  // Your own token sees your private repos only through `viewer`, not `user(login)`.
  const me = (await gql("{viewer{login}}")).viewer.login;
  const self = me.toLowerCase() === login.toLowerCase();
  const q = self ? MAIN.replace("user(login:$login)", "viewer").replace("$login:String!,", "") : MAIN;
  const res = await gql(q, self ? { from, to } : { login, from, to });
  const user = self ? res.viewer : res.user;
  if (!user) throw new Error(`No GitHub user called ${login}.`);
  const cc = user.contributionsCollection;

  // Calendar, clipped to today so the future doesn't read as a slump.
  const today = new Date().toISOString().slice(0, 10);
  const days = cc.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .filter((d) => d.date <= today);
  const counts = days.map((d) => d.contributionCount);
  const total = counts.reduce((a, b) => a + b, 0);

  let longestStreak = 0;
  let run = 0;
  for (const c of counts) {
    run = c > 0 ? run + 1 : 0;
    longestStreak = Math.max(longestStreak, run);
  }
  const best = days.reduce((a, d) => (d.contributionCount > a.contributionCount ? d : a), days[0]);

  const byMonth = Array(12).fill(0);
  const byWeekday = Array(7).fill(0);
  for (const d of days) {
    const dt = new Date(d.date + "T12:00:00Z");
    byMonth[dt.getUTCMonth()] += d.contributionCount;
    byWeekday[dt.getUTCDay()] += d.contributionCount;
  }

  // Repos: the ones GitHub credits commits to, plus the user's own recently pushed
  // ones (GitHub leaves private repos out of the first list even for yourself).
  const repo = (r, commits = 0) => ({
    owner: r.owner.login,
    name: r.name,
    private: r.isPrivate,
    stars: r.stargazerCount,
    language: r.primaryLanguage,
    commits,
  });
  const seen = new Map();
  for (const r of cc.commitContributionsByRepository) seen.set(`${r.repository.owner.login}/${r.repository.name}`, repo(r.repository, r.contributions.totalCount));
  for (const r of user.repositories.nodes) if (!seen.has(`${r.owner.login}/${r.name}`)) seen.set(`${r.owner.login}/${r.name}`, repo(r));

  // Exact commit counts and authored times from each repo's default branch.
  const hours = Array(24).fill(0);
  const hourOf = new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: tz });
  await Promise.all(
    [...seen.values()].map(async (r) => {
      try {
        const d = await gql(HISTORY, { owner: r.owner, name: r.name, since: from, until: to, author: user.id });
        const h = d.repository?.defaultBranchRef?.target?.history;
        if (!h) return;
        r.commits = Math.max(r.commits, h.totalCount);
        for (const n of h.nodes) hours[Number(hourOf.format(new Date(n.authoredDate)))]++;
      } catch {
        // A repo we can't read just doesn't count.
      }
    }),
  );
  const repos = [...seen.values()].filter((r) => r.commits > 0).sort((a, b) => b.commits - a.commits);

  // Languages, weighted by commits in each repo.
  const langs = new Map();
  for (const r of repos) {
    if (!r.language) continue;
    const l = langs.get(r.language.name) ?? { name: r.language.name, color: r.language.color ?? "#8b949e", commits: 0 };
    l.commits += r.commits;
    langs.set(l.name, l);
  }
  const langTotal = [...langs.values()].reduce((a, l) => a + l.commits, 0) || 1;
  const languages = [...langs.values()]
    .sort((a, b) => b.commits - a.commits)
    .slice(0, 5)
    .map((l) => ({ ...l, share: l.commits / langTotal }));

  const merged = await gql(
    `query($q:String!){ search(query:$q,type:ISSUE,first:0){ issueCount } }`,
    { q: `author:${user.login} is:pr is:merged merged:${year}-01-01..${year}-12-31` },
  );

  return {
    login: user.login,
    name: user.name ?? user.login,
    avatarUrl: user.avatarUrl,
    year,
    total,
    mergedPRs: merged.search.issueCount,
    repoCount: repos.length,
    days: counts,
    firstDate: days[0].date,
    activeDays: counts.filter((c) => c > 0).length,
    daysSoFar: counts.length,
    longestStreak,
    bestDay: { date: best.date, count: best.contributionCount },
    byMonth,
    byWeekday,
    hours,
    languages,
    // Private repo names stay out of the video; they still count everywhere else.
    topRepos: repos.slice(0, 3).map((r) => ({
      name: r.private ? "a private repo" : `${r.owner}/${r.name}`,
      private: r.private,
      language: r.language?.name ?? null,
      commits: r.commits,
    })),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [login, ...rest] = process.argv.slice(2);
  const opt = (k) => {
    const i = rest.indexOf(`--${k}`);
    return i >= 0 ? rest[i + 1] : undefined;
  };
  if (!login) {
    console.error("usage: node scripts/fetch.mjs <username> [--year 2026] [--tz Area/City]");
    process.exit(1);
  }
  const data = await fetchWrapped(login, { year: Number(opt("year") ?? new Date().getFullYear()), tz: opt("tz") });
  console.log(JSON.stringify(data, null, 2));
}
