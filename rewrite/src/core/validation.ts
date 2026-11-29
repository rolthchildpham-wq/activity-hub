export class ValidationError extends Error{constructor(message:string){super(message);this.name="ValidationError";}}
export const required=(v:string,label:string)=>{const s=v.trim();if(!s)throw new ValidationError(label+" không được để trống");return s;};
export const boundedInt=(v:number,min:number,max:number,label:string)=>{if(!Number.isInteger(v)||v<min||v>max)throw new ValidationError(label+" phải từ "+min+" đến "+max);return v;};
export const isoDate=(v:string)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||Number.isNaN(Date.parse(v)))throw new ValidationError("Ngày không hợp lệ");return v;};