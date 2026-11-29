import { scoreBadminton, type BadmintonResult } from "./scoring";
import { FORMATS, type FormatId } from "./rules";

export type TournamentFormat = "round-robin" | "single-elimination" | "group-knockout";
export interface TournamentEntrant {
  id: string;
  name: string;
  seed?: number;
  memberIds?: string[];
}
export interface TournamentConfig {
  id: string;
  title: string;
  format: TournamentFormat;
  matchFormat: FormatId;
  entrants: TournamentEntrant[];
  groupCount?: number;
}
export interface TournamentGroup { id: string; name: string; entrantIds: string[] }
export interface TournamentMatch {
  id: string;
  round: number;
  stage: "group" | "knockout";
  groupId?: string;
  entrantIds: [string, string];
  status: "scheduled" | "completed";
  scheduledAt?: string;
  court?: string;
  result?: BadmintonResult;
}
export interface Tournament {
  id: string;
  title: string;
  format: TournamentFormat;
  matchFormat: FormatId;
  entrants: TournamentEntrant[];
  groups: TournamentGroup[];
  matches: TournamentMatch[];
  byeAdvancers: string[];
  createdAt: string;
}
export interface ScheduleSlot { startsAt: string; court: string }
export interface TournamentStanding {
  entrantId: string; name: string; played: number; won: number; lost: number;
  setsFor: number; setsAgainst: number; pointsFor: number; pointsAgainst: number;
  matchPoints: number; rank: number;
}

const idOk = (value: string) => /^[A-Za-z0-9_-]{1,64}$/.test(value);
const validDateTime = (value: string) => !Number.isNaN(Date.parse(value));
const members = (entrant: TournamentEntrant) => [entrant.id, ...(entrant.memberIds ?? [])];

function validateConfig(config: TournamentConfig): void {
  if (!idOk(config.id) || !config.title.trim()) throw new Error("Mã và tên giải đấu là bắt buộc.");
  if (!["round-robin", "single-elimination", "group-knockout"].includes(config.format)) throw new Error("Thể thức giải không hợp lệ.");
  if (!FORMATS[config.matchFormat]) throw new Error("Thể thức tính điểm không hợp lệ.");
  if (config.entrants.length < 2 || config.entrants.length > 128) throw new Error("Giải đấu cần từ 2 đến 128 VĐV/đội.");
  const ids = new Set<string>();
  for (const entrant of config.entrants) {
    if (!idOk(entrant.id) || !entrant.name.trim() || ids.has(entrant.id)) throw new Error("Mã VĐV/đội phải hợp lệ, duy nhất và có tên.");
    ids.add(entrant.id);
    if (new Set(entrant.memberIds ?? []).size !== (entrant.memberIds ?? []).length || (entrant.memberIds ?? []).includes(entrant.id)) throw new Error("Thành viên đội bị trùng.");
  }
  if (config.format === "group-knockout" && (!Number.isInteger(config.groupCount) || (config.groupCount ?? 0) < 2 || (config.groupCount ?? 0) > Math.floor(config.entrants.length / 2))) {
    throw new Error("Số bảng phải từ 2 đến một nửa số đội.");
  }
}

function roundRobin(ids: string[], stage: TournamentMatch["stage"], groupId?: string, roundOffset = 0): TournamentMatch[] {
  const rotating = [...ids];
  if (rotating.length % 2) rotating.push("__BYE__");
  const count = rotating.length;
  const rounds = count - 1;
  const result: TournamentMatch[] = [];
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < count / 2; i++) {
      const a = rotating[i], b = rotating[count - 1 - i];
      if (a !== "__BYE__" && b !== "__BYE__") {
        const pair: [string, string] = round % 2 ? [b, a] : [a, b];
        result.push({ id: `${stage}-${groupId ?? "all"}-${round + roundOffset + 1}-${i + 1}`, round: round + roundOffset + 1, stage, groupId, entrantIds: pair, status: "scheduled" });
      }
    }
    const fixed = rotating[0];
    const rest = rotating.slice(1);
    rest.unshift(rest.pop()!);
    rotating.splice(0, rotating.length, fixed, ...rest);
  }
  return result;
}

