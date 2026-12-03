import type {SportModule} from "../core/domain";
import {moduleScoreKind} from "../core/activity-engine";
export const MODULES:Record<SportModule,{icon:string;label:string;description:string;scoreKind:ReturnType<typeof moduleScoreKind>;features:string[]}> = {
 badminton:{icon:"🏸",label:"Cầu lông",description:"Giải đấu, thể thức set, lịch sân và bảng A/B.",scoreKind:"sets",features:["formats","schedule","scoreboard","standings","reports"]},
 volleyball:{icon:"🏐",label:"Bóng chuyền",description:"Đội, set đấu, lịch và bảng xếp hạng.",scoreKind:"sets",features:["teams","sets","schedule","standings","reports"]},
 football:{icon:"⚽",label:"Bóng đá",description:"Đội, lịch trận, tỷ số và tổng hợp.",scoreKind:"goals",features:["teams","fixtures","scoreboard","standings","reports"]},
 running:{icon:"👟",label:"Chạy bộ",description:"Người tham gia, thời gian và thành tích.",scoreKind:"time",features:["participants","timing","leaderboard","reports"]},
 shuttle:{icon:"🪁",label:"Đá cầu / Shuttle",description:"Nội dung thi đấu, lịch và kết quả.",scoreKind:"sets",features:["categories","schedule","scoreboard","standings","reports"]},
 cooking:{icon:"👨‍🍳",label:"Nấu ăn",description:"Cuộc thi, tiêu chí chấm điểm và tổng hợp.",scoreKind:"points",features:["criteria","judging","leaderboard","reports"]},
 handmade:{icon:"🎨",label:"Handmade",description:"Hoạt động, tiêu chí đánh giá và kết quả.",scoreKind:"points",features:["criteria","judging","gallery","leaderboard","reports"]}
};
