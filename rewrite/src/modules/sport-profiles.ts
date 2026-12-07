export type VNextSportKey = "football" | "volleyball" | "running" | "shuttle" | "handmade" | "cooking";

export type VNextCompetitionMode = "score" | "sets" | "time" | "judged";
export type VNextRegistrationMode =
  | "TEAM_ROSTER" | "INDIVIDUAL_OR_RELAY" | "INDIVIDUAL_OR_TEAM"
  | "INDIVIDUAL_PAIR_OR_TEAM";

export interface VNextSportProfile {
  key: VNextSportKey;
  name: string;
  title: string;
  icon: string;
  mode: VNextCompetitionMode;
  registrationMode: VNextRegistrationMode;
  participantLabel: string;
  member1Label: string;
  member2Label: string;
  venueLabel: string;
  officialLabel: string;
  eventLabel: string;
  categories: readonly string[];
  stages: readonly string[];
  formats: readonly string[];
  rules: Readonly<Record<string, number | string | readonly (string | number)[]>>;
  rubric?: readonly { key: string; label: string; weight: number }[];
  profile?: Readonly<Record<string, string | number | boolean | readonly (string | number)[]>>;
}

/**
 * Faithful, Firebase-neutral port of VNext sport configuration.
 * Deliberately excludes Firebase project IDs, database roots, auth roots and credentials:
 * Rewrite must continue using its own tenant-scoped repository and security policy.
 */
