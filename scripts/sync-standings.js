// Copies division standings from TeamSnap into content/_data/standings/.
// Needs TEAMSNAP_TOKEN, a read-only TeamSnap access token that can see WPPA's divisions.
//
//   npm run sync                 update every division marked "sync": true in divisions.json
//   npm run sync -- --inspect    print the raw fields TeamSnap returns for one team, and stop
//
// A division is only overwritten when every team in it was read successfully, so a
// TeamSnap outage leaves yesterday's standings in place.
import { readFile, writeFile, mkdir } from "node:fs/promises";

const API = process.env.TEAMSNAP_API || "https://apiv3.teamsnap.com";
const TOKEN = process.env.TEAMSNAP_TOKEN;
const DATA = new URL("../content/_data/", import.meta.url);
const inspect = process.argv.includes("--inspect");

if (!TOKEN) {
  console.log("::warning::TEAMSNAP_TOKEN is not set, so standings were not updated.");
  process.exit(0);
}

async function get(path) {
  const res = await fetch(`${API}/${path}`, {
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: "application/json" },
    signal: AbortSignal.timeout(30_000),
  });
  if (res.status === 401) throw new Error("TeamSnap rejected the token (401). It may have expired; see README.");
  if (!res.ok) throw new Error(`TeamSnap answered ${res.status} for ${path}`);
  // TeamSnap uses Collection+JSON: items -> data -> [{ name, value }]
  const items = (await res.json()).collection?.items ?? [];
  return items.map((i) => Object.fromEntries(i.data.map((d) => [d.name, d.value])));
}

function pick(row, names, required = true) {
  for (const n of names) if (row[n] !== undefined && row[n] !== null) return row[n];
  if (required) throw new Error(`None of [${names}] in TeamSnap's standings. Fields: ${Object.keys(row).join(", ")}`);
}

const score = (t) => (t.wins + t.ties / 2) / Math.max(1, t.wins + t.losses + t.ties);

async function standingsFor(division) {
  const teams = await get(`teams/division_search?division_id=${division.divisionId}&is_active=true`);
  if (!teams.length) throw new Error("no active teams");
  const rows = [];
  for (const team of teams) {
    const [s] = await get(`division_team_standings/search?team_id=${team.id}`);
    if (!s) throw new Error(`no standings for ${team.name}`);
    if (inspect) {
      console.log(division.slug, team.name, s);
      process.exit(0);
    }
    const row = {
      rank: Number(pick(s, ["rank", "place", "division_rank"], false) ?? 0),
      team: String(team.name).trim(),
      wins: Number(pick(s, ["wins", "total_wins"])),
      losses: Number(pick(s, ["losses", "total_losses"])),
      ties: Number(pick(s, ["ties", "total_ties"], false) ?? 0),
    };
    const rf = pick(s, ["points_for", "score_for", "goals_for", "gf"], false);
    const ra = pick(s, ["points_against", "score_against", "goals_against", "ga"], false);
    if (rf !== undefined && ra !== undefined) Object.assign(row, { runsFor: Number(rf), runsAgainst: Number(ra) });
    if ([row.wins, row.losses, row.ties].some((n) => !Number.isFinite(n))) throw new Error(`bad numbers for ${team.name}`);
    rows.push(row);
  }
  const ranked = rows.every((r) => r.rank > 0);
  const diff = (t) => (t.runsFor ?? 0) - (t.runsAgainst ?? 0);
  rows.sort((a, b) => (ranked ? a.rank - b.rank : score(b) - score(a) || diff(b) - diff(a) || a.team.localeCompare(b.team)));
  if (!ranked) rows.forEach((r, i) => (r.rank = i + 1));
  return rows;
}

const divisions = JSON.parse(await readFile(new URL("divisions.json", DATA), "utf8"));
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(new Date());
await mkdir(new URL("standings/", DATA), { recursive: true });

let failed = 0;
for (const d of divisions.filter((x) => x.standings && x.sync)) {
  const file = new URL(`standings/${d.slug}.json`, DATA);
  try {
    const teams = await standingsFor(d);
    const old = await readFile(file, "utf8").then(JSON.parse, () => null);
    if (old && old.divisionId === d.divisionId && JSON.stringify(old.teams) === JSON.stringify(teams)) {
      console.log(`${d.slug}: no change`);
      continue;
    }
    await writeFile(file, JSON.stringify({ divisionId: d.divisionId, updated: today, source: "TeamSnap", teams }, null, 1) + "\n");
    console.log(`${d.slug}: updated, ${teams.length} teams`);
  } catch (e) {
    failed++;
    console.log(`::error::${d.slug}: ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
