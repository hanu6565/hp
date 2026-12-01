import React,{useState,useEffect,useRef} from 'react';
import NurukCount from './NurukCount.jsx';
import {TwoPromises} from './PopStories.jsx';

// v11 누룩 여정: 기존 NurukStory와 같은 props({c,a,off}) / content 키를 사용합니다.
// 사용자 정정: 누룩 자체를 직접 제조하지 않습니다. 삭제한 제조 안내는 빈 값이면 렌더링하지 않습니다.
const SOURCE_URL='https://encykorea.aks.ac.kr/Article/E0013237';
const STEPS=[{n:1,label:'누룩'},{n:2,label:'풍미'},{n:3,label:'한입'}];
const READ_LINE=.4; // 뷰포트 위에서 40% 지점을 "지금 읽는 줄"로 봅니다.
const LOCK_MS=1500; // 단계 버튼 이동 중 중간 단계 깜빡임 방지(안전 해제 시간)
const pad=n=>(n<10?'0':'')+n;

export default function NurukJourney({c,a,off=false}){
 const copy=c||{},media=a||{};
 const [active,setActive]=useState(1);
 const [jumpFocus,setJumpFocus]=useState(0);
 const sectionRef=useRef(null),steps=useRef([]),lock=useRef(0),lockTimer=useRef(0),scheduleRef=useRef(null);

 useEffect(()=>{
  if(typeof window==='undefined')return;
  let raf=0,disposed=false,resizeObserver=null;
  const measure=()=>{
   raf=0;if(disposed)return;
   const line=window.innerHeight*READ_LINE+1;let next=1;
   steps.current.forEach((el,i)=>{if(el&&el.getBoundingClientRect().top<=line)next=i+1});
   if(lock.current){if(next!==lock.current)return;lock.current=0;clearTimeout(lockTimer.current)}
   setActive(prev=>prev===next?prev:next);
  };
  const schedule=()=>{if(!raf&&!disposed)raf=requestAnimationFrame(measure)};
  scheduleRef.current=schedule;
  // Only three article rectangles, at most once per animation frame. Pixel read line
  // avoids IntersectionObserver percentage rootMargin being based on viewport width.
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  if(typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(schedule);if(sectionRef.current)resizeObserver.observe(sectionRef.current)}
  schedule();
  return()=>{disposed=true;cancelAnimationFrame(raf);resizeObserver?.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);clearTimeout(lockTimer.current);lock.current=0;scheduleRef.current=null};
 },[]);

 const jump=n=>{
  const el=steps.current[n-1];if(!el)return;
  clearTimeout(lockTimer.current);lock.current=n;setActive(n);setJumpFocus(n);
  try{el.scrollIntoView({block:'start',behavior:off?'instant':'smooth'})}catch(err){el.scrollIntoView(true)}
  try{el.focus({preventScroll:true})}catch(err){el.focus()}
  lockTimer.current=setTimeout(()=>{lock.current=0;scheduleRef.current?.()},off?120:LOCK_MS);
 };

 const more=(n,children)=><details className="nj-more" id={'nuruk-step-'+n+'-more'}>
  <summary className="nj-more-summary"><span className="nj-more-closed">자세히 보기</span><span className="nj-more-open">접기</span><span className="nj-sr"> ({n}단계 상세 내용)</span></summary>
  <div className="nj-more-body">{children}</div>
 </details>;

 const stepBody=n=>{
  if(n===1)return more(1,<>
   <p>{copy.step1Body}</p>
   <a className="nuruk-history-source" href={SOURCE_URL} target="_blank" rel="noopener noreferrer">{copy.historySourceLabel} ↗<span className="nj-sr"> (새 창에서 열림)</span></a>
   {(copy.timeTitle||copy.timeBody)&&<div className="nuruk-making-time">{copy.timeTitle&&<h4>{copy.timeTitle}</h4>}{copy.timeBody&&<p>{copy.timeBody}</p>}</div>}
  </>);
  if(n===2)return more(2,<><p>{copy.step2Body}</p><p className="nuruk-depth">{copy.detail}</p><TwoPromises/></>);
  return more(3,<><p>{copy.step3Body}</p><img className="nuruk-finish" src={media.firePhoto} alt="불판에서 완성하는 금막창" loading="lazy" decoding="async"/>{copy.step3Bridge&&<p className="nuruk-to-sauces">{copy.step3Bridge}</p>}</>);
 };

 return <section ref={sectionRef} className={'nuruk-story nuruk-journey brand-chapter'+(off?' nj-motion-off':'')} id="nuruk" aria-label="스크롤로 읽는 누룩 이야기" data-active-step={active}>
  <div className="chapter-heading">
   <p className="eyebrow">{copy.eyebrow}</p>
   <h2 className="brand-heading" data-reveal>{copy.title}</h2>
   <p className="chapter-intro">{copy.body}</p>
  </div>
  <div className="nj-layout">
   <div className="nj-rail">
    <figure className="nj-figure">
     <div className="nj-photo" data-reveal><img src={media.nurukPhoto} alt="금막창의 누룩 이야기 실사진" loading="lazy" decoding="async"/></div>
     <figcaption className="nj-time">
      <span className="nj-time-line"><NurukCount value={copy.timeValue} reduced={off}/><small className="nj-time-unit">{copy.timeUnit}</small></span>
      <span className="nj-time-label">{copy.timeLabel}</span>
     </figcaption>
    </figure>
    <nav className="nj-progress" aria-label="누룩 이야기 읽기 위치">
     <ol>{STEPS.map(s=><li key={s.n}>
      <button type="button" className="nj-progress-button" aria-controls={'nuruk-step-'+s.n} aria-current={active===s.n?'step':undefined} data-active={active===s.n?'true':'false'} onClick={()=>jump(s.n)}>
       <span className="nj-progress-num" aria-hidden="true">{pad(s.n)}</span>
       <span className="nj-progress-label">{s.label}</span>
       <span className="nj-sr">, {STEPS.length}단계 중 {s.n}단계 문단으로 이동</span>
      </button>
     </li>)}</ol>
    </nav>
   </div>
   <div className="nj-chapters">{STEPS.map(({n})=><article key={n} id={'nuruk-step-'+n} ref={el=>{steps.current[n-1]=el}} className="nj-step" tabIndex={-1} aria-labelledby={'nuruk-step-'+n+'-title'} aria-current={active===n?'step':undefined} data-active={active===n?'true':'false'} data-jump-focus={jumpFocus===n?'true':undefined} onBlur={()=>setJumpFocus(f=>f===n?0:f)}>
    <span className="nj-step-number" aria-hidden="true">{pad(n)}</span>
    <h3 id={'nuruk-step-'+n+'-title'}><span className="nj-sr">{STEPS.length}단계 중 {n}단계. </span>{copy['step'+n+'Title']}</h3>
    {stepBody(n)}
   </article>)}</div>
  </div>
  {copy.note&&<p className="chapter-footnote">{copy.note}</p>}
 </section>;
}
