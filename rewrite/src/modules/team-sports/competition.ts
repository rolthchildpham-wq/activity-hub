import { footballResult, volleyballResult, type SetResult } from "./scoring";

export type TeamSport = "volleyball" | "football";
export type TeamMatchStatus = "scheduled" | "completed";
export interface Team { id: string; name: string; seed?: number }
export interface TeamMatch {
  id: string;
  round: number;
  homeTeamId: string;
  awayTeamId: string;
  status: TeamMatchStatus;
  scheduledAt?: string;
  court?: string;
  score?: { home: number; away: number; sets?: SetResult[] };
}
export interface TeamSportCompetition {
  id: string;
  title: string;
  sport: TeamSport;
  teams: Team[];
  matches: TeamMatch[];
  createdAt: string;
}
export interface TeamStanding {
  teamId: string; name: string; played: number; won: number; drawn: number;
  lost: number; scored: number; conceded: number; difference: number; points: number; rank: number;
}
export interface TeamScheduleSlot { startsAt: string; court: string }

const validId = (value: string) => /^[A-Za-z0-9_-]{1,64}$/.test(value);
const validDate = (value: string) => Number.isFinite(Date.parse(value));

function validateTeams(id: string, title: string, teams: Team[]) {
  if (!validId(id) || !title.trim()) throw new Error("Mã và tên giải đấu là bắt buộc.");
  if (teams.length < 2 || teams.length > 64) throw new Error("Giải cần từ 2 đến 64 đội.");
  const ids = new Set<string>();
  for (const team of teams) {
    if (!validId(team.id) || !team.name.trim() || ids.has(team.id)) throw new Error("Mã đội phải hợp lệ, duy nhất và có tên.");
    ids.add(team.id);
  }
}

export function createTeamCompetition(input: {
  id: string; title: string; sport: TeamSport; teams: Team[];
}, createdAt = new Date().toISOString()): TeamSportCompetition {
  validateTeams(input.id, input.title, input.teams);
  if (input.sport !== "volleyball" && input.sport !== "football") throw new Error("Môn thi đấu không hợp lệ.");
  const teams = [...input.teams].sort((a,b) => (a.seed ?? Number.MAX_SAFE_INTEGER) - (b.seed ?? Number.MAX_SAFE_INTEGER) || a.id.localeCompare(b.id));
  const ring = teams.length % 2 ? [...teams, { id: "__BYE__", name: "BYE" }] : [...teams];
  const matches: TeamMatch[] = [];
  for (let round = 0; round < ring.length - 1; round++) {
    for (let i = 0; i < ring.length / 2; i++) {
      const home = ring[i], away = ring[ring.length - 1 - i];
      if (home.id === "__BYE__" || away.id === "__BYE__") continue;
      matches.push({
        id: `round-${round + 1}-match-${i + 1}`, round: round + 1,
        homeTeamId: round % 2 ? away.id : home.id,
        awayTeamId: round % 2 ? home.id : away.id,
        status: "scheduled"
      });
    }
    const fixed = ring[0], rest = ring.slice(1);
    rest.unshift(rest.pop()!);
    ring.splice(0, ring.length, fixed, ...rest);
  }
  return { id: input.id, title: input.title.trim(), sport: input.sport, teams, matches, createdAt };
}

export function recordTeamMatchResult(
  competition: TeamSportCompetition, matchId: string,
  score: number | SetResult[]
): TeamSportCompetition {
  const match = competition.matches.find(item => item.id === matchId);
  if (!match) throw new Error("Không tìm thấy trận đấu.");
  if (match.status === "completed") throw new Error("Kết quả đã chốt, không thể ghi đè.");
  let normalized: TeamMatch["score"];
  if (competition.sport === "football") {
    if (typeof score !== "number" && !Array.isArray(score)) throw new Error("Tỷ số bóng đá không hợp lệ.");
    if (Array.isArray(score)) throw new Error("Bóng đá cần tỷ số bàn thắng của hai đội.");
    const result = footballResult(score, arguments[3] as number);
    normalized = { home: result.home, away: result.away };
  } else {
    if (!Array.isArray(score)) throw new Error("Bóng chuyền cần điểm từng set.");
    const result = volleyballResult(score);
    if (!result.completed) throw new Error("Trận bóng chuyền chưa đủ set để xác định đội thắng.");
    normalized = { home: result.homeSets, away: result.awaySets, sets: score.map(set => ({...set})) };
  }
  return { ...competition, matches: competition.matches.map(item =>
    item.id === matchId ? { ...item, status: "completed", score: normalized } : item
  ) };
}

export function recordFootballResult(
  competition: TeamSportCompetition, matchId: string, homeGoals: number, awayGoals: number
): TeamSportCompetition {
  if (competition.sport !== "football") throw new Error("Giải đấu không phải bóng đá.");
  const result = footballResult(homeGoals, awayGoals);
  const match = competition.matches.find(item => item.id === matchId);
  if (!match) throw new Error("Không tìm thấy trận đấu.");
  if (match.status === "completed") throw new Error("Kết quả đã chốt, không thể ghi đè.");
  return { ...competition, matches: competition.matches.map(item => item.id === matchId
    ? { ...item, status: "completed", score: { home: result.home, away: result.away } } : item) };
}

