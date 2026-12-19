/* TOPKEY Test Data Builder v4 — Relational Test Data Configurator with Per-Sport Rules */
window.TopkeyTestBuilder = (function () {
  const SPORT_FORMAT_RULES = {
    badminton: {
      allowedFormats: ["GROUP", "KNOCKOUT", "ROUND_ROBIN", "MIXED"],
      defaultFormat: "GROUP",
      supportsDraw: false,
      ruleNote: "Cầu lông (3 set 21 điểm): không có tỷ số hòa; vòng bảng / vòng tròn / loại trực tiếp / hỗn hợp."
    },
    football: {
      allowedFormats: ["GROUP", "KNOCKOUT", "ROUND_ROBIN", "MIXED"],
      defaultFormat: "GROUP",
      supportsDraw: true,
      ruleNote: "Bóng đá (Sân 5/7/11): hỗ trợ kết quả thắng / hòa / thua; đủ vòng bảng, vòng tròn, loại trực tiếp, hỗn hợp."
    },
    volleyball: {
      allowedFormats: ["GROUP", "KNOCKOUT", "ROUND_ROBIN", "MIXED"],
      defaultFormat: "GROUP",
      supportsDraw: false,
      ruleNote: "Bóng chuyền (Best-of-5): không có hòa set/trận; hỗ trợ vòng bảng, loại trực tiếp, vòng tròn, hỗn hợp."
    },
    running: {
      allowedFormats: ["ROUND_ROBIN", "KNOCKOUT", "MIXED"],
      defaultFormat: "ROUND_ROBIN",
      supportsDraw: false,
      ruleNote: "Chạy bộ (Gun/Chip Time): xếp hạng theo thời gian thấp đến cao; tạo lượt chạy / vòng loại / hỗn hợp."
    },
    handmade: {
      allowedFormats: ["ROUND_ROBIN", "MIXED"],
      defaultFormat: "ROUND_ROBIN",
      supportsDraw: false,
      ruleNote: "DIY / Handmade (Rubric 100): chấm điểm giám khảo theo thang 100, không dùng tỷ số thắng/hòa/thua."
    },
    shuttle: {
      allowedFormats: ["GROUP", "KNOCKOUT", "ROUND_ROBIN", "MIXED"],
      defaultFormat: "GROUP",
      supportsDraw: false,
      ruleNote: "Đá cầu (3 set 21 điểm): không có hòa; hỗ trợ vòng bảng, vòng tròn, loại trực tiếp, hỗn hợp."
    },
    cooking: {
      allowedFormats: ["ROUND_ROBIN", "MIXED"],
      defaultFormat: "ROUND_ROBIN",
      supportsDraw: false,
      ruleNote: "Nấu ăn (Rubric 100): chấm điểm giám khảo theo thang 100; tạo ca thi và kết quả đánh giá."
    },
    vlog: {
      allowedFormats: ["ROUND_ROBIN", "MIXED"],
      defaultFormat: "ROUND_ROBIN",
      supportsDraw: false,
      ruleNote: "VLog 2026: sinh chỉ số Views / Likes / Shares và điểm trọng số (0.4 / 0.35 / 0.25)."
    }
  };

  function getSportRule(sportId) {
    return SPORT_FORMAT_RULES[sportId] || {
      allowedFormats: ["GROUP", "KNOCKOUT", "ROUND_ROBIN", "MIXED"],
      defaultFormat: "GROUP",
      supportsDraw: false,
      ruleNote: "Quy tắc cơ cấu giải chuẩn."
    };
  }

  function calculateMatchesCount(cfg) {
    const teams = Math.max(0, Number(cfg.teamsCount || 0));
    const groups = Math.max(1, Number(cfg.groupsCount || 1));
    const fmt = cfg.format || "GROUP";

    if (teams < 2) return 0;

    if (fmt === "ROUND_ROBIN") {
      return (teams * (teams - 1)) / 2;
    }
    if (fmt === "KNOCKOUT") {
      return Math.max(1, teams - 1);
    }
    if (fmt === "GROUP") {
      const base = Math.floor(teams / groups);
      const rem = teams % groups;
      let total = 0;
      for (let g = 0; g < groups; g++) {
        const n = base + (g < rem ? 1 : 0);
        if (n >= 2) total += (n * (n - 1)) / 2;
      }
      return total;
    }
    // MIXED (Vòng bảng + Loại trực tiếp bán kết/chung kết)
    const groupMatches = calculateMatchesCount({ ...cfg, format: "GROUP" });
    const koMatches = Math.min(Math.max(1, groups), Math.max(1, Math.floor(teams / 2)));
    return groupMatches + koMatches;
  }

  function groupLetter(idx) {
    return String.fromCharCode(65 + (idx % 26)) + (idx >= 26 ? Math.floor(idx / 26) : "");
  }

  function generateTestDataset(sportId, sportRuleObj, state, cfg, onProgress) {
    const rule = getSportRule(sportId);
    const testTag = cfg.testTag || "TEST_V4";
    const teamsCount = Math.max(0, Number(cfg.teamsCount || 0));
    const playersPerTeam = Math.max(0, Number(cfg.playersPerTeam || 0));
    const tournamentsCount = Math.max(1, Number(cfg.tournamentsCount || 1));
    const groupsCount = Math.max(1, Number(cfg.groupsCount || 1));
    const courtsCount = Math.max(1, Number(cfg.courtsCount || 2));
    const refereesCount = Math.max(1, Number(cfg.refereesCount || 2));
    const fmt = cfg.format || rule.defaultFormat;

    const autoMatches = calculateMatchesCount(cfg);
    const matchesCount = cfg.customMatches ? Math.max(0, Number(cfg.matchesCount || autoMatches)) : autoMatches;

    const totalSteps = 6;
    let step = 0;
    const tick = (label) => {
      step++;
      if (typeof onProgress === "function") {
        onProgress(Math.min(100, Math.round((step / totalSteps) * 100)), label);
      }
    };

    const created = {
      tournaments: [],
      courts: [],
      referees: [],
      teams: [],
      players: [],
      groups: [],
      matches: [],
      results: [],
      reports: []
    };

    // 1. Giải đấu
    if (cfg.groupsEnabled.tournaments) {
      for (let i = 1; i <= tournamentsCount; i++) {
        created.tournaments.push({
          id: `TOUR-${testTag}-${i}`,
          name: `${sportRuleObj.name} Test Cup #${i} [${testTag}]`,
          sportId,
          format: fmt,
          isTestData: true,
          testTag
        });
      }
      if (created.tournaments[0]) {
        state.settings.tournamentName = created.tournaments[0].name;
      }
    }
    tick("Khởi tạo giải đấu test...");

    // 2. Sân & Trọng tài
    if (cfg.groupsEnabled.courts) {
      for (let c = 1; c <= courtsCount; c++) {
        const courtObj = {
          id: `C-TEST-${c}`,
          name: `${sportId === "cooking" ? "Bếp" : sportId === "handmade" ? "Khu" : "Sân"} Test ${c}`,
          umpire: cfg.groupsEnabled.referees ? `Trọng tài Test ${((c - 1) % refereesCount) + 1}` : "Trọng tài 1",
          isTestData: true,
          testTag
        };
        created.courts.push(courtObj);
      }
      state.courts = [
        ...state.courts.filter((x) => !x.isTestData),
        ...created.courts
      ];
    }
    if (cfg.groupsEnabled.referees) {
      for (let r = 1; r <= refereesCount; r++) {
        created.referees.push({
          id: `REF-${testTag}-${r}`,
          name: `Trọng tài Test ${r}`,
          isTestData: true,
          testTag
        });
      }
    }
    tick("Tạo sân thi đấu & trọng tài...");

    // 3. Bảng đấu (A, B, C...)
    if (cfg.groupsEnabled.groups) {
      for (let g = 0; g < groupsCount; g++) {
        const code = groupLetter(g);
        created.groups.push({
          id: `GRP-${testTag}-${code}`,
          code,
          name: `Bảng ${code}`,
          isTestData: true,
          testTag
        });
      }
    }
    tick("Phân chia bảng đấu A, B, C...");

    // 4. Đội & VĐV liên kết theo bảng
    if (cfg.groupsEnabled.teams) {
      const cat = sportRuleObj.categories[0] || "Mở rộng";
      for (let t = 0; t < teamsCount; t++) {
        const grpIdx = groupsCount > 0 ? t % groupsCount : 0;
        const grpCode = groupLetter(grpIdx);
        const teamId = `TM-${testTag}-${String(t + 1).padStart(2, "0")}`;
        const teamPlayers = [];

        if (cfg.groupsEnabled.players && playersPerTeam > 0) {
          for (let p = 1; p <= playersPerTeam; p++) {
            const playerObj = {
              id: `PL-${testTag}-${t + 1}-${p}`,
              teamId,
              teamName: `Đội Test ${t + 1}`,
              groupCode: grpCode,
              name: `VĐV ${t + 1}.${p} (${testTag})`,
              isTestData: true,
              testTag
            };
            created.players.push(playerObj);
            teamPlayers.push(playerObj.name);
          }
        }

        const teamObj = {
          id: teamId,
          name: `Đội Test ${t + 1} (Bảng ${grpCode})`,
          groupCode: grpCode,
          category: cat,
          members: teamPlayers.slice(0, 3).join(", ") + (teamPlayers.length > 3 ? ` (+${teamPlayers.length - 3} VĐV)` : ""),
          playerCount: teamPlayers.length,
          status: "CHECK_IN",
          rubricTotal: sportRuleObj.type === "rubric" ? 72 + ((t * 5) % 25) : undefined,
          timeSec: sportRuleObj.type === "time" ? 1200 + t * 47 : undefined,
          views: sportRuleObj.type === "vlog" ? 1500 + t * 620 : undefined,
          likes: sportRuleObj.type === "vlog" ? 180 + t * 45 : undefined,
          shares: sportRuleObj.type === "vlog" ? 30 + t * 12 : undefined,
          isTestData: true,
          testTag
        };
        created.teams.push(teamObj);
      }
      state.teams = [...state.teams.filter((x) => !x.isTestData), ...created.teams];
    }
    tick("Sinh danh sách đội & VĐV...");

    // 5. Lịch & Trận đấu & Kết quả
    if (cfg.groupsEnabled.matches && created.teams.length >= 2 && matchesCount > 0) {
      const pairs = [];
      if (fmt === "GROUP") {
        // Group round-robin per group first
        for (let g = 0; g < groupsCount; g++) {
          const code = groupLetter(g);
          const gTeams = created.teams.filter((tm) => tm.groupCode === code);
          for (let i = 0; i < gTeams.length; i++) {
            for (let j = i + 1; j < gTeams.length; j++) {
              pairs.push({ teamA: gTeams[i], teamB: gTeams[j], round: "GROUP", groupCode: code });
            }
          }
        }
      } else if (fmt === "KNOCKOUT") {
        for (let i = 0; i + 1 < created.teams.length; i += 2) {
          pairs.push({ teamA: created.teams[i], teamB: created.teams[i + 1], round: "KNOCKOUT", groupCode: "KO" });
        }
      } else {
        // ROUND_ROBIN or MIXED
        for (let i = 0; i < created.teams.length; i++) {
          for (let j = i + 1; j < created.teams.length; j++) {
            pairs.push({
              teamA: created.teams[i],
              teamB: created.teams[j],
              round: fmt === "MIXED" && i >= Math.floor(created.teams.length / 2) ? "KNOCKOUT" : "GROUP",
              groupCode: created.teams[i].groupCode || "A"
            });
          }
        }
      }

      const activeCourts = created.courts.length ? created.courts : state.courts;
      const dur = sportRuleObj.durationMin || 30;
      for (let mIdx = 0; mIdx < matchesCount; mIdx++) {
        const basePair = pairs[mIdx % pairs.length] || {
          teamA: created.teams[0],
          teamB: created.teams[1],
          round: fmt === "KNOCKOUT" ? "KNOCKOUT" : "GROUP",
          groupCode: "A"
        };
        const dayOffset = Math.floor(mIdx / 6);
        const dObj = new Date("2026-12-20T00:00:00");
        dObj.setDate(dObj.getDate() + dayOffset);
        const dateStr = dObj.toISOString().slice(0, 10);

        const slotMin = 8 * 60 + (mIdx % 6) * (dur + 10);
        const hh = String(Math.floor(slotMin / 60) % 24).padStart(2, "0");
        const mm = String(slotMin % 60).padStart(2, "0");
        const crt = activeCourts[mIdx % activeCourts.length];

        let scoreA = 0, scoreB = 0, status = "SCHEDULED", winnerId = undefined;
        if (cfg.groupsEnabled.results) {
          status = "FINISHED";
          if (rule.supportsDraw && mIdx % 5 === 2) {
            scoreA = 1;
            scoreB = 1;
          } else if (mIdx % 2 === 0) {
            scoreA = sportRuleObj.type === "goals" ? 3 : 21;
            scoreB = sportRuleObj.type === "goals" ? 1 : 14;
            winnerId = basePair.teamA.id;
          } else {
            scoreA = sportRuleObj.type === "goals" ? 1 : 16;
            scoreB = sportRuleObj.type === "goals" ? 2 : 21;
            winnerId = basePair.teamB.id;
          }
          created.results.push({ matchId: `MT-${testTag}-${mIdx + 1}`, scoreA, scoreB, status, isTestData: true, testTag });
        }

        created.matches.push({
          id: `MT-${testTag}-${mIdx + 1}`,
          date: dateStr,
          time: `${hh}:${mm}`,
          durationMin: dur,
          courtId: crt.id,
          courtName: crt.name,
          round: basePair.round,
          groupCode: basePair.groupCode,
          category: basePair.teamA.category,
          teamAId: basePair.teamA.id,
          teamAName: basePair.teamA.name,
          teamBId: basePair.teamB.id,
          teamBName: basePair.teamB.name,
          scoreA,
          scoreB,
          winnerId,
          status,
          isTestData: true,
          testTag
        });
      }
      state.matches = [...state.matches.filter((x) => !x.isTestData), ...created.matches];
    }
    tick("Tạo lịch thi đấu, trận đấu & kết quả...");

    // 6. Báo cáo thống kê tương ứng
    if (cfg.groupsEnabled.reports) {
      const reportSummary = {
        id: `RPT-${testTag}-${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
        sportId,
        format: fmt,
        tournaments: created.tournaments.length,
        teams: created.teams.length,
        players: created.players.length,
        groups: created.groups.length,
        matches: created.matches.length,
        results: created.results.length,
        isTestData: true,
        testTag
      };
      created.reports.push(reportSummary);
      state.announcements.unshift({
        ts: new Date().toLocaleString("vi-VN"),
        title: `[Báo cáo Test ${testTag}] ${sportRuleObj.name} (${fmt})`,
        level: "INFO",
        body: `Đã sinh ${created.teams.length} đội, ${created.players.length} VĐV, ${created.groups.length} bảng, ${created.matches.length} trận và ${created.results.length} kết quả.`,
        isTestData: true,
        testTag
      });
    }
    tick("Tổng hợp báo cáo thống kê & hoàn tất!");

    return { state, created, autoMatches };
  }

  function countTestItems(state, tagFilter) {
    const matchTag = (item) => {
      if (!item || !item.isTestData) return false;
      if (!tagFilter || tagFilter === "ALL") return true;
      return item.testTag === tagFilter;
    };
    return {
      teams: (state.teams || []).filter(matchTag).length,
      matches: (state.matches || []).filter(matchTag).length,
      courts: (state.courts || []).filter(matchTag).length,
      announcements: (state.announcements || []).filter(matchTag).length
    };
  }

  function purgeTestData(state, tagFilter) {
    const keepItem = (item) => {
      if (!item || !item.isTestData) return true;
      if (!tagFilter || tagFilter === "ALL") return false;
      return item.testTag !== tagFilter;
    };
    const next = {
      ...state,
      teams: (state.teams || []).filter(keepItem),
      matches: (state.matches || []).filter(keepItem),
      courts: (state.courts || []).filter(keepItem),
      announcements: (state.announcements || []).filter(keepItem)
    };
    if (next.settings && next.settings.tournamentName && next.settings.tournamentName.includes("[TEST_")) {
      next.settings.tournamentName = `Giải ${window.TopkeyRules.SPORTS[state.root?.split("_")[1]]?.name || "TOPKEY"} 2026`;
    }
    return next;
  }

  return {
    getSportRule,
    calculateMatchesCount,
    generateTestDataset,
    countTestItems,
    purgeTestData
  };
})();
