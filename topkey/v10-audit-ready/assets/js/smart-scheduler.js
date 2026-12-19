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
    // Format: TEAM_ID:2026-12-20,2026-12-21 (one per line)
    const map = {};
    (raw || "").split(/\r?\n/).forEach((line) => {
      const idx = line.indexOf(":");
      if (idx === -1) return;
      const key = line.slice(0, idx).trim();
      const dates = parseDateList(line.slice(idx + 1));
      if (key && dates.length) map[key] = new Set(dates);
    });
    return map;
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

  function previewSchedule(sport, state, opts) {
    const excludedTeamsSet = new Set(opts.excludedTeamIds || []);
    const selectedTeams = state.teams.filter(
      (t) => opts.selectedTeamIds.includes(t.id) && !t.withdrawn && !excludedTeamsSet.has(t.id)
    );
    const lockedSet = new Set(parseDateList(opts.lockedDates));
    const excludedSet = new Set(parseDateList(opts.excludedDates));
    const busyMap = parseBusyMap(opts.busyDatesText);
    const excMap = { ...(opts.teamExceptionsMap || {}), ...parseExceptionsMap(opts.teamExceptionsText) };

    const allDays = dateRange(opts.startDate, opts.endDate).filter(
      (d) => !lockedSet.has(d) && !excludedSet.has(d)
    );
    // Prioritize preferred date range first, then remaining days
    const prefDays = (opts.prefStartDate && opts.prefEndDate)
      ? dateRange(opts.prefStartDate, opts.prefEndDate).filter((d) => allDays.includes(d))
      : [];
    const days = [...prefDays, ...allDays.filter((d) => !prefDays.includes(d))];

    const durationMin = Number(opts.durationMin || sport.durationMin || 35);
    const minRestMin = Number(opts.minRestMin ?? sport.restMin ?? 20);
    const maxPerDay = Math.max(1, Number(opts.maxMatchesPerDay || 8));
    const defaultTeamLimit = Math.max(1, Number(opts.defaultTeamMaxPerDay || 2));
    const startMin = toMinutes(opts.startTime || "08:00");
    const endMinLimit = toMinutes(opts.endTime || "18:00");

    const pairings = buildPairings(selectedTeams, opts.format || "ROUND_ROBIN", opts.category, opts.round || "GROUP");
    const workingMatches = opts.keepExisting ? state.matches.map((m) => ({ ...m })) : [];
    const scheduled = [];
    const unscheduled = [];

    const existingCountByDay = {};
    workingMatches.forEach((m) => {
      existingCountByDay[m.date] = (existingCountByDay[m.date] || 0) + 1;
    });

    function countTeamMatchesOnDay(date, teamId) {
      let c = 0;
      workingMatches.forEach((m) => {
        if (m.date === date && (m.teamAId === teamId || m.teamBId === teamId)) c++;
      });
      return c;
    }

    pairings.forEach((p, idx) => {
      let placed = null;
      const limitA = excMap[p.teamA.id] || excMap[p.teamA.name] || defaultTeamLimit;
      const limitB = excMap[p.teamB.id] || excMap[p.teamB.name] || defaultTeamLimit;
      for (const day of days) {
        const dayCount = existingCountByDay[day] || 0;
        if (dayCount >= maxPerDay) continue;
        if (busyMap[p.teamA.id]?.has(day) || busyMap[p.teamB.id]?.has(day)) continue;
        if (busyMap[p.teamA.name]?.has(day) || busyMap[p.teamB.name]?.has(day)) continue;
        if (countTeamMatchesOnDay(day, p.teamA.id) >= limitA) continue;
        if (countTeamMatchesOnDay(day, p.teamB.id) >= limitB) continue;

        for (let t = startMin; t + durationMin <= endMinLimit; t += 15) {
          const endA = playerLastEnd(workingMatches, day, p.teamA.id);
          const endB = playerLastEnd(workingMatches, day, p.teamB.id);
          if (t - endA < minRestMin || t - endB < minRestMin) continue;

          for (const court of state.courts) {
            if (isCourtBusy(workingMatches, day, court.id, t, durationMin)) continue;
            placed = {
              id: "M-" + Date.now().toString(36) + "-" + idx,
              date: day,
              time: toHHMM(t),
              durationMin,
              dayOrder: dayCount + 1,
              courtId: court.id,
              courtName: court.name,
              round: p.round,
              category: p.category,
              teamAId: p.teamA.id,
              teamAName: p.teamA.name,
              teamBId: p.teamB.id,
              teamBName: p.teamB.name,
              scoreA: 0,
              scoreB: 0,
              status: "SCHEDULED",
              forced: false
            };
            break;
          }
          if (placed) break;
        }
        if (placed) break;
      }

      if (placed) {
        workingMatches.push(placed);
        scheduled.push(placed);
        existingCountByDay[placed.date] = (existingCountByDay[placed.date] || 0) + 1;
      } else {
        unscheduled.push({
          ...p,
          reason: "Vượt giới hạn trận/ngày, vướng ngày bận, hoặc không đủ thời gian nghỉ tối thiểu."
        });
      }
    });

    return { scheduled, unscheduled, days, durationMin, minRestMin, maxPerDay };
  }

  function optimizeDay(matches, date, startTime, durationMin, minRestMin) {
    // Only adjust SCHEDULED (not started, not LIVE, no score, not FINISHED)
    const isProtected = (m) => m.status !== "SCHEDULED" || Number(m.scoreA || 0) > 0 || Number(m.scoreB || 0) > 0;
    const dayMatches = matches.filter((m) => m.date === date);
    const fixed = dayMatches.filter(isProtected);
    const movable = dayMatches.filter((m) => !isProtected(m));

    // Greedy ordering to avoid back-to-back same team
    const ordered = [];
    const pool = [...movable];
    let lastTeams = new Set();
    while (pool.length) {
      let pickIdx = pool.findIndex((m) => !lastTeams.has(m.teamAId) && !lastTeams.has(m.teamBId));
      if (pickIdx === -1) pickIdx = 0;
      const m = pool.splice(pickIdx, 1)[0];
      ordered.push(m);
      lastTeams = new Set([m.teamAId, m.teamBId]);
    }

    // Assign sequential non-overlapping times per court
    const courtCursor = {};
    const baseStart = toMinutes(startTime || "08:00");
    const fixedMap = {};
    fixed.forEach((m) => {
      const end = toMinutes(m.time) + (m.durationMin || durationMin || 35);
      courtCursor[m.courtId] = Math.max(courtCursor[m.courtId] || baseStart, end + (minRestMin || 0));
      fixedMap[m.id] = m;
    });

    const updatedMovable = ordered.map((m, i) => {
      const dur = m.durationMin || durationMin || 35;
      const start = courtCursor[m.courtId] != null ? courtCursor[m.courtId] : baseStart;
      courtCursor[m.courtId] = start + dur + Math.min(10, minRestMin || 0);
      return { ...m, time: toHHMM(start), dayOrder: fixed.length + i + 1 };
    });

    return { fixed, updatedMovable };
  }

  return { previewSchedule, optimizeDay, parseDateList, toHHMM, toMinutes };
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
      if (!newMap.has(id) && m.status === "SCHEDULED") removedScheduled.push(id);
    });
    return { addedCount: added.length, updatedCount: updated.length, removedScheduledCount: removedScheduled.length, removedScheduledIds: removedScheduled };
  };
})();