export function createTournament(config: TournamentConfig, createdAt = new Date().toISOString()): Tournament {
  validateConfig(config);
  const entrants = [...config.entrants].sort((a, b) => (a.seed ?? Number.MAX_SAFE_INTEGER) - (b.seed ?? Number.MAX_SAFE_INTEGER) || a.id.localeCompare(b.id));
  let groups: TournamentGroup[] = [];
  let matches: TournamentMatch[] = [];
  let byeAdvancers: string[] = [];
  if (config.format === "round-robin") {
    groups = [{ id: "A", name: "Bảng A", entrantIds: entrants.map(e => e.id) }];
    matches = roundRobin(groups[0].entrantIds, "group", "A");
  } else if (config.format === "group-knockout") {
    groups = Array.from({ length: config.groupCount! }, (_, i) => ({ id: String.fromCharCode(65 + i), name: `Bảng ${String.fromCharCode(65 + i)}`, entrantIds: [] }));
    // Snake seeding keeps adjacent seeds apart and balances group sizes.
    entrants.forEach((entrant, index) => {
      const cycle = Math.floor(index / groups.length);
      const offset = index % groups.length;
      const groupIndex = cycle % 2 ? groups.length - 1 - offset : offset;
      groups[groupIndex].entrantIds.push(entrant.id);
    });
    matches = groups.flatMap(group => roundRobin(group.entrantIds, "group", group.id));
  } else {
    const size = 2 ** Math.ceil(Math.log2(entrants.length));
    const byeCount = size - entrants.length;
    byeAdvancers = entrants.slice(0, byeCount).map(e => e.id);
    const remaining = entrants.slice(byeCount);
    matches = [];
    for (let i = 0; i < remaining.length; i += 2) {
      matches.push({ id: `knockout-1-${i / 2 + 1}`, round: 1, stage: "knockout", entrantIds: [remaining[i].id, remaining[i + 1].id], status: "scheduled" });
    }
  }
  return { id: config.id, title: config.title.trim(), format: config.format, matchFormat: config.matchFormat, entrants, groups, matches, byeAdvancers, createdAt };
}

export function recordTournamentResult(tournament: Tournament, matchId: string, sets: Array<{ a: number; b: number }>): Tournament {
  const match = tournament.matches.find(item => item.id === matchId);
  if (!match) throw new Error("Không tìm thấy trận đấu.");
  if (match.status === "completed") throw new Error("Kết quả đã chốt, không thể ghi đè.");
  const result = scoreBadminton(tournament.matchFormat, sets);
  if (!result.completed || result.winner === null) throw new Error("Trận đấu chưa có người thắng.");
  return { ...tournament, matches: tournament.matches.map(item => item.id === matchId ? { ...item, status: "completed", result } : item) };
}

