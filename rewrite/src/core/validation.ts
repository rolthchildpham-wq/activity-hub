export class ValidationError extends Error{constructor(message:string){super(message);this.name="ValidationError";}}
export const required=(v:string,label:string)=>{const s=v.trim();if(!s)throw new ValidationError(label+" không được để trống");return s;};
export const boundedInt=(v:number,min:number,max:number,label:string)=>{if(!Number.isInteger(v)||v<min||v>max)throw new ValidationError(label+" phải từ "+min+" đến "+max);return v;};
export const isoDate=(v:string)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||Number.isNaN(Date.parse(v)))throw new ValidationError("Ngày không hợp lệ");return v;};
import type {Event} from "./domain";
const modules=["badminton","volleyball","football","running","shuttle","cooking","handmade"] as const;
const statuses=["draft","active","completed"] as const;
const asCollection=(value:unknown):unknown[]|null=>value===undefined||value===null?[]:Array.isArray(value)?value:typeof value==="object"?Object.values(value as Record<string,unknown>):null;
const invalidFirebaseKey=(value:string)=>[...value].some(ch=>".#$[]".includes(ch)||ch.charCodeAt(0)<32||ch.charCodeAt(0)===127);
const validIsoDate=(value:unknown):value is string=>{
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(value+"T00:00:00.000Z");
 return !Number.isNaN(date.valueOf())&&date.toISOString().slice(0,10)===value;
};
/** Validate untrusted RTDB records before they enter the application domain. */
export function parseEvent(value:unknown):Event|null{
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const record=value as Record<string,unknown>;
 if(typeof record.id!=="string"||!record.id.trim()||record.id.includes("/")||invalidFirebaseKey(record.id)||
    typeof record.title!=="string"||!record.title.trim()||
    typeof record.module!=="string"||!modules.includes(record.module as typeof modules[number])||
    typeof record.status!=="string"||!statuses.includes(record.status as typeof statuses[number])||
    !validIsoDate(record.startDate)||!validIsoDate(record.endDate)||record.endDate<record.startDate)return null;
 const participants=asCollection(record.participants),matches=asCollection(record.matches);
 if(!participants||!matches)return null;
 return {...record,participants,matches} as unknown as Event;
}
