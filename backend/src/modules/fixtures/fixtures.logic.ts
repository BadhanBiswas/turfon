export type Pairing = { round: number; homeTeamId: string; awayTeamId: string };

export type Result = {
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
};

export type PlayedMatch = {
  round: number;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
};

// League: every team plays every other team once
export function generateLeague(teamIds: string[]): Pairing[] {
  if (teamIds.length < 2) return [];
  const slots: (string | null)[] = [...teamIds];
  if (slots.length % 2 === 1) slots.push(null); // null = this team rests

  const pairings: Pairing[] = [];
  for (let round = 1; round < slots.length; round++) {
    for (let i = 0; i < slots.length / 2; i++) {
      const home = slots[i];
      const away = slots[slots.length - 1 - i];
      if (home && away) pairings.push({ round, homeTeamId: home, awayTeamId: away });
    }
    slots.splice(1, 0, slots.pop()!); // keep the first team fixed, rotate the rest
  }
  return pairings;
}

export function calculateStandings(teamIds: string[], results: Result[]) {
  const table = new Map(
    teamIds.map((teamId) => [
      teamId,
      { teamId, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    ]),
  );

  for (const r of results) {
    const sides = [
      [r.homeTeamId, r.homeScore, r.awayScore],
      [r.awayTeamId, r.awayScore, r.homeScore],
    ] as const;
    for (const [teamId, scored, conceded] of sides) {
      const row = table.get(teamId);
      if (!row) continue;
      row.played++;
      row.goalsFor += scored;
      row.goalsAgainst += conceded;
      if (scored > conceded) {
        row.won++;
        row.points += 3;
      } else if (scored === conceded) {
        row.drawn++;
        row.points += 1;
      } else {
        row.lost++;
      }
    }
  }

  return [...table.values()].sort(
    (a, b) =>
      b.points - a.points ||
      b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor - a.goalsFor,
  );
}

// ---------- Knockout ----------

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// One knockout round. Teams are drawn at random; with an odd number, one team gets a bye.
export function pairKnockoutRound(teamIds: string[], round: number) {
  const order = shuffle(teamIds);
  const byeTeamId = order.length % 2 === 1 ? order.pop()! : null;
  const pairings: Pairing[] = [];
  for (let i = 0; i < order.length; i += 2) {
    pairings.push({ round, homeTeamId: order[i], awayTeamId: order[i + 1] });
  }
  return { pairings, byeTeamId };
}

// Who is still in the tournament after each round.
export function knockoutProgress(teamIds: string[], matches: PlayedMatch[]) {
  const rounds = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b);
  let alive = [...teamIds];
  const info: { round: number; teams: string[]; byes: string[]; complete: boolean }[] = [];

  for (const round of rounds) {
    const roundMatches = matches.filter((m) => m.round === round);
    const playing = new Set(roundMatches.flatMap((m) => [m.homeTeamId, m.awayTeamId]));
    const byes = alive.filter((id) => !playing.has(id));
    const complete = roundMatches.every((m) => m.homeScore !== null && m.awayScore !== null);
    const winners = roundMatches.flatMap((m) =>
      m.homeScore === null || m.awayScore === null
        ? []
        : [m.homeScore > m.awayScore ? m.homeTeamId : m.awayTeamId],
    );
    info.push({ round, teams: [...alive], byes, complete });
    alive = [...byes, ...winners];
  }
  return { rounds: info, alive };
}

export function roundLabel(teamsInRound: number) {
  if (teamsInRound <= 2) return "Final";
  if (teamsInRound <= 4) return "Semi-finals";
  if (teamsInRound <= 8) return "Quarter-finals";
  if (teamsInRound <= 16) return "Round of 16";
  return `Round of ${teamsInRound}`;
}