export function recordVolleyballResult(
  competition: TeamSportCompetition, matchId: string, sets: SetResult[]
): TeamSportCompetition {
  if (competition.sport !== "volleyball") throw new Error("Giải đấu không phải bóng chuyền.");
  const result = volleyballResult(sets);
  if (!result.completed) throw new Error("Trận bóng chuyền chưa đủ set để xác định đội thắng.");
  const match = competition.matches.find(item => item.id === matchId);
  if (!match) throw new Error("Không tìm thấy trận đấu.");
  if (match.status === "completed") throw new Error("Kết quả đã chốt, không thể ghi đè.");
  return { ...competition, matches: competition.matches.map(item => item.id === matchId
    ? { ...item, status: "completed", score: { home: result.homeSets, away: result.awaySets, sets: sets.map(set => ({...set})) } } : item) };
}

export function scheduleTeamMatches(
  competition: TeamSportCompetition, slots: TeamScheduleSlot[],
  options: { restMinutes?: number; maxMatchesPerDay?: number } = {}
): TeamSportCompetition {
  const rest = options.restMinutes ?? 30, cap = options.maxMatchesPerDay ?? 12;
  if (!Number.isInteger(rest) || rest < 0 || !Number.isInteger(cap) || cap < 1) throw new Error("Giới hạn lịch không hợp lệ.");
  const ordered = [...slots].sort((a,b) => a.startsAt.localeCompare(b.startsAt) || a.court.localeCompare(b.court));
  if (ordered.some(slot => !validDate(slot.startsAt) || !slot.court.trim())) throw new Error("Khung giờ/sân không hợp lệ.");
  const courtKeys = new Set<string>(), dayCounts = new Map<string,number>(), teamTimes = new Map<string,number[]>();
  const reserve = (match: TeamMatch, time: number, court: string) => {
    const day = new Date(time).toISOString().slice(0,10);
    dayCounts.set(day,(dayCounts.get(day)??0)+1);
    for (const id of [match.homeTeamId,match.awayTeamId]) teamTimes.set(id,[...(teamTimes.get(id)??[]),time]);
    courtKeys.add(new Date(time).toISOString()+"|"+court);
  };
  for (const match of competition.matches) if (match.scheduledAt) reserve(match,Date.parse(match.scheduledAt),match.court??"");
  const pending = competition.matches.filter(match => match.status === "scheduled" && !match.scheduledAt);
  const assignments = new Map<string,TeamScheduleSlot>();
  for (const match of pending) {
    const slot = ordered.find(candidate => {
      const time = Date.parse(candidate.startsAt), day = new Date(time).toISOString().slice(0,10);
      return !courtKeys.has(new Date(time).toISOString()+"|"+candidate.court) &&
        (dayCounts.get(day)??0) < cap &&
        [match.homeTeamId,match.awayTeamId].every(id => (teamTimes.get(id)??[]).every(previous => Math.abs(time-previous)>=rest*60_000));
    });
    if (!slot) throw new Error(`Không đủ khung giờ/sân hoặc thời gian nghỉ cho trận ${match.id}.`);
    assignments.set(match.id,slot); reserve(match,Date.parse(slot.startsAt),slot.court);
  }
  return { ...competition, matches: competition.matches.map(match => {
    const slot=assignments.get(match.id); return slot ? {...match,scheduledAt:slot.startsAt,court:slot.court} : match;
  }) };
}

export function teamStandings(competition: TeamSportCompetition): TeamStanding[] {
  const rows = new Map(competition.teams.map(team => [team.id,{
    teamId:team.id,name:team.name,played:0,won:0,drawn:0,lost:0,scored:0,conceded:0,difference:0,points:0,rank:0
  }]));
  for (const match of competition.matches) {
    if (match.status!=="completed" || !match.score) continue;
    const home=rows.get(match.homeTeamId), away=rows.get(match.awayTeamId); if(!home||!away) continue;
    home.played++;away.played++;home.scored+=match.score.home;home.conceded+=match.score.away;
    away.scored+=match.score.away;away.conceded+=match.score.home;
    if(match.score.home>match.score.away){home.won++;away.lost++;home.points+=3;}
    else if(match.score.home<match.score.away){away.won++;home.lost++;away.points+=3;}
    else {home.drawn++;away.drawn++;home.points++;away.points++;}
  }
  return [...rows.values()].map(row=>({...row,difference:row.scored-row.conceded}))
    .sort((a,b)=>b.points-a.points||b.difference-a.difference||b.scored-a.scored||a.name.localeCompare(b.name))
    .map((row,index)=>({...row,rank:index+1}));
}
