import {initializeAppCheck,ReCaptchaV3Provider} from "firebase/app-check";
import {getFunctions,httpsCallable} from "firebase/functions";
import {getConfiguredFirebaseApp} from "../../core/firebase-client";
type PublicResult={ok:boolean;registrationId:string;registrationCode:string;status:string};
type Payload={scope:string;eventId:string;token:string;kind:"team"|"individual";name:string;contact:string;members:string[]};
const esc=(value:string)=>value.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
let appCheckReady:Promise<void>|null=null;
function ensureAppCheck(app:NonNullable<ReturnType<typeof getConfiguredFirebaseApp>>,siteKey:string):Promise<void>{
 if(!appCheckReady)appCheckReady=Promise.resolve().then(()=>{initializeAppCheck(app,{provider:new ReCaptchaV3Provider(siteKey),isTokenAutoRefreshEnabled:true});});
 return appCheckReady;
}
function messageFor(error:unknown):string{
 const code=typeof error==="object"&&error!==null&&"code" in error?String((error as {code:unknown}).code):"";
 const known:Record<string,string>={"functions/permission-denied":"Mã QR không hợp lệ hoặc giải không nhận đăng ký.","functions/failed-precondition":"Giải chưa mở, đã đóng hoặc đã đủ sức chứa đăng ký.","functions/already-exists":"Tên đội/VĐV hoặc thông tin liên hệ đã được đăng ký.","functions/not-found":"Không tìm thấy giải đăng ký.","functions/unauthenticated":"Không thể xác thực yêu cầu. Vui lòng tải lại trang.","functions/unavailable":"Dịch vụ tạm thời không khả dụng. Vui lòng thử lại.","functions/resource-exhausted":"Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau 10 phút."};
 return known[code]||(error instanceof Error?error.message:"Không gửi được hồ sơ. Vui lòng thử lại.");
}
export function renderPublicRegistration(root:HTMLElement,params:URLSearchParams):void{
 const scope=params.get("scope")||"",eventId=params.get("eventId")||"",token=params.get("token")||"";
 root.innerHTML='<main class="public-registration"><div class="public-brand">TOPKEY<span>●</span> ACTIVITY HUB</div><div class="eyebrow">PUBLIC EVENT REGISTRATION</div><h1>Đăng ký tham gia giải</h1><p>Điền thông tin bên dưới để gửi hồ sơ đến ban tổ chức. Hồ sơ sẽ ở trạng thái chờ duyệt sau khi gửi thành công.</p><div id="public-status" aria-live="polite" role="status"></div><form id="public-registration-form"><label>Hình thức đăng ký<select name="kind"><option value="team">Đăng ký đội</option><option value="individual">Cá nhân</option></select></label><label>Tên đội / vận động viên<input name="name" required minlength="2" maxlength="100" autocomplete="organization" placeholder="Nhập tên đăng ký"></label><label>Số điện thoại hoặc email liên hệ<input name="contact" required minlength="5" maxlength="160" autocomplete="email" placeholder="Thông tin để ban tổ chức liên hệ"></label><label>Danh sách thành viên<textarea name="members" rows="4" maxlength="10000" placeholder="Mỗi thành viên một dòng (bắt buộc với đăng ký đội)"></textarea></label><p class="public-hint">Thông tin chỉ được gửi đến hệ thống đăng ký của sự kiện để ban tổ chức xét duyệt.</p><button id="public-submit" type="submit">Gửi hồ sơ đăng ký</button></form></main>';
 const form=root.querySelector<HTMLFormElement>("#public-registration-form")!,status=root.querySelector<HTMLElement>("#public-status")!,submit=root.querySelector<HTMLButtonElement>("#public-submit")!;
 if(!scope||!eventId||!token){form.hidden=true;status.className="public-error";status.textContent="Liên kết QR không đầy đủ. Vui lòng quét lại mã do ban tổ chức cung cấp.";return;}
 form.querySelector<HTMLSelectElement>('[name="kind"]')!.addEventListener("change",e=>{const kind=(e.currentTarget as HTMLSelectElement).value,members=form.querySelector<HTMLTextAreaElement>('[name="members"]')!;members.required=kind==="team";members.placeholder=kind==="team"?"Mỗi thành viên một dòng (bắt buộc với đăng ký đội)":"Không bắt buộc với cá nhân";});
 form.addEventListener("submit",async event=>{
  event.preventDefault();if(submit.disabled)return;
  const data=new FormData(form),kind=String(data.get("kind")) as "team"|"individual",name=String(data.get("name")||"").trim(),contact=String(data.get("contact")||"").trim(),members=String(data.get("members")||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  if(kind==="team"&&!members.length){status.className="public-error";status.textContent="Vui lòng nhập ít nhất một thành viên của đội.";return;}
  if(kind==="individual"&&members.length>1){status.className="public-error";status.textContent="Đăng ký cá nhân chỉ nhận tối đa một thành viên.";return;}
  const app=getConfiguredFirebaseApp(),siteKey=import.meta.env.VITE_FIREBASE_APPCHECK_RECAPTCHA_SITE_KEY as string|undefined;
  if(!app||!siteKey?.trim()){status.className="public-error";status.textContent="Cổng đăng ký chưa được cấu hình Firebase và App Check. Vui lòng liên hệ ban tổ chức.";return;}
  submit.disabled=true;submit.textContent="Đang gửi hồ sơ…";status.className="";status.textContent="";
  try{
   await ensureAppCheck(app,siteKey.trim());
   const functions=getFunctions(app,(import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION as string|undefined)||"us-central1");
   const call=httpsCallable<Payload,PublicResult>(functions,"submitPublicRegistration");
   const result=await call({scope,eventId,token,kind,name,contact,members});
   form.hidden=true;status.className="public-success";status.innerHTML="Đã gửi hồ sơ thành công. Mã đăng ký: <strong>"+esc(result.data.registrationCode)+"</strong><br>Trạng thái: Chờ ban tổ chức duyệt.";
  }catch(error){status.className="public-error";status.textContent=messageFor(error);submit.disabled=false;submit.textContent="Thử gửi lại";}
 });
}
