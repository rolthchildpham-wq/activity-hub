import { required } from "../../core/validation";
import { rankRunners, validateRunnerResult, type RunnerResult } from "../running/results";
import { summarizeAttempts, type Attempt } from "../shuttle/results";
import { rubricTotal, type Criterion, type Mark } from "../rubric/scoring";
import type { SportModule } from "../../core/domain";
import { vNextSportProfile } from "../sport-profiles";

export type IndividualModule = "running" | "shuttle" | "cooking" | "handmade";
export interface ActivityParticipant { id: string; name: string; bib?: string }
export interface JudgedResult { participantId: string; marks: Mark[]; total: number }
export interface RunningRaceConfig { distance: "3K" | "5K" | "10K" | "RELAY_4X400"; timingMethod: "GUN_TIME" | "CHIP_TIME"; stage: "HEAT" | "QUALIFY" | "FINAL" }
export interface ShuttleCompetitionConfig { category: string; stage: string; format: string }
export interface ActivityProgram {
  eventId: string; module: IndividualModule; title: string;
  runningConfig?: RunningRaceConfig;
  shuttleConfig?: ShuttleCompetitionConfig;
  participants: ActivityParticipant[]; criteria: Criterion[];
  runnerResults: RunnerResult[]; attempts: Attempt[]; judgedResults: JudgedResult[];
}
export interface ActivityStanding { participantId: string; name: string; rank: number; result: string; score: number }

export function createActivityProgram(input: {
  eventId: string; module: SportModule; title: string; participants: ActivityParticipant[];
  criteria?: Criterion[];
  runningConfig?: RunningRaceConfig;
  shuttleConfig?: ShuttleCompetitionConfig;
}): ActivityProgram {
  if (!["running", "shuttle", "cooking", "handmade"].includes(input.module)) throw new Error("Module không hỗ trợ.");
  required(input.eventId, "Mã hoạt động"); required(input.title, "Tên hoạt động");
  if (!input.participants.length) throw new Error("Cần ít nhất một người/đội tham gia.");
  const ids = new Set<string>();
  for (const p of input.participants) {
    required(p.id, "Mã người tham gia"); required(p.name, "Tên người tham gia");
    if (ids.has(p.id)) throw new Error("Mã người tham gia bị trùng.");
    ids.add(p.id);
  }
  if (input.module === "running") {
    const bibs = input.participants.map(p => required(p.bib ?? "", "Số bib"));
    if (new Set(bibs).size !== bibs.length) throw new Error("Số bib bị trùng.");
  }
  const profile = vNextSportProfile(input.module as IndividualModule);
  if (input.module === "shuttle" && input.shuttleConfig) {
    if (!(profile.categories as readonly string[]).includes(input.shuttleConfig.category)) throw new Error("Hạng mục đá cầu không hợp lệ.");
    if (!(profile.stages as readonly string[]).includes(input.shuttleConfig.stage)) throw new Error("Vòng thi đá cầu không hợp lệ.");
    if (!(profile.formats as readonly string[]).includes(input.shuttleConfig.format)) throw new Error("Thể thức đá cầu không hợp lệ.");
  }
  const criteria = input.criteria ?? profile.rubric?.map(item => ({ id: item.key, label: item.label, weight: item.weight, max: 10 })) ?? [];
  if (input.module === "cooking" || input.module === "handmade") {
    if (!criteria.length) throw new Error("Cần cấu hình tiêu chí chấm điểm.");
    rubricTotal(criteria, criteria.map(c => ({ criterionId: c.id, score: 0 })));
  }
  if (input.module === "running" && input.runningConfig) {
    const validDistances = ["3K", "5K", "10K", "RELAY_4X400"];
    const validTiming = ["GUN_TIME", "CHIP_TIME"];
    const validStages = ["HEAT", "QUALIFY", "FINAL"];
    if (!validDistances.includes(input.runningConfig.distance) || !validTiming.includes(input.runningConfig.timingMethod) || !validStages.includes(input.runningConfig.stage)) {
      throw new Error("Cấu hình cự ly, phương thức tính giờ hoặc vòng chạy không hợp lệ.");
    }
  }
  return { eventId: input.eventId, module: input.module as IndividualModule, title: input.title.trim(),
    ...(input.module === "running" && input.runningConfig ? { runningConfig: { ...input.runningConfig } } : {}),
    ...(input.module === "shuttle" && input.shuttleConfig ? { shuttleConfig: { ...input.shuttleConfig } } : {}),
    participants: input.participants.map(p => ({ ...p, name: p.name.trim(), bib: p.bib?.trim() })),
    criteria: criteria.map(c => ({ ...c })), runnerResults: [], attempts: [], judgedResults: [] };
}