export function scheduleTournamentMatches(
  tournament: Tournament,
  slots: ScheduleSlot[],
  options: { restMinutes?: number; maxMatchesPerDay?: number } = {}
): Tournament {
  const restMinutes = options.restMinutes ?? 30;
  const maxMatchesPerDay = options.maxMatchesPerDay ?? 12;
  if (!Number.isInteger(restMinutes) || restMinutes < 0 || !Number.isInteger(maxMatchesPerDay) || maxMatchesPerDay < 1) throw new Error("Giới hạn lịch không hợp lệ.");
  const orderedSlots = [...slots].sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.court.localeCompare(b.court));
  if (orderedSlots.some(slot => !validDateTime(slot.startsAt) || !slot.court.trim())) throw new Error("Khung giờ/sân không hợp lệ.");
  const slotKeys = new Set<string>();
  for (const slot of orderedSlots) {
    const key = slot.startsAt + "|" + slot.court;
    if (slotKeys.has(key)) throw new Error("Khung giờ và sân bị trùng.");
    slotKeys.add(key);
  }
  const fixed = tournament.matches.filter(match => match.status === "completed" || match.scheduledAt);
  const pending = tournament.matches.filter(match => match.status === "scheduled" && !match.scheduledAt).sort((a, b) => a.round - b.round || a.id.localeCompare(b.id));
  const usedCourt = new Set<string>();
  const dayCounts = new Map<string, number>();
  const playedAt = new Map<string, number[]>();
  const reserve = (match: TournamentMatch, timestamp: number, court: string) => {
    const day = new Date(timestamp).toISOString().slice(0, 10);
    usedCourt.add(new Date(timestamp).toISOString() + "|" + court);
    dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1);
    for (const entrantId of match.entrantIds) {
      const entrant = tournament.entrants.find(item => item.id === entrantId);
      for (const memberId of entrant ? members(entrant) : [entrantId]) playedAt.set(memberId, [...(playedAt.get(memberId) ?? []), timestamp]);
    }
  };
  for (const match of fixed) if (match.scheduledAt) reserve(match, Date.parse(match.scheduledAt), match.court ?? "");
  const assignments = new Map<string, ScheduleSlot>();
  for (const match of pending) {
    const selected = orderedSlots.find(slot => {
      const time = Date.parse(slot.startsAt);
      const day = new Date(time).toISOString().slice(0, 10);
      if (usedCourt.has(new Date(time).toISOString() + "|" + slot.court) || (dayCounts.get(day) ?? 0) >= maxMatchesPerDay) return false;
      const ids = match.entrantIds.flatMap(id => {
        const entrant = tournament.entrants.find(item => item.id === id);
        return entrant ? members(entrant) : [id];
      });
      return ids.every(id => (playedAt.get(id) ?? []).every(previous => Math.abs(time - previous) >= restMinutes * 60_000));
    });
    if (!selected) throw new Error(`Không đủ khung giờ/sân hoặc thời gian nghỉ cho trận ${match.id}.`);
    assignments.set(match.id, selected);
    reserve(match, Date.parse(selected.startsAt), selected.court);
  }
  return { ...tournament, matches: tournament.matches.map(match => {
    const slot = assignments.get(match.id);
    return slot ? { ...match, scheduledAt: slot.startsAt, court: slot.court } : match;
  }) };
}

export function tournamentStandings(tournament: Tournament, groupId = "A"): TournamentStanding[] {
  const group = tournament.groups.find(item => item.id === groupId);
  if (!group) throw new Error("Không tìm thấy bảng đấu.");
  const rows = new Map(group.entrantIds.map(id => {
    const entrant = tournament.entrants.find(item => item.id === id)!;
    return [id, { entrantId: id, name: entrant.name, played: 0, won: 0, lost: 0, setsFor: 0, setsAgainst: 0, pointsFor: 0, pointsAgainst: 0, matchPoints: 0, rank: 0 }];
  }));
  for (const match of tournament.matches) {
    if (match.stage !== "group" || match.groupId !== groupId || match.status !== "completed" || !match.result) continue;
    const [aId, bId] = match.entrantIds, a = rows.get(aId), b = rows.get(bId);
    if (!a || !b) continue;
    const setsA = match.result.sets.filter(set => set.a > set.b).length;
    const setsB = match.result.sets.filter(set => set.b > set.a).length;
    const pointsA = match.result.sets.reduce((sum, set) => sum + set.a, 0);
    const pointsB = match.result.sets.reduce((sum, set) => sum + set.b, 0);
    a.played++; b.played++; a.setsFor += setsA; a.setsAgainst += setsB; b.setsFor += setsB; b.setsAgainst += setsA;
    a.pointsFor += pointsA; a.pointsAgainst += pointsB; b.pointsFor += pointsB; b.pointsAgainst += pointsA;
    if (match.result.winner === 0) { a.won++; b.lost++; a.matchPoints += 2; }
    else { b.won++; a.lost++; b.matchPoints += 2; }
  }
  return [...rows.values()].sort((a, b) => b.matchPoints - a.matchPoints || (b.setsFor - b.setsAgainst) - (a.setsFor - a.setsAgainst) || (b.pointsFor - b.pointsAgainst) - (a.pointsFor - a.pointsAgainst) || b.pointsFor - a.pointsFor || a.name.localeCompare(b.name))
    .map((row, index) => ({ ...row, rank: index + 1 }));
}

