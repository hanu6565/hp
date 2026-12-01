import React,{useState,useEffect,useRef} from 'react';
import {IS_PUBLIC_HOST} from './lib/config.js';
import {DEFAULT_CONTENT} from './lib/defaults.js';
import InquiryForm from './components/InquiryForm.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import BrandFilm from './components/BrandFilm.jsx';
import {NurukStory,SauceStory,MenuStory,FranchiseStory,StoreStory} from './components/BrandStory.jsx';
import {heroFrame} from './lib/hero-motion.js';
import BrandWordmark from './components/BrandWordmark.jsx';
import {BrandPromise,TasteProofs} from './components/PopStories.jsx';
import {safeLink} from './lib/repository.js';
import {getConsent,setConsent,track,pageView,startEngagement} from './lib/analytics.js';
const seenPopups=new Set();
const dayKey=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(new Date());
function storeGet(kind,key){try{return window[kind].getItem(key)}catch{return null}}
function storeSet(kind,key,val){try{window[kind].setItem(key,val)}catch{}}
function PublicDialog({open,onClose,children,label,className='',busy=false}){
 const ref=useRef(null);
 useEffect(()=>{if(!open)return;const before=document.body.style.overflow,focus=document.activeElement;document.body.style.overflow='hidden';ref.current?.showModal();return()=>{ref.current?.close();document.body.style.overflow=before;focus?.focus?.({preventScroll:true})}},[open]);
 return <dialog ref={ref} className={className} aria-label={label} onCancel={e=>{e.preventDefault();if(!busy)onClose()}}><button className="close-button" type="button" onClick={onClose} disabled={busy} aria-label="닫기"><span aria-hidden="true">×</span></button>{children}</dialog>
}
function heroText(value){return String(value||'').trim().replace(/[.。．]+$/u,'')}
function HeroPhrase({text,side}){const value=heroText(text);let lines=value.split(/\r?\n/).filter(Boolean);if(lines.length===1){const words=value.split(/\s+/),at=side==='left'?1:Math.max(1,words.length-1);lines=[words.slice(0,at).join(' '),words.slice(at).join(' ')].filter(Boolean)}return <p className={'hero-side hero-side-'+side+' hero-impact'} aria-label={value}>{lines.map((line,i)=><React.Fragment key={i}>{i>0?' ':null}<span className="hero-phrase-line">{line}</span></React.Fragment>)}</p>}
const arrow=<span aria-hidden="true">↗</span>;
export default function PublicSite({content,popups,stores,navigate,notify,onSubmitInquiry}){
 const c=Object.fromEntries(Object.entries(DEFAULT_CONTENT.sections).map(([key,val])=>[key,{...val,...content.sections?.[key]}])),a={...DEFAULT_CONTENT.assets,...content.assets};
 const [modal,setModal]=useState(null),[cook,setCook]=useState(0),[reduced,setReduced]=useState(false),[systemReduced,setSystemReduced]=useState(false),[consent,setConsentState]=useState(getConsent()),[campaign,setCampaign]=useState(null),[onDark,setOnDark]=useState(false),[heroActive,setHeroActive]=useState('flat'),[footerVisible,setFooterVisible]=useState(false);
 const site=useRef(null);
 const [inquiryBusy,setInquiryBusy]=useState(false);
 const submitWidgetInquiry=async payload=>{setInquiryBusy(true);try{return await onSubmitInquiry(payload)}finally{setInquiryBusy(false)}};
 const popupSignature=JSON.stringify(popups),off=reduced||systemReduced;
 const navItems=[['nuruk','브랜드 이야기'],['menu','메뉴 소개'],['sauces','세 가지 소스'],['fire','조리 이야기'],['franchise','가맹 안내'],['stores','매장 안내']];
 useEffect(()=>{const q=matchMedia('(prefers-reduced-motion:reduce)');const fn=()=>setSystemReduced(q.matches);fn();q.addEventListener('change',fn);return()=>q.removeEventListener('change',fn)},[]);
 useEffect(()=>{document.documentElement.classList.toggle('user-reduced-motion',off);return()=>document.documentElement.classList.remove('user-reduced-motion')},[off]);
 useEffect(()=>{if(consent!=='granted')return;pageView();return startEngagement()},[consent]);
 useEffect(()=>{
  const root=site.current;if(!root)return;root.classList.add('motion-ready');
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-visible');observer.unobserve(e.target)}}),{threshold:.08});
  root.querySelectorAll('[data-reveal]').forEach(el=>observer.observe(el));
  const sectionObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){track('section_view',e.target.id);sectionObserver.unobserve(e.target)}}),{threshold:.2});
  root.querySelectorAll('section[id]').forEach(el=>sectionObserver.observe(el));
  let raf=0;const clamp=n=>Math.max(0,Math.min(1,n));
  const paint=()=>{raf=0;const y=window.scrollY,h=innerHeight;const footer=root.querySelector('.brand-site-footer');setFooterVisible(!!footer&&footer.getBoundingClientRect().top<h);const clamp=n=>Math.max(0,Math.min(1,n));for(const [id,prop]of [['top','--hero-p'],['nuruk','--story-p'],['menu','--menu-p'],['fire','--invite-p']]){const el=root.querySelector('#'+id);if(el){const r=el.getBoundingClientRect();if(id==='top'){const pin=el.querySelector('.hero-pin');const travel=Math.max(1,el.offsetHeight-(pin?.offsetHeight||h));const frame=heroFrame(Math.max(0,-r.top),travel,off);root.style.setProperty('--hero-p',String(frame.progress));root.style.setProperty('--hero-blend',String(frame.blend));root.style.setProperty('--hero-sequence-progress',String(frame.progress));root.dataset.heroComplete=String(frame.complete);setHeroActive(previous=>previous===frame.active?previous:frame.active)}else root.style.setProperty(prop,off?0:clamp((h-r.top)/(h+r.height)))}}setOnDark(['menu','brand-film'].some(id=>{const el=root.querySelector('#'+id);if(!el)return false;const r=el.getBoundingClientRect();return r.top<80&&r.bottom>80}));const bar=root.querySelector('.read-progress');if(bar)bar.style.transform='scaleX('+clamp(y/Math.max(1,document.documentElement.scrollHeight-h))+')'};
  const schedule=()=>{if(!raf)raf=requestAnimationFrame(paint)};addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);paint();
  return()=>{observer.disconnect();sectionObserver.disconnect();cancelAnimationFrame(raf);removeEventListener('scroll',schedule);removeEventListener('resize',schedule);root.classList.remove('motion-ready')}
 },[content,off,consent]);
 useEffect(()=>{if(consent==='unknown'||modal)return;const now=Date.now();const eligible=popups.find(p=>{if(!p.enabled||(p.startAt&&Date.parse(p.startAt)>now)||(p.endAt&&Date.parse(p.endAt)<now)||seenPopups.has(p.id))return false;const k='gmhp-popup-'+p.id;if(storeGet('localStorage',k+'-day')===dayKey())return false;if(p.frequency==='session'&&storeGet('sessionStorage',k))return false;if(p.frequency==='day'&&storeGet('localStorage',k)===dayKey())return false;return true});if(!eligible)return;const t=setTimeout(()=>{setCampaign(eligible);setModal('popup');track('popup_view',eligible.title)},700);return()=>clearTimeout(t)},[popupSignature,consent,modal]);
 const closePopup=(day=false)=>{if(campaign){seenPopups.add(campaign.id);const k='gmhp-popup-'+campaign.id;storeSet('sessionStorage',k,'1');if(campaign.frequency==='day')storeSet('localStorage',k,dayKey());if(day)storeSet('localStorage',k+'-day',dayKey())}setModal(null)};
 const revealTarget=id=>{const target=document.getElementById(id);if(!target)return null;let parent=target.parentElement;while(parent){if(parent.tagName==='DETAILS')parent.open=true;parent=parent.parentElement}return target};
 useEffect(()=>{const revealHash=()=>{let id=location.hash.slice(1);try{id=decodeURIComponent(id)}catch{}if(id==='two-promises'){const target=revealTarget(id);requestAnimationFrame(()=>target?.scrollIntoView({behavior:'instant',block:'start'}))}};revealHash();addEventListener('hashchange',revealHash);return()=>removeEventListener('hashchange',revealHash)},[]);
 const go=(e,id,label)=>{e?.preventDefault();setModal(null);if(label)track('cta_click',label);requestAnimationFrame(()=>revealTarget(id)?.scrollIntoView({behavior:off?'auto':'smooth',block:'start'}))};
 const auth=kind=>{track('cta_click',kind+' 버튼');notify(kind+'은 Supabase 연결 후 제공됩니다. 현재는 버튼만 준비되어 있습니다.')};
 return <div ref={site} className={'public-site vg-site story-v7 story-v11'+(off?' motion-off':'')} data-hero-active={heroActive}>
