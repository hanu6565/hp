import React,{useRef,useState} from 'react';
import {validateInquiry} from './../lib/inquiries.js';
import {makeId} from '../lib/id.js';
import {IS_PUBLIC_HOST} from '../lib/config.js';
import {FRANCHISE_CONTACTS} from '../lib/franchise-contacts.js';

const FIELD_ORDER=['name','phone','consent','form'];
const EMPTY={name:'',phone:'',consent:false,website:''};
export default function InquiryForm({onSubmit,source='page',idPrefix}){
 const auto=useRef(null);
 if(auto.current===null)auto.current='inq-'+makeId().replace(/[^a-z0-9]/gi,'').slice(0,8);
 const p=idPrefix||auto.current;
 const submissionId=useRef(null);
 if(submissionId.current===null)submissionId.current=makeId();
 const busy=useRef(false);
 const refs={name:useRef(null),phone:useRef(null),consent:useRef(null),form:useRef(null)};
 const [v,setV]=useState(EMPTY);
 const [errors,setErrors]=useState({});
 const [pending,setPending]=useState(false);
 const [done,setDone]=useState(false);
 const set=(k,val)=>setV(s=>({...s,[k]:val}));
 const focusFirst=errs=>{const k=FIELD_ORDER.find(x=>errs[x]);if(k)setTimeout(()=>refs[k].current?.focus(),0)};
 async function submit(e){
  e.preventDefault();
  if(busy.current)return;
  const res=validateInquiry({name:v.name,phone:v.phone,consent:v.consent,source,website:v.website,submissionId:submissionId.current});
  if(!res.ok){const errs=res.errors||{};setErrors(errs);focusFirst(errs);return}
  busy.current=true;setPending(true);setErrors({});
  try{await onSubmit(res.value);setDone(true);setV(EMPTY)}
  catch(err){const errs={form:'등록하지 못했습니다. 잠시 후 다시 시도해 주세요.'};setErrors(errs);focusFirst(errs)}
  finally{busy.current=false;setPending(false)}
 }
 function reset(){submissionId.current=makeId();setDone(false);setErrors({})}
 const d=k=>errors[k]?p+'-'+k+'-err':undefined;
 if(IS_PUBLIC_HOST)return <div className="inquiry-form inquiry-public-contacts"><p className="inquiry-demo-notice">온라인 입력 접수는 준비 중입니다. 아래 이메일 또는 카카오 오픈채팅으로 문의해 주세요.</p><InquiryChannels/></div>;
 return <div className="inquiry-form" data-inquiry-form>
  <p className="inquiry-demo-notice" id={p+'-demo'}><strong>입력 폼은 로컬 데모 · 실제 개인정보 입력 금지</strong><br/>아래 이름·연락처 폼은 이 브라우저 관리자에만 저장되며 본사로 전송되지 않습니다.</p>
  {done?<div className="inquiry-success" role="status"><p>로컬 관리자에 등록되었습니다. 실제 본사 전송은 아닙니다.</p><button type="button" className="inquiry-button" onClick={reset}>새 문의</button></div>
  :<form onSubmit={submit} noValidate aria-describedby={p+'-demo'}>
   <div className="inquiry-field"><label htmlFor={p+'-name'}>이름</label><input ref={refs.name} id={p+'-name'} name="name" type="text" autoComplete="name" required maxLength={40} value={v.name} onChange={e=>set('name',e.target.value)} aria-invalid={errors.name?'true':undefined} aria-describedby={d('name')} disabled={pending}/>{errors.name&&<p className="inquiry-error" id={p+'-name-err'}>{errors.name}</p>}</div>
   <div className="inquiry-field"><label htmlFor={p+'-phone'}>연락처</label><input ref={refs.phone} id={p+'-phone'} name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={30} placeholder="예: 010-0000-0000" value={v.phone} onChange={e=>set('phone',e.target.value)} aria-invalid={errors.phone?'true':undefined} aria-describedby={d('phone')} disabled={pending}/>{errors.phone&&<p className="inquiry-error" id={p+'-phone-err'}>{errors.phone}</p>}</div>
   <div className="inquiry-hp" aria-hidden="true"><label htmlFor={p+'-website'}>website</label><input id={p+'-website'} name="website" type="text" tabIndex={-1} autoComplete="off" value={v.website} onChange={e=>set('website',e.target.value)}/></div>
   <div className="inquiry-field inquiry-consent"><label htmlFor={p+'-consent'}><input ref={refs.consent} id={p+'-consent'} name="consent" type="checkbox" required checked={v.consent} onChange={e=>set('consent',e.target.checked)} aria-invalid={errors.consent?'true':undefined} aria-describedby={d('consent')} disabled={pending}/><span>(필수) 이름과 연락처를 이 브라우저의 로컬 관리자에 저장하는 데 동의합니다. 본사로 전송되지 않는 데모입니다.</span></label>{errors.consent&&<p className="inquiry-error" id={p+'-consent-err'}>{errors.consent}</p>}</div>
   {errors.form&&<p className="inquiry-error inquiry-form-error" id={p+'-form-err'} role="alert" tabIndex={-1} ref={refs.form}>{errors.form}</p>}
   <button type="submit" className="inquiry-button" disabled={pending} aria-busy={pending}>{pending?'등록 중…':'가맹문의 남기기'}</button>
  </form>}
  <InquiryChannels/>
 </div>;
}

function InquiryChannels(){return <section className="inquiry-other-channels" aria-label="이메일과 카카오 문의"><p className="inquiry-other-title">다른 방법으로 문의</p><a className="inquiry-channel-link" href={'mailto:'+FRANCHISE_CONTACTS.email} aria-label={'이메일 문의 '+FRANCHISE_CONTACTS.email}><span>이메일 문의</span><strong>{FRANCHISE_CONTACTS.email}</strong><small>메일 앱 열기 ↗</small></a><a className="inquiry-channel-link" href={FRANCHISE_CONTACTS.openChatUrl} target="_blank" rel="noopener noreferrer" aria-label="카카오 오픈채팅 문의 (새 창)"><span>카카오 오픈채팅</span><strong>상담방 바로가기 ↗</strong><small>새 창으로 열립니다</small></a><p className="inquiry-channel-note">이메일·오픈채팅 문의는 각 채널에서 확인합니다.</p></section>}
