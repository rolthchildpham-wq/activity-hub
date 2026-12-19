/* TOPKEY Rule Engine — Separate rules for 7 sports + VLog 2026 */
window.TopkeyRules = (function () {
  const MATCH_STATUSES = [
    "SCHEDULED", "CHECK_IN", "READY", "CALLED", "LIVE",
    "SUSPENDED", "FINISHED", "WALKOVER", "RETIRED", "DISQUALIFIED", "CANCELLED"
  ];

  const SPORTS = {
    badminton: {
      id: "badminton", name: "Cầu lông", icon: "🏸",
      version: "VNext · schemaVersion: 3",
      root: "topkey_badminton_vnext_2026",
      schemaVersion: 3,
      type: "sets",
      durationMin: 35,
      restMin: 20,
      categories: ["Đơn Nam", "Đơn Nữ", "Đôi Nam", "Đôi Nữ", "Đôi Nam-Nữ"],
      formats: [
        { code: "BEST_OF_3_21_SWITCH_10", label: "3 set 21 điểm (đổi sân 10)", sets: [21, 21, 21], switchAt: 10, winBy: 2, capPoints: 30, setsToWin: 2 },
        { code: "SETS_21_21_15_SWITCH_7", label: "21-21-15 (đổi sân 7)", sets: [21, 21, 15], switchAt: 7, winBy: 2, capPoints: 30, setsToWin: 2 },
        { code: "BEST_OF_3_15_SWITCH_7", label: "3 set 15 điểm (đổi sân 7)", sets: [15, 15, 15], switchAt: 7, winBy: 2, capPoints: 30, setsToWin: 2 }
      ],
      defaultFormat: "BEST_OF_3_21_SWITCH_10",
      winPts: 2, drawPts: 0, lossPts: 0,
      desc: "Đơn/Đôi Nam/Nữ/Mix, nhiều sân, trọng tài, Smart Scheduler, tỷ số, BXH, Live, BLV, tài chính."
    },
    football: {
      id: "football", name: "Bóng đá", icon: "⚽",
      version: "VNext · Rule Engine",
      root: "topkey_football_vnext_2026",
      schemaVersion: 1,
      type: "goals",
      durationMin: 60,
      restMin: 120,
      categories: ["Nam Sân 5", "Nam Sân 7", "Nam Sân 11", "Nữ Sân 5", "Nữ Sân 7"],
      winPts: 3, drawPts: 1, lossPts: 0,
      desc: "Sân 5/7/11 Nam/Nữ, check-in, vòng tròn, loại trực tiếp, bàn thắng, BXH, Live."
    },
    volleyball: {
      id: "volleyball", name: "Bóng chuyền", icon: "🏐",
      version: "VNext · Rule Engine",
      root: "topkey_volleyball_vnext_2026",
      schemaVersion: 1,
      type: "sets",
      durationMin: 75,
      restMin: 60,
      categories: ["Nam 6v6", "Nữ 6v6", "Mix 6v6", "Phong trào 6v6"],
      formats: [
        { code: "BEST_OF_5_25_15", label: "Best-of-5 (25-25-25-25-15)", sets: [25, 25, 25, 25, 15], switchAt: 8 }
      ],
      defaultFormat: "BEST_OF_5_25_15",
      winPts: 3, drawPts: 0, lossPts: 0,
      desc: "Nam/Nữ/Mix/Phong trào 6v6, đội hình, Best-of-5, chấm set cách biệt 2 điểm, BXH."
    },
    running: {
      id: "running", name: "Chạy bộ", icon: "🏃",
      version: "VNext · Rule Engine",
      root: "topkey_running_vnext_2026",
      schemaVersion: 1,
      type: "time",
      durationMin: 45,
      restMin: 30,
      categories: ["3K Nam", "3K Nữ", "5K Nam", "5K Nữ", "10K Nam", "10K Nữ", "Tiếp sức 4×400m"],
      desc: "Cá nhân/Tiếp sức 3K/5K/10K/4×400m. Mass Start, Time Trial, Heats + Final, Gun/Chip Time."
    },
    handmade: {
      id: "handmade", name: "DIY / Handmade", icon: "🧶",
      version: "VNext · Rubric 100",
      root: "topkey_handmade_vnext_2026",
      schemaVersion: 1,
      type: "rubric",
      durationMin: 15,
      restMin: 0,
      categories: ["DIY", "Handmade", "Recycle", "Open"],
      rubric: [
        { key: "creativity", label: "Sáng tạo / Ý tưởng", max: 30 },
        { key: "craft", label: "Kỹ thuật / Hoàn thiện", max: 30 },
        { key: "aesthetic", label: "Thẩm mỹ", max: 20 },
        { key: "utility", label: "Công năng / Bền vững", max: 20 }
      ],
      desc: "Cá nhân/đội, khu trưng bày, lượt chấm giám khảo theo Rubric 100 điểm."
    },
    shuttle: {
      id: "shuttle", name: "Đá cầu", icon: "🪶",
      version: "VNext · Rule Engine",
      root: "topkey_shuttle_vnext_2026",
      schemaVersion: 1,
      type: "sets",
      durationMin: 30,
      restMin: 20,
      categories: ["Đơn Nam", "Đơn Nữ", "Đôi Nam", "Đôi Nữ", "Đôi Nam-Nữ", "Đồng đội"],
      formats: [
        { code: "BEST_OF_3_21", label: "Best-of-3 (21 điểm/set)", sets: [21, 21, 21], switchAt: 11 }
      ],
      defaultFormat: "BEST_OF_3_21",
      winPts: 2, drawPts: 0, lossPts: 0,
      desc: "Đơn/Đôi Nam/Nữ/Mix/Đồng đội. Set rally point 21 điểm, sân, trọng tài, BXH, Live."
    },
    cooking: {
      id: "cooking", name: "Nấu ăn", icon: "👨‍🍳",
      version: "VNext · Rubric 100",
      root: "topkey_cooking_vnext_2026",
      schemaVersion: 1,
      type: "rubric",
      durationMin: 90,
      restMin: 15,
      categories: ["Món chính", "Tráng miệng", "Đồ uống", "Combo đội", "Open"],
      rubric: [
        { key: "hygiene", label: "Tổ chức / Vệ sinh / Thời gian", max: 25 },
        { key: "technique", label: "Kỹ thuật / Thực hiện", max: 25 },
        { key: "taste", label: "Hương vị / Kết cấu", max: 50 }
      ],
      desc: "Đội thi/cá nhân, bếp/khu thi, ca thi, lượt chấm giám khảo theo Rubric 100 điểm."
    },
    vlog: {
      id: "vlog", name: "VLog 2026", icon: "🎬",
      version: "Cuộc thi nội bộ",
      root: "topkey_vlog2026",
      schemaVersion: 1,
      type: "vlog",
      durationMin: 0,
      restMin: 0,
      categories: ["VLog TikTok"],
      weights: { views: 0.4, likes: 0.35, shares: 0.25 },
      desc: "Bài dự thi TikTok, thống kê lượt xem/thích/chia sẻ, bảng xếp hạng điểm có trọng số."
    }
  };

  function getSportFormat(sportId, formatCode) {
    const sport = SPORTS[sportId];
    if (!sport || !Array.isArray(sport.formats)) return null;
    const code = formatCode || sport.defaultFormat;
    return sport.formats.find((format) => format.code === code) || null;
  }

  function validateSetScore(a, b, target, winBy = 2, capPoints = null) {
    const A = Number(a), B = Number(b), T = Number(target), W = Number(winBy || 2);
    const cap = capPoints === null || capPoints === undefined ? null : Number(capPoints);
    if (![A, B, T, W].every(Number.isFinite) || !Number.isInteger(A) || !Number.isInteger(B) || A < 0 || B < 0 || T < 1 || W < 1) {
      return { valid: false, reason: "Điểm phải là số nguyên không âm và đúng thể thức." };
    }
    if (A === B) return { valid: false, reason: "Một set không thể hòa điểm." };
    const high = Math.max(A, B), margin = Math.abs(A - B);
    if (cap !== null && (!Number.isFinite(cap) || cap < T || high > cap)) {
      return { valid: false, reason: "Điểm vượt quá giới hạn tối đa của set." };
    }
    if (high < T) return { valid: false, reason: "Chưa đạt điểm mục tiêu của set." };
    if (cap !== null && high === cap) {
      if (margin < 1) return { valid: false, reason: "Ở điểm trần phải có đội dẫn trước." };
    } else if (margin < W) {
      return { valid: false, reason: "Phải thắng cách biệt ít nhất " + W + " điểm." };
    }
    return { valid: true, winner: A > B ? "A" : "B" };
  }

  function computeStandings(sportId, teams, matches, categoryFilter) {
    const sport = SPORTS[sportId];
    if (!sport) return [];
    const list = (teams || []).filter((t) => !categoryFilter || categoryFilter === "ALL" || t.category === categoryFilter);

    if (sport.type === "rubric") {
      return list.map((t) => ({ ...t, totalScore: Number(t.rubricTotal || 0), explain: "Điểm Rubric 100 từ giám khảo" }))
        .sort((a, b) => b.totalScore - a.totalScore);
    }
    if (sport.type === "time") {
      return list.map((t) => ({ ...t, timeSec: t.timeSec != null ? Number(t.timeSec) : 999999, explain: t.timeSec != null ? "Xếp theo thời gian thấp nhất" : "Chưa có thành tích" }))
        .sort((a, b) => a.timeSec - b.timeSec);
    }
    if (sport.type === "vlog") {
      const w = sport.weights;
      return list.map((t) => {
        const score = (Number(t.views || 0) / 100) * w.views + Number(t.likes || 0) * w.likes + Number(t.shares || 0) * w.shares;
        return { ...t, weightedScore: Number(score.toFixed(2)), explain: "Điểm trọng số Views/Likes/Shares" };
      }).sort((a, b) => b.weightedScore - a.weightedScore);
    }

    const rows = {};
    list.forEach((t) => {
      rows[t.id] = { ...t, withdrawn: !!t.withdrawn || String(t.status || "").toUpperCase() === "WITHDRAWN", played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, diff: 0, pts: 0, setWon: 0, setLost: 0, setDiff: 0, miniPts: 0, miniSetDiff: 0, miniPointDiff: 0, explain: "" };
    });
    const anomalies = [];
    const eligible = [];
    const seenIds = new Set(), seenPairs = new Set();
    const countedStatuses = new Set(["FINISHED", "WALKOVER", "RETIRED", "DISQUALIFIED"]);
    const statusPriority = { FINISHED: 4, WALKOVER: 3, RETIRED: 2, DISQUALIFIED: 1 };
    const orderedMatches = (matches || []).slice().sort((a, b) => (statusPriority[String(b?.status || "").toUpperCase()] || 0) - (statusPriority[String(a?.status || "").toUpperCase()] || 0) || Date.parse(b?.finishedAt || b?.updatedAt || b?.createdAt || 0) - Date.parse(a?.finishedAt || a?.updatedAt || a?.createdAt || 0));
    for (const m of orderedMatches) {
      const round = String(m?.round || m?.stage || "").toUpperCase();
      const isGroup = ["GROUP", "ROUND_ROBIN", "GROUP_STAGE", "GROUP_ROUND"].includes(round) || (!round && !!m?.groupId);
      if (!m || !isGroup) continue;
      const status = String(m.status || "").toUpperCase();
      if (!countedStatuses.has(status)) continue;
      if (m.id && seenIds.has(String(m.id))) continue;
      const a = rows[m.teamAId], b = rows[m.teamBId];
      if (!a || !b) continue;
      if (categoryFilter && categoryFilter !== "ALL" && m.category && m.category !== categoryFilter) continue;
      const pairKey = [m.category || a.category || "", m.groupId || "", round, [String(m.teamAId), String(m.teamBId)].sort().join("|")].join("::");
      if (seenPairs.has(pairKey)) { anomalies.push({ type: "DUPLICATE_GROUP_PAIR", matchId: m.id || "", pairKey }); continue; }
      let winnerId = m.winnerId || "";
      if (!winnerId && status === "WALKOVER" && m.walkoverTeamId) winnerId = m.walkoverTeamId === m.teamAId ? m.teamBId : m.teamAId;
      if (!winnerId && status === "RETIRED" && m.retiredTeamId) winnerId = m.retiredTeamId === m.teamAId ? m.teamBId : m.teamAId;
      if (!winnerId && status === "DISQUALIFIED" && m.disqualifiedTeamId) winnerId = m.disqualifiedTeamId === m.teamAId ? m.teamBId : m.teamAId;
      if (!winnerId && status === "FINISHED" && Number(m.scoreA || 0) !== Number(m.scoreB || 0)) winnerId = Number(m.scoreA || 0) > Number(m.scoreB || 0) ? m.teamAId : m.teamBId;
      if (status === "FINISHED" && sport.type !== "sets" && Number(m.scoreA || 0) === Number(m.scoreB || 0)) winnerId = "DRAW";
      if (winnerId !== "DRAW" && winnerId !== m.teamAId && winnerId !== m.teamBId) {
        anomalies.push({ type: "MISSING_WINNER", matchId: m.id || "", status });
        continue;
      }
      if (m.id) seenIds.add(String(m.id));
      seenPairs.add(pairKey);
      eligible.push({ match: m, status, winnerId, a, b });
    }

    const award = (status, isWinner) => {
      if (!isWinner) return Number(sport.lossPts || 0);
      return Number(status === "WALKOVER" ? (sport.walkoverWinPts ?? sport.winPts) : sport.winPts || 0);
    };
    const addResult = (entry, miniOnly = false, tiedIds = null) => {
      const { match: m, status, winnerId, a, b } = entry;
      const sets = Array.isArray(m.sets) ? m.sets : [];
      const setA = Number(m.scoreA ?? sets.filter((s) => Number(s.a) > Number(s.b)).length ?? 0);
      const setB = Number(m.scoreB ?? sets.filter((s) => Number(s.b) > Number(s.a)).length ?? 0);
      const pointsA = sets.reduce((sum, s) => sum + Number(s.a || 0), 0);
      const pointsB = sets.reduce((sum, s) => sum + Number(s.b || 0), 0);
      const goalA = sport.type === "sets" ? pointsA : Number(m.scoreA || 0);
      const goalB = sport.type === "sets" ? pointsB : Number(m.scoreB || 0);
      const winA = winnerId === m.teamAId, winB = winnerId === m.teamBId;
      if (!miniOnly) {
        a.played++; b.played++;
        a.gf += goalA; a.ga += goalB; b.gf += goalB; b.ga += goalA;
        a.setWon += setA; a.setLost += setB; b.setWon += setB; b.setLost += setA;
        if (winnerId === "DRAW") { a.drawn++; b.drawn++; a.pts += Number(sport.drawPts || 0); b.pts += Number(sport.drawPts || 0); }
        else if (winA) { a.won++; b.lost++; a.pts += award(status, true); b.pts += award(status, false); }
        else { b.won++; a.lost++; b.pts += award(status, true); a.pts += award(status, false); }
      } else {
        if (tiedIds.has(m.teamAId) && tiedIds.has(m.teamBId)) {
          if (winnerId === "DRAW") { a.miniPts += Number(sport.drawPts || 0); b.miniPts += Number(sport.drawPts || 0); }
          else if (winA) { a.miniPts += award(status, true); b.miniPts += award(status, false); }
          else { b.miniPts += award(status, true); a.miniPts += award(status, false); }
          a.miniSetDiff += setA - setB; b.miniSetDiff += setB - setA;
          a.miniPointDiff += goalA - goalB; b.miniPointDiff += goalB - goalA;
        }
      }
    };
    eligible.forEach((entry) => addResult(entry, false));
    Object.values(rows).forEach((r) => { r.diff = r.gf - r.ga; r.setDiff = r.setWon - r.setLost; });
    const pointGroups = new Map();
    Object.values(rows).forEach((r) => { const key = String(r.pts); if (!pointGroups.has(key)) pointGroups.set(key, []); pointGroups.get(key).push(r); });
    for (const group of pointGroups.values()) {
      if (group.length < 2) continue;
      const tiedIds = new Set(group.map((r) => r.id));
      group.forEach((r) => { r.miniPts = 0; r.miniSetDiff = 0; r.miniPointDiff = 0; });
      eligible.forEach((entry) => addResult(entry, true, tiedIds));
    }
    const result = Object.values(rows).sort((a, b) => {
      if (!!a.withdrawn !== !!b.withdrawn) return a.withdrawn ? 1 : -1;
      return b.pts - a.pts || b.miniPts - a.miniPts || b.miniSetDiff - a.miniSetDiff || b.miniPointDiff - a.miniPointDiff ||
        b.setDiff - a.setDiff || b.diff - a.diff || b.won - a.won || String(a.name).localeCompare(String(b.name), "vi");
    }).map((r) => ({ ...r, rankingEligible: !r.withdrawn, explain: r.withdrawn ? "Bỏ cuộc · không đủ điều kiện xếp hạng" : `Điểm ${r.pts} · đối đầu ${r.miniPts} · hiệu số set ${r.setDiff >= 0 ? "+" : ""}${r.setDiff} · hiệu số điểm ${r.diff >= 0 ? "+" : ""}${r.diff}` }));
    result.anomalies = anomalies;
    return result;
  }

  return { SPORTS, MATCH_STATUSES, getSportFormat, validateSetScore, computeStandings };
})();