export const VNEXT_SPORT_PROFILES = {
  football: {
    key: "football", name: "Bóng đá", title: "TOPKEY FOOTBALL", icon: "⚽",
    mode: "score", registrationMode: "TEAM_ROSTER",
    participantLabel: "Đội", member1Label: "Đội trưởng", member2Label: "HLV / Đại diện",
    venueLabel: "Sân", officialLabel: "Trọng tài", eventLabel: "Trận",
    categories: ["NAM_S5", "NU_S5", "NAM_S7", "NU_S7", "NAM_S11", "NU_S11"],
    stages: ["GROUP", "KNOCKOUT", "SEMIFINAL", "FINAL"],
    formats: ["ROUND_ROBIN", "GROUP_KNOCKOUT", "KNOCKOUT"],
    rules: { winPoints: 3, drawPoints: 1, lossPoints: 0, walkoverWinPoints: 3,
      minRestMinutes: 120, estimatedMatchMinutes: 60,
      tieBreakers: ["points", "goalDiff", "goalsFor", "headToHead", "name"] },
    profile: { teamRoster: true, fieldSizes: [5, 7, 11], genderDivisions: ["MEN", "WOMEN"],
      knockoutStages: ["QUARTERFINAL", "SEMIFINAL", "FINAL"] }
  },
  volleyball: {
    key: "volleyball", name: "Bóng chuyền", title: "TOPKEY VOLLEYBALL", icon: "🏐",
    mode: "sets", registrationMode: "TEAM_ROSTER",
    participantLabel: "Đội", member1Label: "Đội trưởng", member2Label: "HLV / Đại diện",
    venueLabel: "Sân", officialLabel: "Trọng tài", eventLabel: "Trận",
    categories: ["NAM_6V6", "NU_6V6", "MIX_6V6", "PHONG_TRAO_6V6"],
    stages: ["GROUP", "KNOCKOUT", "SEMIFINAL", "FINAL"],
    formats: ["ROUND_ROBIN", "GROUP_KNOCKOUT", "KNOCKOUT"],
    rules: { winPoints: 3, lossPoints: 0, walkoverWinPoints: 3,
      minRestMinutes: 60, estimatedMatchMinutes: 75, bestOf: 5, points: 25,
      decidingPoints: 15, winBy: 2, cap: 99,
      tieBreakers: ["points", "setDiff", "pointDiff", "headToHead", "name"] },
    profile: { teamRoster: true, playersOnCourt: 6, knockoutStages: ["QUARTERFINAL", "SEMIFINAL", "FINAL"] }
  },
  running: {
    key: "running", name: "Chạy bộ", title: "TOPKEY RUNNING", icon: "🏃",
    mode: "time", registrationMode: "INDIVIDUAL_OR_RELAY",
    participantLabel: "VĐV / Đội tiếp sức", member1Label: "Họ và tên / Đội trưởng",
    member2Label: "CLB / Liên hệ", venueLabel: "Làn / Khu vực",
    officialLabel: "Trọng tài thời gian", eventLabel: "Lượt chạy",
    categories: ["3K", "5K", "10K", "RELAY_4X400"],
    stages: ["HEAT", "QUALIFY", "FINAL"], formats: ["MASS_START", "TIME_TRIAL", "HEATS_FINAL"],
    rules: { minRestMinutes: 30, estimatedMatchMinutes: 25, tieBreakers: ["time", "name"] },
    profile: { timing: ["GUN_TIME", "CHIP_TIME"], relay: true }
  },
  handmade: {
    key: "handmade", name: "DIY / Handmade", title: "TOPKEY HANDMADE", icon: "🧶",
    mode: "judged", registrationMode: "INDIVIDUAL_OR_TEAM",
    participantLabel: "Thí sinh / Đội", member1Label: "Tác giả chính",
    member2Label: "Thành viên / Liên hệ", venueLabel: "Khu vực (Sảnh)",
    officialLabel: "Giám khảo", eventLabel: "Lượt chấm",
    categories: ["DIY", "HANDMADE", "RECYCLE", "OPEN"],
    stages: ["DISPLAY", "QUALIFY", "FINAL"], formats: ["JUDGED_RUBRIC"],
    rules: { minRestMinutes: 10, estimatedMatchMinutes: 15, maxJudgeScore: 100,
      tieBreakers: ["score", "name"] },
    rubric: [
      { key: "creativity", label: "Sáng tạo / Ý tưởng", weight: 30 },
      { key: "craft", label: "Kỹ thuật / Hoàn thiện", weight: 30 },
      { key: "aesthetic", label: "Thẩm mỹ", weight: 20 },
      { key: "utility", label: "Công năng / Bền vững", weight: 20 }
    ]
  },
  shuttle: {
    key: "shuttle", name: "Đá cầu", title: "TOPKEY SHUTTLECOCK", icon: "🪶",
    mode: "sets", registrationMode: "INDIVIDUAL_PAIR_OR_TEAM",
    participantLabel: "VĐV / Đội", member1Label: "VĐV 1 / Đội trưởng",
    member2Label: "VĐV 2 / Thành viên", venueLabel: "Sân",
    officialLabel: "Trọng tài", eventLabel: "Trận",
    categories: ["DON_NAM", "DON_NU", "DOI_NAM", "DOI_NU", "DOI_NAM_NU", "DONG_DOI"],
    stages: ["GROUP", "KNOCKOUT", "SEMIFINAL", "FINAL"],
    formats: ["ROUND_ROBIN", "GROUP_KNOCKOUT", "KNOCKOUT"],
    rules: { winPoints: 3, lossPoints: 0, walkoverWinPoints: 3,
      minRestMinutes: 30, estimatedMatchMinutes: 35, bestOf: 3,
      points: 21, decidingPoints: 21, winBy: 2, cap: 99,
      tieBreakers: ["points", "setDiff", "pointDiff", "headToHead", "name"] },
    profile: { pairing: true, teamEvent: true }
  },
  cooking: {
    key: "cooking", name: "Nấu ăn", title: "TOPKEY COOKING", icon: "👨‍🍳",
    mode: "judged", registrationMode: "INDIVIDUAL_OR_TEAM",
    participantLabel: "Đội thi / Thí sinh", member1Label: "Bếp trưởng / Thí sinh",
    member2Label: "Thành viên / Liên hệ", venueLabel: "Khu vực (Sảnh)",
    officialLabel: "Giám khảo", eventLabel: "Ca thi / Lượt chấm",
    categories: ["MON_CHINH", "TRANG_MIENG", "DO_UONG", "COMBO_DOI", "OPEN"],
    stages: ["HEAT", "QUALIFY", "FINAL"], formats: ["JUDGED_RUBRIC"],
    rules: { minRestMinutes: 15, estimatedMatchMinutes: 60, maxJudgeScore: 100,
      tieBreakers: ["score", "name"] },
    rubric: [
      { key: "organization", label: "Tổ chức / Vệ sinh / Thời gian", weight: 25 },
      { key: "technique", label: "Kỹ thuật / Thực hiện", weight: 25 },
      { key: "taste", label: "Hương vị / Kết cấu", weight: 50 }
    ]
  }
} as const satisfies Record<VNextSportKey, VNextSportProfile>;

export function vNextSportProfile(module: VNextSportKey): VNextSportProfile {
  return VNEXT_SPORT_PROFILES[module];
}
