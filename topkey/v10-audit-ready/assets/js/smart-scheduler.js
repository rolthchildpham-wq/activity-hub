/* TOPKEY Smart Scheduler v3 — Full Rule-Compliant Scheduling Engine */
window.TopkeyScheduler = (function () {
  function parseDateList(str) {
    return (str || "")
      .split(/[,\s;]+/)
      .map((s) => s.trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));
  }

  function addDays(isoDate, days) {
    const d = new Date(isoDate + "T00:00:00");
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function dateRange(startDate, endDate) {
    const out = [];
    if (!startDate) return out;
    const end = endDate && endDate >= startDate ? endDate : startDate;
    let cur = startDate;
    let guard = 0;
    while (cur <= end && guard < 120) {
      out.push(cur);
      cur = addDays(cur, 1);
      guard++;
    }
    return out;
  }

  function toMinutes(hhmm) {
    const [h, m] = (hhmm || "08:00").split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  function toHHMM(mins) {
    const h = Math.floor(mins / 60) % 24;
    const m = mins % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  function parseBusyMap(raw) {
    // TEAM_ID:YYYY-MM-DD blocks the full day; TEAM_ID:YYYY-MM-DD@HH:MM-HH:MM blocks only that interval.
    const map = { times: {} };
    (raw || "").split(/\r?\n/).forEach((line) => {
      const idx = line.indexOf(":");
      if (idx === -1) return;
      const key = line.slice(0, idx).trim();
      if (!key) return;
      if (!map[key]) map[key] = new Set();
      line.slice(idx + 1).split(",").map((v) => v.trim()).filter(Boolean).forEach((token) => {
        const at = token.indexOf("@");
        if (at === -1) {
          parseDateList(token).forEach((date) => map[key].add(date));
          return;
        }
        const date = parseDateList(token.slice(0, at))[0];
        const range = token.slice(at + 1).split("-");
        if (!date || range.length !== 2) return;
        const start = toMinutes(range[0]), end = toMinutes(range[1]);
        if (end > start) (map.times[key] ||= []).push({ date, start, end });
      });
    });
    return map;
  }

  function isBusyAtTime(map, key, date, startMin, durationMin) {
    if (map?.[key]?.has(date)) return true;
    const endMin = startMin + durationMin;
    return (map?.times?.[key] || []).some((range) => range.date === date && startMin < range.end && endMin > range.start);
  }

  function buildPairings(teams, format, category, round) {
    const pairs = [];
    if (format === "KNOCKOUT") {
      for (let i = 0; i + 1 < teams.length; i += 2) {
        pairs.push({ teamA: teams[i], teamB: teams[i + 1], category, round: round || "KNOCKOUT" });
      }
    } else {
      // ROUND_ROBIN or GROUP_KNOCKOUT (group phase)
      for (let i = 0; i < teams.length; i++) {
        for (let j = i + 1; j < teams.length; j++) {
          pairs.push({ teamA: teams[i], teamB: teams[j], category, round: round || "GROUP" });
        }
      }
    }
    return pairs;
  }

  function playerLastEnd(matches, date, teamId) {
    let last = -9999;
    matches.forEach((m) => {
      if (m.date !== date) return;
      if (m.teamAId === teamId || m.teamBId === teamId) {
        const end = toMinutes(m.time) + (m.durationMin || 35);
        if (end > last) last = end;
      }
    });
    return last;
  }

  function isCourtBusy(matches, date, courtId, startMin, durationMin) {
    const endMin = startMin + durationMin;
    return matches.some((m) => {
      if (m.date !== date || m.courtId !== courtId) return false;
      const ms = toMinutes(m.time);
      const me = ms + (m.durationMin || durationMin);
      return startMin < me && endMin > ms;
    });
  }

  function parseExceptionsMap(raw) {
    // Format: TEAM_ID:3 (one per line) or teamId -> max matches/day (2-4)
    const map = {};
    (raw || "").split(/\r?\n/).forEach((line) => {
      const idx = line.indexOf(":");
      if (idx === -1) return;
      const key = line.slice(0, idx).trim();
      const val = Number(line.slice(idx + 1).trim());
      if (key && val >= 1 && val <= 10) map[key] = val;
    });
    return map;
  }

  function hasResultEvidence(m) {
    if (!m) return false;
    if (Number(m.scoreA || 0) > 0 || Number(m.scoreB || 0) > 0) return true;
    if (m.winnerId || m.startedAt || m.finishedAt || m.actualFinishedAt) return true;
    return Array.isArray(m.sets) && m.sets.some((s) => Number(s?.a || 0) > 0 || Number(s?.b || 0) > 0 || s?.finished === true);
  }

  function isProtectedMatch(m) {
    return String(m?.status || "").toUpperCase() !== "SCHEDULED" || hasResultEvidence(m) || m?.forced === true;
  }

  function blocksSchedule(m) {
    return !["CANCELLED", "CANCELED", "VOID"].includes(String(m?.status || "").toUpperCase());
  }

  function isTeamBusy(matches, date, teamId, startMin, durationMin, minRestMin) {
    const base = Date.parse(String(date) + "T00:00:00Z");
    const candidateStart = (Number.isFinite(base) ? base / 60000 : 0) + startMin;
    const candidateEnd = candidateStart + durationMin;
    const rest = Math.max(0, Number(minRestMin || 0));
    return (matches || []).some((m) => {
      if (!m?.date || (m.teamAId !== teamId && m.teamBId !== teamId)) return false;
      const otherBase = Date.parse(String(m.date) + "T00:00:00Z");
      const otherStart = (Number.isFinite(otherBase) ? otherBase / 60000 : 0) + toMinutes(m.time);
      const otherEnd = otherStart + Number(m.durationMin || durationMin || 35);
      return candidateStart < otherEnd + rest && candidateEnd + rest > otherStart;
    });
  }

  function previewSchedule(sport, state, opts) {
    const excludedTeamsSet = new Set(opts.excludedTeamIds || []);
    const selectedTeams = (state.teams || []).filter(
      (t) => opts.selectedTeamIds.includes(t.id) && !t.withdrawn && String(t.status || "").toUpperCase() !== "WITHDRAWN" && !excludedTeamsSet.has(t.id) &&
        (!opts.category || opts.category === "ALL" || t.category === opts.category)
    );
    const lockedSet = new Set(parseDateList(opts.lockedDates));
    const excludedSet = new Set(parseDateList(opts.excludedDates));
    const busyMap = parseBusyMap(opts.busyDatesText);
    const excMap = { ...(opts.teamExceptionsMap || {}), ...parseExceptionsMap(opts.teamExceptionsText) };
    const allDays = dateRange(opts.startDate, opts.endDate).filter((d) => !lockedSet.has(d) && !excludedSet.has(d));
    const prefDays = (opts.prefStartDate && opts.prefEndDate)
      ? dateRange(opts.prefStartDate, opts.prefEndDate).filter((d) => allDays.includes(d)) : [];
    const days = [...prefDays, ...allDays.filter((d) => !prefDays.includes(d))];
    const durationMin = Number(opts.durationMin || sport.durationMin || 35);
    const minRestMin = Number(opts.minRestMin ?? sport.restMin ?? 20);
    const maxPerDay = Math.max(1, Number(opts.maxMatchesPerDay || 8));
    const defaultTeamLimit = Math.max(1, Number(opts.defaultTeamMaxPerDay || 2));
    const startMin = toMinutes(opts.startTime || "08:00");
    const endMinLimit = toMinutes(opts.endTime || "18:00");
    const categories = opts.category && opts.category !== "ALL"
      ? [opts.category]
      : Array.from(new Set(selectedTeams.map((t) => t.category || "MIXED")));
    const pairings = categories.flatMap((category) =>
      buildPairings(selectedTeams.filter((t) => (t.category || "MIXED") === category), opts.format || "ROUND_ROBIN", category, opts.round || "GROUP")
    );
    const sourceMatches = (state.matches || []).map((m) => ({ ...m }));
    const workingMatches = (opts.keepExisting ? sourceMatches : sourceMatches.filter((m) => isProtectedMatch(m) && blocksSchedule(m))).filter(blocksSchedule);
    const scheduled = [], unscheduled = [];
    const existingCountByDay = {};
    workingMatches.forEach((m) => { if (m.date && blocksSchedule(m)) existingCountByDay[m.date] = (existingCountByDay[m.date] || 0) + 1; });
    function countTeamMatchesOnDay(date, teamId) {
      return workingMatches.filter((m) => m.date === date && (m.teamAId === teamId || m.teamBId === teamId)).length;
    }
    const existingPairKeys = new Set(workingMatches.filter(blocksSchedule).map((m) => [
      String(m.round || "GROUP").toUpperCase(), String(m.category || ""), [String(m.teamAId), String(m.teamBId)].sort().join("|")
    ].join("::")));
    pairings.forEach((p, idx) => {
      const pairKey = [String(p.round || "GROUP").toUpperCase(), String(p.category || ""), [String(p.teamA.id), String(p.teamB.id)].sort().join("|")].join("::");
      if (existingPairKeys.has(pairKey)) return;
      let placed = null;
      const limitA = excMap[p.teamA.id] || excMap[p.teamA.name] || defaultTeamLimit;
      const limitB = excMap[p.teamB.id] || excMap[p.teamB.name] || defaultTeamLimit;
      for (const day of days) {
        const dayCount = existingCountByDay[day] || 0;
        if (dayCount >= maxPerDay) continue;
        if (countTeamMatchesOnDay(day, p.teamA.id) >= limitA || countTeamMatchesOnDay(day, p.teamB.id) >= limitB) continue;
        for (let t = startMin; t + durationMin <= endMinLimit; t += 15) {
          if (isBusyAtTime(busyMap, p.teamA.id, day, t, durationMin) || isBusyAtTime(busyMap, p.teamB.id, day, t, durationMin) || isBusyAtTime(busyMap, p.teamA.name, day, t, durationMin) || isBusyAtTime(busyMap, p.teamB.name, day, t, durationMin)) continue;
          if (isTeamBusy(workingMatches, day, p.teamA.id, t, durationMin, minRestMin) || isTeamBusy(workingMatches, day, p.teamB.id, t, durationMin, minRestMin)) continue;
          for (const court of (state.courts || [])) {
            if (!court?.id || court.activeMatchId || ["DISABLED", "MAINTENANCE", "CLOSED", "BUSY", "LIVE", "OCCUPIED"].includes(String(court.status || "").toUpperCase())) continue;
            if (isCourtBusy(workingMatches, day, court.id, t, durationMin)) continue;
            placed = {
              id: "M-" + Date.now().toString(36) + "-" + idx,
              date: day, time: toHHMM(t), durationMin, dayOrder: dayCount + 1,
              courtId: court.id, courtName: court.name, round: p.round, category: p.category,
              teamAId: p.teamA.id, teamAName: p.teamA.name, teamBId: p.teamB.id, teamBName: p.teamB.name,
              scoreA: 0, scoreB: 0, status: "SCHEDULED", forced: false,
              ...(sport?.type === "sets" ? { formatProfile: state.settings?.format || sport.defaultFormat || "" } : {})
            };
            break;
          }
          if (placed) break;
        }
        if (placed) break;
      }
      if (placed) {
        workingMatches.push(placed);scheduled.push(placed);
        existingPairKeys.add(pairKey);
        existingCountByDay[placed.date] = (existingCountByDay[placed.date] || 0) + 1;
      } else {
        unscheduled.push({ ...p, reason: "Vượt giới hạn trận/ngày, vướng ngày bận, trùng sân/đội hoặc không đủ thời gian nghỉ tối thiểu." });
      }
    });
    return { scheduled, unscheduled, days, durationMin, minRestMin, maxPerDay, protectedCount: sourceMatches.filter(isProtectedMatch).length };
  }

  function optimizeDay(matches, date, startTime, durationMin, minRestMin, endTime, courts, busyDatesText) {
    const dayMatches = (matches || []).filter((m) => m.date === date);
    const fixed = dayMatches.filter(isProtectedMatch);
    const movable = dayMatches.filter((m) => !isProtectedMatch(m));
    const pool = [...movable].sort((a, b) => (a.dayOrder || 0) - (b.dayOrder || 0) || toMinutes(a.time) - toMinutes(b.time));
    const courtInventoryProvided = Array.isArray(courts) && courts.length > 0;
    const availableCourtIds = (courts || []).filter((c) => c?.id && !c.activeMatchId && !["DISABLED","MAINTENANCE","CLOSED","BUSY","LIVE","OCCUPIED"].includes(String(c.status || "").toUpperCase())).map((c) => c.id);
    const courtIds = courtInventoryProvided ? Array.from(new Set(availableCourtIds)) : Array.from(new Set(dayMatches.map((m) => m.courtId).filter(Boolean)));
    const baseStart = toMinutes(startTime || "08:00"), endLimit = toMinutes(endTime || "22:00");
    const busyMap = parseBusyMap(busyDatesText || "");
    const working = [...(matches || []).filter((m) => m.date !== date && blocksSchedule(m)).map((m) => ({ ...m })), ...fixed.filter(blocksSchedule).map((m) => ({ ...m }))], updatedMovable = [], unscheduled = [];
    for (const m of pool) {
      const dur = Number(m.durationMin || durationMin || 35);
      const preferredCourts = [m.courtId, ...courtIds.filter((id) => id !== m.courtId)].filter(Boolean);
      let placed = null;
      for (let t = baseStart; t + dur <= endLimit && !placed; t += 15) {
        if (isBusyAtTime(busyMap, m.teamAId, date, t, dur) || isBusyAtTime(busyMap, m.teamBId, date, t, dur) || isBusyAtTime(busyMap, m.teamAName, date, t, dur) || isBusyAtTime(busyMap, m.teamBName, date, t, dur)) continue;
        if (isTeamBusy(working, date, m.teamAId, t, dur, minRestMin) || isTeamBusy(working, date, m.teamBId, t, dur, minRestMin)) continue;
        for (const courtId of preferredCourts) {
          if (isCourtBusy(working, date, courtId, t, dur)) continue;
          placed = { ...m, time: toHHMM(t), courtId, dayOrder: 0 };
          break;
        }
      }
      if (placed) { working.push(placed);updatedMovable.push(placed); }
      else unscheduled.push(m);
    }
    const sorted = [...fixed, ...updatedMovable].sort((a, b) => toMinutes(a.time) - toMinutes(b.time) || String(a.courtId).localeCompare(String(b.courtId)));
    const order = new Map(sorted.map((m, i) => [m.id, i + 1]));
    const orderedFixed = fixed.map((m) => ({ ...m, dayOrder: m.dayOrder || order.get(m.id) }));
    const orderedMovable = updatedMovable.map((m) => ({ ...m, dayOrder: order.get(m.id) }));
    return { fixed: orderedFixed, updatedMovable: orderedMovable, unscheduled };
  }

  return { previewSchedule, optimizeDay, parseDateList, toHHMM, toMinutes, hasResultEvidence, isProtectedMatch, isTeamBusy, blocksSchedule, parseBusyMap, isBusyAtTime };
})();


(function () {
  if (!window.TopkeyScheduler) return;
  const SNAP_PREFIX = "TOPKEY_SCHED_SNAP::";
  window.TopkeyScheduler.createSnapshot = function (sportId, state) {
    const snap = {
      sportId,
      createdAt: new Date().toISOString(),
      matchCount: (state?.matches || []).length,
      matches: JSON.parse(JSON.stringify(state?.matches || []))
    };
    try { localStorage.setItem(SNAP_PREFIX + sportId, JSON.stringify(snap)); } catch (_) {}
    return snap;
  };
  window.TopkeyScheduler.getSnapshot = function (sportId) {
    try { return JSON.parse(localStorage.getItem(SNAP_PREFIX + sportId) || "null"); } catch (_) { return null; }
  };
  window.TopkeyScheduler.diffMatches = function (existingMatches, previewMatches) {
    const oldMap = new Map((existingMatches || []).map((m) => [m.id, m]));
    const newMap = new Map((previewMatches || []).map((m) => [m.id, m]));
    const added = [];
    const updated = [];
    const removedScheduled = [];
    newMap.forEach((m, id) => {
      if (!oldMap.has(id)) added.push(id);
      else if (JSON.stringify(oldMap.get(id)) !== JSON.stringify(m)) updated.push(id);
    });
    oldMap.forEach((m, id) => {
      if (!newMap.has(id) && !window.TopkeyScheduler.isProtectedMatch(m)) removedScheduled.push(id);
    });
    return { addedCount: added.length, updatedCount: updated.length, removedScheduledCount: removedScheduled.length, removedScheduledIds: removedScheduled };
  };
})();
