/** Rewrite vNext domain primitives. No imports from legacy TOPKEY code. */
export type Role = "admin" | "organizer" | "umpire" | "team_manager" | "viewer";
export type SportModule = "badminton"|"volleyball"|"football"|"running"|"shuttle"|"cooking"|"handmade";
export type MatchStatus = "scheduled"|"in_progress"|"completed";
export interface Participant { id:string; name:string; seed?:number }
export interface Match {
 id:string; eventId:string; module:SportModule; date:string; court?:string;
 participants:[Participant,Participant]; status:MatchStatus;
 score?:unknown; completedAt?:string; group?: "A"|"B";
}
export interface Event { id:string; activityProgram?:import("../modules/activity-program/program").ActivityProgram; teamCompetition?:import("../modules/team-sports/competition").TeamSportCompetition; title:string; module:SportModule; startDate:string; endDate:string; status:"draft"|"active"|"completed"; participants:Participant[]; matches:Match[]; badmintonTournament?:import("../modules/badminton/tournament").Tournament; competitionOps?:import("../modules/competition-operations/operations").CompetitionOps }
export interface Actor { uid:string; role:Role; scopes:string[]; memberships?:Record<string,Role> }
export const canWrite=(actor:Actor)=>["admin","organizer","umpire","team_manager"].includes(actor.role);
export const canAdminister=(actor:Actor)=>actor.role==="admin";