<a className="skip" href="#main" onClick={e=>go(e,'main')}>본문으로 바로가기</a>
<header className={'header'+(onDark?' on-dark':'')}><a className="brand" href="#top" aria-label="금막창 처음으로" onClick={e=>go(e,'top')}><img src={a.wordmark} alt="금막창" width="110" height="54"/></a><div className="header-actions">{!IS_PUBLIC_HOST&&<><button className="auth-button" onClick={()=>auth('로그인')}>로그인</button><button className="auth-button signup" onClick={()=>auth('회원가입')}>회원가입</button></>}<button className="menu-toggle" aria-label="전체 메뉴 열기" aria-haspopup="dialog" onClick={()=>setModal('nav')}><span/><span/></button></div><div className="read-progress"/></header>
<main id="main">
<section className="vg-hero hero-sequence" id="top" aria-label="금막창 첫 화면"><div className="hero-pin"><div className="hero-stage"><HeroPhrase text={c.hero.eyebrow} side="left"/><div className="hero-dish"><img className="hero-product hero-product-flat" src={a.heroFood} alt={c.menu.flatName} aria-hidden={heroActive!=='flat'} width="1000" height="1000" fetchPriority="high"/><img className="hero-product hero-product-round" src={a.menuRound} alt={c.menu.roundName} aria-hidden={heroActive!=='round'} width="1000" height="1000" loading="eager"/></div><HeroPhrase text={c.hero.sideRight} side="right"/></div><div className="hero-sequence-status"><div className="hero-sequence-name"><p aria-live="polite">{heroActive==='flat'?c.menu.flatName:c.menu.roundName}</p></div><p className="hero-sequence-note">{heroText(heroActive==='flat'?c.hero.scrollHint:c.hero.nextHint)}</p><div className="hero-sequence-meter" aria-hidden="true"><span/></div></div><div className="hero-caption"><p>{heroText(c.hero.title).replace(/\n/g,' ')}</p></div></div></section>
<BrandWordmark text={c.hero.displayName}/><BrandPromise/><TasteProofs off={off}/><NurukStory c={c.nuruk} a={a} off={off}/><BrandFilm/><SauceStory c={c.sauces} a={a} off={off}/><MenuStory c={c.menu} a={a}/><FranchiseStory c={c.franchise} a={a} onInquire={()=>navigate('/franchise')}/><StoreStory c={c.stores} stores={stores||[]}/>
</main>
<SiteFooter wordmark={a.wordmark} navigate={navigate} onToggleMotion={()=>setReduced(x=>!x)} motionOff={reduced} systemReduced={systemReduced} onStatsSettings={()=>setConsentState('unknown')}/>
{consent!=='unknown'&&!footerVisible&&<button type="button" className="franchise-floating-cta" aria-haspopup="dialog" onClick={()=>setModal('franchise-inquiry')}>가맹문의</button>}
<PublicDialog open={modal==='franchise-inquiry'} busy={inquiryBusy} onClose={()=>{if(!inquiryBusy)setModal(null)}} label="가맹문의 위젯" className="franchise-widget-dialog information-dialog"><h2>가맹문의</h2><p>{IS_PUBLIC_HOST?'이메일 또는 카카오 오픈채팅으로 문의해 주세요.':'이름과 연락처를 남겨 상담 요청을 등록해 보세요.'}</p>{modal==='franchise-inquiry'&&<InquiryForm onSubmit={submitWidgetInquiry} source="widget" idPrefix="franchise-widget"/>}<a className="underlined-link" href="/franchise" onClick={e=>{e.preventDefault();setModal(null);navigate('/franchise')}}>가맹 안내 자세히 보기 ↗</a></PublicDialog>
<PublicDialog open={modal==='nav'} onClose={()=>setModal(null)} label="전체 메뉴" className="navigation"><nav className="vg-nav-groups"><section><h2>ABOUT GEUM</h2><a href="#brand-promise" onClick={e=>go(e,'brand-promise')}>브랜드 약속</a><a href="#taste-proofs" onClick={e=>go(e,'taste-proofs')}>4가지 증명</a><a href="#two-promises" onClick={e=>go(e,'two-promises')}>2가지 약속</a><a href="#nuruk" onClick={e=>go(e,'nuruk')}>브랜드 이야기</a><a href="#brand-film" onClick={e=>go(e,'brand-film')}>브랜드필름</a><a href="#stores" onClick={e=>go(e,'stores')}>매장 안내</a></section><section><h2>OUR DISHES</h2><a href="#sauces" onClick={e=>go(e,'sauces')}>세 가지 소스</a><a href="#menu" onClick={e=>go(e,'menu')}>금막창 메뉴</a><a href="#lunch" onClick={e=>go(e,'lunch')}>점심메뉴</a></section><section><h2>COOKING</h2><button onClick={()=>setModal('cooking')}>조리 이야기</button></section><section><h2>FRANCHISE</h2><a href="/franchise" onClick={e=>{e.preventDefault();setModal(null);navigate('/franchise')}}>가맹 안내</a></section>{!IS_PUBLIC_HOST&&<section><h2>ACCOUNT</h2><button onClick={()=>auth('로그인')}>로그인</button><button onClick={()=>auth('회원가입')}>회원가입</button></section>}</nav></PublicDialog>



