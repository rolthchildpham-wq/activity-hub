export type EventDraftInput={title:string;startDate:string;endDate:string};
export type EventDraftErrors={title?:string;startDate?:string;endDate?:string};
export function validateEventDraft(input:EventDraftInput):EventDraftErrors{
 const errors:EventDraftErrors={};
 if(!input.title.trim())errors.title="Vui lòng nhập tên sự kiện.";
 else if(input.title.trim().length>100)errors.title="Tên sự kiện không được vượt quá 100 ký tự.";
 if(!input.startDate)errors.startDate="Vui lòng chọn ngày bắt đầu.";
 if(!input.endDate)errors.endDate="Vui lòng chọn ngày kết thúc.";
 if(input.startDate&&input.endDate&&input.endDate<input.startDate)errors.endDate="Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.";
 return errors;
}
