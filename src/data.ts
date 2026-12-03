// The shape scripts/fetch.mjs writes, plus what the scenes derive from it.
export type Wrapped = {
  login: string;
  name: string;
  avatarUrl: string;
  year: number;
  total: number;
  mergedPRs: number;
  repoCount: number;
  days: number[];
  firstDate: string;
  activeDays: number;
  daysSoFar: number;
  longestStreak: number;
  bestDay: { date: string; count: number };
  byMonth: number[];
  byWeekday: number[];
  hours: number[];
  languages: { name: string; color: string; commits: number; share: number }[];
  topRepos: { name: string; private: boolean; language: string | null; commits: number }[];
  /** Where people get their own. Shown on the last card. */
  repoUrl?: string;
  /** What's behind the last card. */
  outroBg?: "glow" | "aurora" | "city" | "grid";
  /** Your own music, as a file in public/. The built-in score then plays only its hits. */
  music?: string;
};

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const shortDate = (iso: string) => {
  const d = new Date(iso + "T12:00:00Z");
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

const share = (hours: number[], from: number, to: number) => {
  const all = hours.reduce((a, b) => a + b, 0) || 1;
  let s = 0;
  for (let h = from; h !== to; h = (h + 1) % 24) s += hours[h];
  return s / all;
};

export type Persona = { title: string; icon: "moon" | "sun" | "sunset" | "calendar"; line: string };

export const persona = (d: Wrapped): Persona => {
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const night = share(d.hours, 22, 5);
  const early = share(d.hours, 5, 9);
  const weekdaysTotal = d.byWeekday.reduce((a, b) => a + b, 0) || 1;
  const weekend = (d.byWeekday[0] + d.byWeekday[6]) / weekdaysTotal;
  if (night >= 0.25)
    return { title: "Night Owl", icon: "moon", line: `${pct(night)} of your commits landed between 10 PM and 5 AM.` };
  if (early >= 0.2)
    return { title: "Early Bird", icon: "sun", line: `${pct(early)} of your commits landed before 9 AM.` };
  if (weekend >= 0.3)
    return { title: "Weekend Warrior", icon: "calendar", line: `${pct(weekend)} of your work happened on weekends.` };
  if (share(d.hours, 17, 22) >= 0.3)
    return { title: "Sunset Shipper", icon: "sunset", line: `Your code wakes up when the office empties out.` };
  return { title: "Nine-to-Fiver", icon: "sun", line: `Business hours, business commits. Respect.` };
};

export const peakHour = (hours: number[]) => hours.indexOf(Math.max(...hours));

export const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