export function createKnockoutRound(tournament: Tournament, qualifiers: string[], round: number): { matches: TournamentMatch[]; byeAdvancers: string[] } {
  if (!Number.isInteger(round) || round < 1 || qualifiers.length < 2 || new Set(qualifiers).size !== qualifiers.length || qualifiers.some(id => !tournament.entrants.some(e => e.id === id))) throw new Error("Danh sách vào vòng loại trực tiếp không hợp lệ.");
  const ordered = [...qualifiers];
  const byeCount = 2 ** Math.ceil(Math.log2(ordered.length)) - ordered.length;
  const byeAdvancers = ordered.slice(0, byeCount);
  const playable = ordered.slice(byeCount);
  const matches: TournamentMatch[] = [];
  for (let i = 0; i < playable.length; i += 2) matches.push({ id: `knockout-${round}-${i / 2 + 1}`, round, stage: "knockout", entrantIds: [playable[i], playable[i + 1]], status: "scheduled" });
  return { matches, byeAdvancers };
}

export function tournamentReport(tournament: Tournament) {
  const standings = tournament.groups.map(group => ({ group: group.name, rows: tournamentStandings(tournament, group.id) }));
  const matches = tournament.matches.map(match => ({
    id: match.id, round: match.round, stage: match.stage, group: match.groupId ?? "",
    entrantA: tournament.entrants.find(e => e.id === match.entrantIds[0])?.name ?? match.entrantIds[0],
    entrantB: tournament.entrants.find(e => e.id === match.entrantIds[1])?.name ?? match.entrantIds[1],
    scheduledAt: match.scheduledAt ?? "", court: match.court ?? "",
    winner: match.result ? match.result.winner === 0 ? tournament.entrants.find(e => e.id === match.entrantIds[0])?.name : tournament.entrants.find(e => e.id === match.entrantIds[1])?.name : "",
    score: match.result?.sets.map(set => `${set.a}-${set.b}`).join(", ") ?? "",
    status: match.status
  }));
  return { tournament: { id: tournament.id, title: tournament.title, format: tournament.format, matchFormat: tournament.matchFormat }, standings, matches };
}

export function tournamentReportCsv(tournament: Tournament): string {
  const report = tournamentReport(tournament);
  const escape = (value: unknown) => {
    const text = String(value ?? "");
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines: unknown[][] = [["Giải đấu", report.tournament.title], ["Thể thức", report.tournament.format], [], ["Trận", "Vòng", "Bảng", "VĐV/Đội A", "VĐV/Đội B", "Thời gian", "Sân", "Tỷ số", "Người thắng", "Trạng thái"]];
  for (const match of report.matches) lines.push([match.id, match.round, match.group, match.entrantA, match.entrantB, match.scheduledAt, match.court, match.score, match.winner, match.status]);
  for (const group of report.standings) {
    lines.push([], [group.group], ["Hạng", "VĐV/Đội", "Trận", "Thắng", "Thua", "Điểm trận", "Hiệu số set", "Hiệu số điểm"]);
    for (const row of group.rows) lines.push([row.rank, row.name, row.played, row.won, row.lost, row.matchPoints, row.setsFor - row.setsAgainst, row.pointsFor - row.pointsAgainst]);
  }
  return "\uFEFF" + lines.map(row => row.map(escape).join(",")).join("\r\n");
}
