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
        { code: "BEST_OF_3_21_SWITCH_10", label: "3 set 21 điểm (đổi sân 10)", sets: [21, 21, 21], switchAt: 10 },
        { code: "SETS_21_21_15_SWITCH_7", label: "21-21-15 (đổi sân 7)", sets: [21, 21, 15], switchAt: 7 },
        { code: "BEST_OF_3_15_SWITCH_7", label: "3 set 15 điểm (đổi sân 7)", sets: [15, 15, 15], switchAt: 7 }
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

  function computeStandings(sportId, teams, matches, categoryFilter) {
    const sport = SPORTS[sportId];
    if (!sport) return [];
    const list = teams.filter((t) => !categoryFilter || categoryFilter === "ALL" || t.category === categoryFilter);

    if (sport.type === "rubric") {
      return list
        .map((t) => ({
          ...t,
          totalScore: Number(t.rubricTotal || 0),
          explain: "Điểm Rubric 100 từ giám khảo"
        }))
        .sort((a, b) => b.totalScore - a.totalScore);
    }

    if (sport.type === "time") {
      return list
        .map((t) => ({
          ...t,
          timeSec: t.timeSec != null ? Number(t.timeSec) : 999999,
          explain: t.timeSec != null ? "Xếp theo thời gian thấp nhất" : "Chưa có thành tích"
        }))
        .sort((a, b) => a.timeSec - b.timeSec);
    }

    if (sport.type === "vlog") {
      const w = sport.weights;
      return list
        .map((t) => {
          const score = (Number(t.views || 0) / 100) * w.views +
                        Number(t.likes || 0) * w.likes +
                        Number(t.shares || 0) * w.shares;
          return { ...t, weightedScore: Number(score.toFixed(2)), explain: "Điểm trọng số Views/Likes/Shares" };
        })
        .sort((a, b) => b.weightedScore - a.weightedScore);
    }

    // Group/Round Robin matches ONLY (Hotfix38/39: exclude KNOCKOUT & CANCELLED)
    const map = {};
    list.forEach((t) => {
      map[t.id] = {
        ...t, played: 0, won: 0, drawn: 0, lost: 0,
        gf: 0, ga: 0, diff: 0, pts: 0, explain: ""
      };
    });

    matches.forEach((m) => {
      if (m.round !== "GROUP") return;
      if (!["FINISHED", "WALKOVER", "RETIRED", "DISQUALIFIED"].includes(m.status)) return;
      const a = map[m.teamAId];
      const b = map[m.teamBId];
      if (!a || !b) return;
      if (categoryFilter && categoryFilter !== "ALL" && m.category !== categoryFilter) return;

      const sa = Number(m.scoreA || 0);
      const sb = Number(m.scoreB || 0);
      a.played++; b.played++;
      a.gf += sa; a.ga += sb;
      b.gf += sb; b.ga += sa;

      if (m.status === "WALKOVER" || m.status === "RETIRED" || m.status === "DISQUALIFIED") {
        if (m.winnerId === a.id) { a.won++; b.lost++; a.pts += sport.winPts; }
        else if (m.winnerId === b.id) { b.won++; a.lost++; b.pts += sport.winPts; }
      } else if (sa > sb) {
        a.won++; b.lost++; a.pts += sport.winPts;
      } else if (sb > sa) {
        b.won++; a.lost++; b.pts += sport.winPts;
      } else {
        a.drawn++; b.drawn++;
        a.pts += sport.drawPts;
        b.pts += sport.drawPts;
      }
    });

    return Object.values(map)
      .map((r) => {
        r.diff = r.gf - r.ga;
        r.explain = r.withdrawn ? "Bỏ cuộc (không đủ điều kiện Top 3)" : `Điểm ${r.pts} · Hiệu số ${r.diff >= 0 ? "+" : ""}${r.diff}`;
        return r;
      })
      .sort((a, b) => {
        if (!!a.withdrawn !== !!b.withdrawn) return a.withdrawn ? 1 : -1;
        if (b.pts !== a.pts) return b.pts - a.pts;
        if (b.diff !== a.diff) return b.diff - a.diff;
        return b.gf - a.gf;
      });
  }

  return { SPORTS, MATCH_STATUSES, computeStandings };
})();
