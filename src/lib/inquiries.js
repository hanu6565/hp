export const INQUIRY_LIMITS={max:1000,name:40,note:1000,phoneMin:9,phoneMax:11};
export const INQUIRY_STATUSES=[{value:'new',label:'신규'},{value:'contacted',label:'연락중'},{value:'completed',label:'상담완료'},{value:'closed',label:'종료'}];
export const INQUIRY_SOURCES=['page','widget'];
const STATUS_SET=new Set(INQUIRY_STATUSES.map(x=>x.value));
const CONTROL=/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060\uFEFF]/;
const HTML_CHARS=/[<>&"`\\{}]/;
const SUBMISSION_ID=/^[A-Za-z0-9_.:-]{8,100}$/;
export const isInquiryStatus=v=>STATUS_SET.has(v);
export function normalizeInquiryPhone(raw){
  if(typeof raw!=='string'&&typeof raw!=='number')return '';
  let s=String(raw).trim();
  if(!s||CONTROL.test(s)||/[^\d\s().+-]/.test(s))return '';
  if(s.includes('+')&&!/^\+/.test(s))return '';
  s=s.replace(/^\+\s*82[\s-]*\(0\)/,'+82');
  const plus=s.startsWith('+');
  let d=s.replace(/\D/g,'');
  if(plus){if(!d.startsWith('82'))return '';d='0'+d.slice(2)}
  if(!/^0\d{8,10}$/.test(d))return '';
  return d;
}
export function formatInquiryPhone(phone){
  const d=String(phone||'').replace(/\D/g,'');
  if(d.startsWith('02')&&(d.length===9||d.length===10))return d.slice(0,2)+'-'+d.slice(2,d.length-4)+'-'+d.slice(-4);
  if(d.length===11)return d.slice(0,3)+'-'+d.slice(3,7)+'-'+d.slice(7);
  if(d.length===10)return d.slice(0,3)+'-'+d.slice(3,6)+'-'+d.slice(6);
  if(d.length===9)return d.slice(0,2)+'-'+d.slice(2,5)+'-'+d.slice(5);
  return d;
}
export function maskPhone(phone){
  const d=String(phone||'').replace(/\D/g,'');
  if(d.length<9)return d?'***':'';
  const f=formatInquiryPhone(d).split('-');
  if(f.length===3)return f[0]+'-'+'*'.repeat(f[1].length)+'-'+f[2];
  return d.slice(0,3)+'*'.repeat(Math.max(d.length-7,1))+d.slice(-4);
}
export function validateInquiry(payload){
  const p=payload&&typeof payload==='object'&&!Array.isArray(payload)?payload:{};
  const errors={};
  let name='';
  if(typeof p.name!=='string')errors.name='이름을 입력해 주세요.';
  else{
    name=p.name.normalize('NFC').replace(/[ \t]+/g,' ').trim();
    if(!name)errors.name='이름을 입력해 주세요.';
    else if(CONTROL.test(name)||HTML_CHARS.test(name))errors.name='이름에 사용할 수 없는 문자가 있습니다.';
    else if([...name].length>INQUIRY_LIMITS.name)errors.name='이름은 '+INQUIRY_LIMITS.name+'자 이하로 입력해 주세요.';
  }
  const phone=normalizeInquiryPhone(p.phone);
  if(!phone)errors.phone='연락처는 0으로 시작하는 9~11자리 국내 번호로 입력해 주세요.';
  if(p.consent!==true)errors.consent='개인정보 수집·이용에 동의해 주세요.';
  const website=p.website==null?'':String(p.website);
  if(website.trim()!=='')errors.form='제출할 수 없는 요청입니다.';
  let source='page';
  if(p.source!==undefined&&p.source!==null&&p.source!==''){if(INQUIRY_SOURCES.includes(p.source))source=p.source;else errors.form=errors.form||'접수 경로가 올바르지 않습니다.'}
  let submissionId='';
  if(p.submissionId!==undefined&&p.submissionId!==null&&p.submissionId!==''){if(typeof p.submissionId==='string'&&SUBMISSION_ID.test(p.submissionId))submissionId=p.submissionId;else errors.form=errors.form||'요청 식별값이 올바르지 않습니다.'}
  const ok=Object.keys(errors).length===0;
  return{ok,errors,value:{name:errors.name?'':name,phone,consent:p.consent===true,source,website:'',submissionId}};
}
export function validateInquiryUpdate(p){
  const q=p&&typeof p==='object'?p:{};
  const out={};
  if(q.status!==undefined){if(!STATUS_SET.has(q.status))throw new Error('올바르지 않은 상담 상태입니다.');out.status=q.status}
  if(q.adminNote!==undefined){
    if(typeof q.adminNote!=='string')throw new Error('메모 형식이 올바르지 않습니다.');
    const note=q.adminNote.replace(/\r\n?/g,'\n').trim();
    if(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u2028-\u202E\u2060\uFEFF]/.test(note))throw new Error('메모에 사용할 수 없는 문자가 있습니다.');
    if([...note].length>INQUIRY_LIMITS.note)throw new Error('메모는 '+INQUIRY_LIMITS.note+'자 이하로 입력해 주세요.');
    out.adminNote=note;
  }
  return out;
}
const str=(v,max)=>typeof v==='string'?v.slice(0,max):'';
const iso=v=>{const t=typeof v==='string'?new Date(v):null;return t&&!Number.isNaN(t.getTime())?t.toISOString():''};
export function normalizeInquiryRecord(r){
  if(!r||typeof r!=='object'||typeof r.id!=='string'||!r.id)return null;
  const createdAt=iso(r.createdAt)||new Date(0).toISOString();
  return{id:r.id,name:str(r.name,160),phone:String(r.phone||'').replace(/\D/g,'').slice(0,11),status:STATUS_SET.has(r.status)?r.status:'new',source:INQUIRY_SOURCES.includes(r.source)?r.source:'page',consent:r.consent===true,consentAt:iso(r.consentAt)||createdAt,createdAt,updatedAt:iso(r.updatedAt)||createdAt,adminNote:str(r.adminNote,INQUIRY_LIMITS.note),submissionId:str(r.submissionId,100)};
}
export function normalizeInquiryList(list){
  if(!Array.isArray(list))return[];
  const seen=new Set();const out=[];
  for(const r of list){const n=normalizeInquiryRecord(r);if(n&&!seen.has(n.id)){seen.add(n.id);out.push(n)}}
  return out;
}
export function createInquiryRecord(list,payload,{id,now}){
  const v=validateInquiry(payload);
  if(!v.ok){const first=v.errors.form||v.errors.name||v.errors.phone||v.errors.consent;const e=new Error(first);e.errors=v.errors;throw e}
  const cur=Array.isArray(list)?list:[];
  if(v.value.submissionId){
    const dup=cur.find(x=>x&&x.submissionId===v.value.submissionId);
    if(dup){
      if(dup.name===v.value.name&&dup.phone===v.value.phone)return{record:dup,list:cur,duplicate:true};
      throw new Error('이미 처리된 요청 식별값입니다. 새로 고친 뒤 다시 시도해 주세요.');
    }
  }
  if(cur.length>=INQUIRY_LIMITS.max)throw new Error('문의 보관 한도('+INQUIRY_LIMITS.max+'건)에 도달했습니다. 처리된 문의를 정리해 주세요.');
  const record={id,name:v.value.name,phone:v.value.phone,status:'new',source:v.value.source,consent:true,consentAt:now,createdAt:now,updatedAt:now,adminNote:'',submissionId:v.value.submissionId||id};
  return{record,list:[record,...cur],duplicate:false};
}
export function updateInquiryRecord(list,p,now){
  const cur=Array.isArray(list)?list:[];
  const i=cur.findIndex(x=>x&&x.id===(p&&p.id));
  if(i<0)throw new Error('문의를 찾을 수 없습니다.');
  const patch=validateInquiryUpdate(p);
  const record={...cur[i],...patch,updatedAt:now};
  return{record,list:cur.map((x,j)=>j===i?record:x)};
}
