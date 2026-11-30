'use strict';
const SPORTS = new Set(['badminton','football','volleyball','running','da_cau','cooking','handmade']);
const MATCH_SPORTS = new Set(['badminton','football','volleyball','da_cau']);
function validateSportFormat(sport, format) {
 if(!SPORTS.has(sport))throw Error('UNSUPPORTED_SPORT');
 if(MATCH_SPORTS.has(sport)&&!['round_robin','single_elimination','groups_playoff'].includes(format))throw Error('FORMAT_NOT_SUPPORTED_FOR_MATCH_SPORT');
 if(sport==='running'&&format!=='time_trial')throw Error('RUNNING_REQUIRES_TIME_TRIAL');
 if(['cooking','handmade'].includes(sport)&&format!=='judged')throw Error('JUDGED_SPORT_REQUIRES_JUDGED_FORMAT');
 if(['time_trial','judged'].includes(format)&&!['running','cooking','handmade'].includes(sport))throw Error('NON_MATCH_FORMAT_NOT_SUPPORTED');
 if(format==='groups_playoff')throw Error('GROUPS_PLAYOFF_REQUIRES_GROUP_CONFIGURATION');
 return true;
}
function roundRobin(entrants){if(!Array.isArray(entrants)||entrants.length<2)throw Error('NOT_ENOUGH_ENTRANTS');const list=[...entrants],bye=list.length%2===1?null:list.pop(),ring=bye?[...list,bye]:list,rounds=[];for(let r=0;r<ring.length-1;r++){const round=[];for(let i=0;i<ring.length/2;i++){const a=ring[i],b=ring[ring.length-1-i];if(a&&b)round.push([a,b]);}rounds.push(round);ring.splice(1,0,ring.pop());}return rounds;}
function eliminationRounds(entrants){if(!Array.isArray(entrants)||entrants.length<2)throw Error('NOT_ENOUGH_ENTRANTS');const n=entrants.length,power=2**Math.ceil(Math.log2(n)),padded=[...entrants,...Array(power-n).fill(null)],firstRound=[];for(let i=0;i<padded.length;i+=2)if(padded[i]&&padded[i+1])firstRound.push([padded[i],padded[i+1]]);return{firstRound,byeCount:power-n,roundCount:Math.log2(power)};}
module.exports={validateSportFormat,roundRobin,eliminationRounds};