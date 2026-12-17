/* TOPKEY H97 Smart Scheduler integration for V4.
 * Keeps V4 storage/RBAC and existing preview/commit workflow intact.
 */
(() => {
  "use strict";
  const api = window.TopkeyScheduler;
  if (!api || typeof api.previewSchedule !== "function") {
    throw new Error("V4 base Smart Scheduler is not loaded");
  }
  if (api.__h97Integrated) return;
  const basePreview = api.previewSchedule;

  const norm = (v) => String(v || "").trim().toLocaleLowerCase("vi");
  const splitPeople = (team) => String(team?.members || "")
    .split(/[,;\n|]+/).map((x) => norm(x)).filter(Boolean);

  function parseDateRules(raw) {
    const map = new Map();
    String(raw || "").split(/\r?\n/).forEach((line) => {
      const i = line.indexOf(":");
      if (i < 1) return;
      const key = norm(line.slice(0, i));
      const dates = line.slice(i + 1).split(/[,\s;]+/).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
      if (key && dates.length) map.set(key, new Set(dates));
    });
    return map;
  }

  function parseLimits(raw) {
    const rules = [];
    String(raw || "").split(/\r?\n/).forEach((line) => {
      const p = line.trim().split(":");
      if (p.length === 2 && p[0].trim()) {
        const max = Number(p[1]);
        if (Number.isFinite(max)) rules.push({ key: norm(p[0]), from: "", to: "", max: Math.max(1, Math.min(4, max)) });
      } else if (p.length === 3 && p[0].trim()) {
        const range = p[1].split("..");
        const max = Number(p[2]);
        if (range.length === 2 && Number.isFinite(max) &&
            /^\d{4}-\d{2}-\d{2}$/.test(range[0]) && /^\d{4}-\d{2}-\d{2}$/.test(range[1])) {
          rules.push({ key: norm(p[0]), from: range[0], to: range[1], max: Math.max(1, Math.min(4, max)) });
        }
      }
    });
    return rules;
  }

  function minutes(value) {
    const [h, m] = String(value || "08:00").split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  }
  function hhmm(value) {
    return String(Math.floor(value / 60)).padStart(2, "0") + ":" + String(value % 60).padStart(2, "0");
  }
  function overlaps(list, start, end, rest) {
    return (list || []).some((x) => start < x.end + rest && end + rest > x.start);
  }

  api.previewSchedule = function previewScheduleH97(sport, state, opts) {
    const original = basePreview.call(api, sport, state, opts);
    const teams = state.teams.filter((t) => !t.withdrawn);
    const byId = new Map(teams.map((t) => [t.id, t]));
    const selected = new Set(opts.selectedTeamIds || []);
    const pairMap = new Map();

    (original.scheduled || []).forEach((m) => {
      if (!selected.has(m.teamAId) || !selected.has(m.teamBId)) return;
      const k = [m.teamAId, m.teamBId, m.category, m.round].join("|");
      pairMap.set(k, { teamA: byId.get(m.teamAId), teamB: byId.get(m.teamBId), category: m.category, round: m.round });
    });
    (original.unscheduled || []).forEach((p) => {
      const a = p.teamA?.id ? p.teamA : byId.get(p.teamAId);
      const b = p.teamB?.id ? p.teamB : byId.get(p.teamBId);
      if (!a || !b) return;
      const k = [a.id, b.id, p.category, p.round].join("|");
      pairMap.set(k, { teamA: a, teamB: b, category: p.category, round: p.round });
    });
    const pairs = [...pairMap.values()].filter((p) => p.teamA && p.teamB);
    const locked = new Set(String(opts.lockedDates || "").split(/[,\s;]+/).filter(Boolean));
    const excluded = new Set(String(opts.excludedDates || "").split(/[,\s;]+/).filter(Boolean));
    const days = (original.days || []).filter((d) => !locked.has(d) && !excluded.has(d));
    const courts = state.courts || [];
    const duration = Math.max(5, Number(opts.durationMin || sport.durationMin || 35));
    const rest = Math.max(0, Number(opts.minRestMin ?? sport.restMin ?? 20));
    const globalMax = Math.max(1, Number(opts.maxMatchesPerDay || 8));
    const start = minutes(opts.startTime);
    const endLimit = minutes(opts.endTime || "18:00");
    const teamBusy = parseDateRules(opts.busyDatesText);
    const personBusy = parseDateRules(opts.playerBusyText);
    const priority = parseDateRules(opts.priorityDatesText);
    const limits = parseLimits(opts.teamDailyLimitsText);
    const teamDayCount = new Map();
    const dayCount = new Map();
    const teamIntervals = new Map();
    const personIntervals = new Map();
    const courtIntervals = new Map();
    const key = (d, id) => d + "|" + id;
    const isProtected = (m) => m.status !== "SCHEDULED" ||
      Number(m.scoreA || 0) > 0 || Number(m.scoreB || 0) > 0;
    const fixed = (state.matches || []).filter((m) => opts.keepExisting || isProtected(m)).map((m) => ({ ...m }));

    function peopleForMatch(m) {
      const a = byId.get(m.teamAId);
      const b = byId.get(m.teamBId);
      return [...new Set([...(a ? splitPeople(a) : []), ...(b ? splitPeople(b) : [])])];
    }
    function addExisting(m) {
      if (!m.date || !m.time || !m.courtId) return;
      const s = minutes(m.time), e = s + Number(m.durationMin || duration);
      dayCount.set(m.date, (dayCount.get(m.date) || 0) + 1);
      [m.teamAId, m.teamBId].filter(Boolean).forEach((id) => {
        const k = key(m.date, id);
        teamDayCount.set(k, (teamDayCount.get(k) || 0) + 1);
        const arr = teamIntervals.get(k) || [];
        arr.push({ start: s, end: e }); teamIntervals.set(k, arr);
      });
      peopleForMatch(m).forEach((name) => {
        const k = key(m.date, name), arr = personIntervals.get(k) || [];
        arr.push({ start: s, end: e }); personIntervals.set(k, arr);
      });
      const ck = key(m.date, m.courtId), ca = courtIntervals.get(ck) || [];
      ca.push({ start: s, end: e }); courtIntervals.set(ck, ca);
    }
    fixed.forEach(addExisting);

    const maxFor = (team, day) => {
      const rule = limits.filter((x) => (x.key === norm(team.id) || x.key === norm(team.name)) &&
        (!x.from || (day >= x.from && day <= x.to))).slice(-1)[0];
      return rule ? rule.max : 1;
    };
    const priorityFor = (pair, day) => {
      const keys = [pair.teamA.id, pair.teamA.name, pair.teamB.id, pair.teamB.name].map(norm);
      return keys.some((k) => priority.get(k)?.has(day)) ? 1 : 0;
    };
    const busyFor = (pair, day) => {
      const ids = [pair.teamA.id, pair.teamA.name, pair.teamB.id, pair.teamB.name].map(norm);
      if (ids.some((k) => teamBusy.get(k)?.has(day))) return true;
      const people = [...new Set([...splitPeople(pair.teamA), ...splitPeople(pair.teamB)])];
      return people.some((p) => personBusy.get(p)?.has(day));
    };
    const orderedPairs = [...pairs].sort((a, b) =>
      Math.max(...days.map((d) => priorityFor(b, d)), 0) -
      Math.max(...days.map((d) => priorityFor(a, d)), 0)
    );
    const scheduled = [], unscheduled = [];
    for (const pair of orderedPairs) {
      let best = null;
      const people = [...new Set([...splitPeople(pair.teamA), ...splitPeople(pair.teamB)])];
      const candidateDays = [...days].sort((a, b) =>
        priorityFor(pair, b) - priorityFor(pair, a) ||
        (dayCount.get(a) || 0) - (dayCount.get(b) || 0) ||
        a.localeCompare(b)
      );
      for (const day of candidateDays) {
        if (busyFor(pair, day) || (dayCount.get(day) || 0) >= globalMax) continue;
        if ([pair.teamA, pair.teamB].some((t) => (teamDayCount.get(key(day, t.id)) || 0) >= maxFor(t, day))) continue;
        for (let t = start; t + duration <= endLimit; t += 15) {
          const peopleConflict = people.some((p) => overlaps(personIntervals.get(key(day, p)), t, t + duration, rest));
          if (peopleConflict) continue;
          const teamConflict = [pair.teamA.id, pair.teamB.id].some((id) =>
            overlaps(teamIntervals.get(key(day, id)), t, t + duration, rest));
          if (teamConflict) continue;
          const court = courts.find((c) => !overlaps(courtIntervals.get(key(day, c.id)), t, t + duration, 0));
          if (!court) continue;
          best = { date: day, time: hhmm(t), court };
          break;
        }
        if (best) break;
      }
      if (!best) {
        unscheduled.push({ ...pair, reason: "Không còn khung giờ hợp lệ: ngày bận, giới hạn trận/ngày, trùng người/đội/sân hoặc thiếu thời gian nghỉ." });
        continue;
      }
      const match = {
        id: "M-" + Date.now().toString(36) + "-" + scheduled.length,
        date: best.date, time: best.time, durationMin: duration,
        dayOrder: (dayCount.get(best.date) || 0) + 1,
        courtId: best.court.id, courtName: best.court.name,
        round: pair.round, category: pair.category,
        teamAId: pair.teamA.id, teamAName: pair.teamA.name,
        teamBId: pair.teamB.id, teamBName: pair.teamB.name,
        scoreA: 0, scoreB: 0, status: "SCHEDULED", forced: false
      };
      scheduled.push(match);
      addExisting(match);
    }
    return { scheduled, unscheduled, days, durationMin: duration, minRestMin: rest, maxPerDay: globalMax };
  };
  api.__h97Integrated = true;
  api.version = "V4-H97-TK9";
})();
