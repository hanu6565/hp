import {DATA_MODE,IS_PUBLIC_HOST} from './lib/config.js';
import React,{useState,useEffect,useMemo} from 'react';
import PublicSite from './PublicSite.jsx';
import AdminApp from './admin/Admin.jsx';
import FranchisePage from './FranchisePage.jsx';
import PrivacyPage from './PrivacyPage.jsx';
import {normalizeAppRoute,routeFromLocation} from './lib/routes.js';
import {loadState,subscribe,commit,getStorageStatus} from './lib/repository.js';
const offlineRoute=()=>location.protocol==='blob:'||location.protocol==='file:';
const initialOfflineRoute=typeof window==='undefined'?'/':normalizeAppRoute(window.__GMHP_ROUTE||'/');
const pathNow=()=>routeFromLocation(location,initialOfflineRoute,window.__GMHP_ROUTE||initialOfflineRoute);
export default function App(){
 const[state,setState]=useState(null),[route,setRoute]=useState(pathNow),[toast,setToast]=useState(null),[error,setError]=useState('');
 useEffect(()=>{let alive=true;loadState().then(s=>alive&&setState(s)).catch(e=>setError(e.message));const unsub=subscribe(s=>alive&&setState(s));const routeEvent=()=>{const next=pathNow();window.__GMHP_ROUTE=next;setRoute(next)};addEventListener('popstate',routeEvent);addEventListener('hashchange',routeEvent);return()=>{alive=false;unsub();removeEventListener('popstate',routeEvent);removeEventListener('hashchange',routeEvent)}},[]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(null),5500);return()=>clearTimeout(t)},[toast]);
 const published=useMemo(()=>state?.contentPublished,[state?.meta?.publishedAt,state===null]);
 const publishedPopups=useMemo(()=>state?.popups||[],[JSON.stringify(state?.popups||[])]);
 const navigate=value=>{const p=normalizeAppRoute(value);if(p===route)return;window.__GMHP_ROUTE=p;try{history.pushState({},'',offlineRoute()?'#'+p:p)}catch{if(offlineRoute())location.hash='#'+p}setRoute(p);scrollTo({top:0,behavior:'instant'})};
 const notify=(message,type='info')=>setToast({message,type,id:Date.now()});
 const submitInquiry=payload=>IS_PUBLIC_HOST?Promise.reject(new Error('온라인 입력 접수는 준비 중입니다. 이메일 또는 카카오로 문의해 주세요.')):commit('inquiry.create',payload);
 const admin=route.startsWith('/admin'),franchise=route==='/franchise',privacy=route==='/privacy';
 useEffect(()=>{document.title=privacy?'개인정보처리 안내 · 금막창':admin?'금막창 관리자 · 로컬 데모':franchise?(IS_PUBLIC_HOST?'금막창 가맹문의':'금막창 가맹문의 · 로컬 미리보기'):'금막창 · 누룩의 시간을, 한 점에';let tag=document.querySelector('meta[name="robots"]');if((admin||franchise||privacy)&&!tag){tag=document.createElement('meta');tag.name='robots';document.head.appendChild(tag)}if(tag)tag.content=admin||franchise||privacy?'noindex,nofollow':'index,follow'},[admin,franchise,privacy]);
 if(admin&&IS_PUBLIC_HOST)return <main className="app-loading"><h1>관리자 페이지는 공개하지 않습니다.</h1><p>운영 인증이 연결되기 전에는 사용할 수 없습니다.</p><a href="/">금막창 홈페이지로 돌아가기</a></main>;
 if(DATA_MODE!=='demo')return <div className="app-loading" role="alert">Supabase 인증·권한·저장소 연결이 완료되기 전에는 실데이터 모드로 실행할 수 없습니다.</div>;
 if(error)return <div className="app-loading" role="alert">저장소를 열 수 없습니다. {error}</div>;
 if(!state)return <div className="app-loading" aria-live="polite">금막창 화면을 준비하고 있습니다.</div>;
 const liveContent=published||state.contentPublished;
 return <>{admin?<><div className="storage-status" role="status">{getStorageStatus().message}</div><AdminApp state={state} onAction={commit} route={route} navigate={navigate} notify={notify}/></>:privacy?<PrivacyPage navigate={navigate}/>:franchise?<FranchisePage content={liveContent} navigate={navigate} onSubmitInquiry={submitInquiry}/>:<PublicSite content={liveContent} popups={publishedPopups} stores={state.stores} navigate={navigate} notify={notify} onSubmitInquiry={submitInquiry}/>}<div className="app-toast-wrap" aria-live="polite">{toast&&<div className={'app-toast '+toast.type}><span>{toast.message}</span><button aria-label="알림 닫기" onClick={()=>setToast(null)}>×</button></div>}</div></>;
}