export function recordRunner(program: ActivityProgram, result: RunnerResult): ActivityProgram {
  if (program.module !== "running") throw new Error("Không phải hoạt động chạy bộ.");
  if (!program.participants.some(p => p.id === result.participantId)) throw new Error("Vận động viên không tồn tại.");
  if (program.runnerResults.some(r => r.participantId === result.participantId)) throw new Error("Kết quả đã được ghi.");
  const participant = program.participants.find(p => p.id === result.participantId)!;
  if (participant.bib !== result.bib) throw new Error("Số bib không khớp.");
  return { ...program, runnerResults: [...program.runnerResults, validateRunnerResult(result)] };
}

/** Replace a participant's timing/status record, or add it when no result exists yet. */
export function updateRunnerResult(program: ActivityProgram, result: RunnerResult): ActivityProgram {
  if (program.module !== "running") throw new Error("Không phải hoạt động chạy bộ.");
  if (!program.participants.some(p => p.id === result.participantId)) throw new Error("Vận động viên không tồn tại.");
  const participant = program.participants.find(p => p.id === result.participantId)!;
  if (participant.bib !== result.bib) throw new Error("Số bib không khớp.");
  const validated = validateRunnerResult(result);
  const exists = program.runnerResults.some(r => r.participantId === result.participantId);
  return {
    ...program,
    runnerResults: exists
      ? program.runnerResults.map(r => r.participantId === result.participantId ? validated : r)
      : [...program.runnerResults, validated]
  };
}

export function recordShuttleAttempt(program: ActivityProgram, attempt: Attempt): ActivityProgram {
  if (program.module !== "shuttle") throw new Error("Không phải nội dung đá cầu / shuttle.");
  if (!program.participants.some(p => p.id === attempt.participantId)) throw new Error("Người tham gia không tồn tại.");
  if (program.attempts.some(a => a.participantId === attempt.participantId && a.attempt === attempt.attempt)) throw new Error("Lượt thi đã tồn tại.");
  const attempts = [...program.attempts, { ...attempt }];
  summarizeAttempts(attempts);
  return { ...program, attempts };
}

export function updateShuttleAttempt(program: ActivityProgram, attempt: Attempt): ActivityProgram {
  if (program.module !== "shuttle") throw new Error("Không phải nội dung đá cầu / shuttle.");
  if (!program.participants.some(p => p.id === attempt.participantId)) throw new Error("Người tham gia không tồn tại.");
  const key = (row: Attempt) => row.participantId + "|" + row.attempt;
  if (!program.attempts.some(row => key(row) === key(attempt))) throw new Error("Lượt thi cần cập nhật không tồn tại.");
  const attempts = program.attempts.map(row => key(row) === key(attempt) ? { ...attempt } : row);
  summarizeAttempts(attempts);
  return { ...program, attempts };
}

export function recordJudging(program: ActivityProgram, participantId: string, marks: Mark[]): ActivityProgram {
  if (program.module !== "cooking" && program.module !== "handmade") throw new Error("Module không sử dụng rubric.");
  if (!program.participants.some(p => p.id === participantId)) throw new Error("Người/đội tham gia không tồn tại.");
  if (program.judgedResults.some(r => r.participantId === participantId)) throw new Error("Kết quả chấm đã được khóa.");
  const total = rubricTotal(program.criteria, marks);
  return { ...program, judgedResults: [...program.judgedResults, { participantId, marks: marks.map(m => ({ ...m })), total }] };
}

export function activityStandings(program: ActivityProgram): ActivityStanding[] {
  if (program.module === "running") {
    const ranked = rankRunners(program.runnerResults);
    const finishers = ranked.map(r => ({ participantId: r.participantId, name: program.participants.find(p => p.id === r.participantId)?.name ?? r.participantId, rank: r.rank, result: r.elapsedMs + " ms", score: -r.elapsedMs }));
    const nonFinishers = program.runnerResults.filter(r => r.status !== "finished").map(r => ({ participantId:r.participantId, name:program.participants.find(p=>p.id===r.participantId)?.name??r.participantId, rank:0, result:r.status.toUpperCase(), score:Number.NEGATIVE_INFINITY }));
    return [...finishers, ...nonFinishers];
  }
  if (program.module === "shuttle") {
    const ranked = summarizeAttempts(program.attempts);
    return ranked.map(r => ({ participantId: r.participantId, name: program.participants.find(p => p.id === r.participantId)?.name ?? r.participantId, rank: r.rank, result: String(r.best), score: r.best }));
  }
  return [...program.judgedResults].sort((a,b) => b.total-a.total || a.participantId.localeCompare(b.participantId))
    .map((r,i) => ({ participantId:r.participantId, name:program.participants.find(p=>p.id===r.participantId)?.name??r.participantId, rank:i+1, result:r.total.toFixed(2), score:r.total }));
}

export function activityCsv(program: ActivityProgram): string {
  const rows = [["Hạng","Mã","Tên","Kết quả","Điểm"], ...activityStandings(program).map(r => [r.rank,r.participantId,r.name,r.result,Number.isFinite(r.score)?r.score:""])];
  return "\uFEFF" + rows.map(row => row.map(v => { const s=String(v??""); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g,'""') + '"' : s; }).join(",")).join("\r\n");
}