<PublicDialog open={modal==='cooking'} onClose={()=>setModal(null)} label="조리 이야기" className="cooking-dialog information-dialog"><p className="eyebrow">{c.fire.eyebrow}</p><h2>{c.fire.title}</h2><p className="lead">{c.fire.body}</p><div className="cook-controls" role="group" aria-label="조리 단계">{[0,1,2].map(i=><button key={i} aria-pressed={cook===i} onClick={()=>{setCook(i);track('cta_click','조리 단계 '+(i+1))}}><span>0{i+1}</span>{c.fire['step'+(i+1)+'Title']}</button>)}</div><div className="cook-detail" aria-live="polite"><h3>{c.fire['step'+(cook+1)+'Title']}</h3><p>{c.fire['step'+(cook+1)+'Body']}</p></div><p className="fine">{c.fire.note}</p></PublicDialog>

<PublicDialog open={modal==='popup'&&!!campaign} onClose={()=>closePopup()} label={campaign?.title||'안내'} className="campaign-dialog">{campaign&&<>{campaign.image&&<img className="campaign-image" src={campaign.image} alt=""/>}<h2>{campaign.title}</h2><p>{campaign.body}</p>{campaign.linkLabel&&safeLink(campaign.linkUrl)&&<a className="solid-link" href={campaign.linkUrl} onClick={e=>{track('popup_click',campaign.title);if(campaign.linkUrl.startsWith('#')){e.preventDefault();closePopup();requestAnimationFrame(()=>document.getElementById(campaign.linkUrl.slice(1))?.scrollIntoView({behavior:off?'auto':'smooth'}))}}}>{campaign.linkLabel}<span aria-hidden="true">↗</span></a>}<div className="campaign-actions"><button onClick={()=>closePopup(true)}>오늘 보지 않기</button><button onClick={()=>closePopup()}>닫기</button></div></>}</PublicDialog>
{consent==='unknown'&&<aside className="consent-banner" aria-label="방문 통계 동의"><div><strong>방문 통계를 허용하시겠어요?</strong><p>허용할 때만 익명 방문·유입·버튼 클릭을 이 브라우저에 기록합니다. Google Analytics에 전송하지 않습니다.</p></div><button onClick={()=>{setConsent('denied');setConsentState('denied')}}>필수만</button><button className="consent-accept" onClick={()=>{setConsent('granted');setConsentState('granted')}}>통계 허용</button></aside>}
</div>}
