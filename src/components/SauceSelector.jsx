import React,{useEffect,useRef} from 'react';
import {sauceFanProgress} from '../lib/sauce-fan.js';

export default function SauceSelector({c,a,off=false}){
 const names=[c.choice1,c.choice2,c.choice3],srcs=[a.sauce1,a.sauce2,a.sauce3];
 const gallery=useRef(null);
 useEffect(()=>{
  const el=gallery.current;if(!el)return;let raf=0,disposed=false,observer=null;
  const paint=()=>{raf=0;if(disposed)return;const p=sauceFanProgress(el.getBoundingClientRect().top,window.innerHeight,off);el.style.setProperty('--sauce-fan-p',String(p));el.dataset.spread=p.toFixed(3)};
  const schedule=()=>{if(!raf&&!disposed)raf=requestAnimationFrame(paint)};
  paint();if(!off){window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(schedule);observer.observe(el)}}
  return()=>{disposed=true;cancelAnimationFrame(raf);observer?.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule)};
 },[off]);
 const photoNotes=['누룩소금 시즈닝을 곁들인 막창','당귀고추장소스를 곁들인 막창','막창이 촘촘히 놓인 불판과 주황빛 막장에 찍는 한 점'];
 return <section className="sauce-story sauce-fan-story brand-chapter" id="sauces" aria-label="금막창의 킥 세 가지 소스">
  <div className="chapter-heading"><p className="eyebrow" data-reveal>{c.eyebrow}</p><h2 className="brand-heading" data-reveal>{c.title}</h2><p className="chapter-intro">{c.body}</p></div>
  <div className="sauce-fan-layout">
   <div ref={gallery} className="sauce-fan-gallery" role="group" aria-label="세 가지 소스 사진" data-motion={off?'off':'scroll'}>
    {names.map((name,i)=><figure key={i} className="sauce-fan-card" data-position={i} data-photo-mapping="matched" data-photo-source={i<2?'actual':'ai-generated'}>
     <span className="sauce-fan-image"><img src={srcs[i]} alt={name+': '+photoNotes[i]} width="960" height="1280" loading="eager" decoding="async"/></span>
     <figcaption className="sauce-fan-name" id={'sauce-name-'+i}>{name}</figcaption>
    </figure>)}
   </div>
   <div className="sauce-profile-list">{names.map((name,i)=><article key={i} className="sauce-profile" aria-labelledby={'sauce-profile-title-'+i}><h3 id={'sauce-profile-title-'+i}>{name}</h3><p>{c['choice'+(i+1)+'Body']}</p></article>)}</div>
  </div>
  <p className="chapter-footnote">누룩소금 시즈닝, 당귀고추장소스, 막장은 본사에서 준비합니다.</p>
 </section>;
}
