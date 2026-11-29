import React,{useState,useEffect,useRef} from 'react';
import {countFrame} from '../lib/nuruk-count.js';
export default function NurukCount({value,reduced=false}){
 const target=Math.max(1,Math.min(999,Math.round(Number(value)||48)));
 const [frame,setFrame]=useState(()=>({value:reduced?target:0,state:reduced?'complete':'waiting'}));
 const ref=useRef(null),done=useRef(reduced),lastTarget=useRef(target);
 useEffect(()=>{
  let raf=0,cancelled=false,observer;
  if(lastTarget.current!==target){lastTarget.current=target;done.current=false;setFrame({value:0,state:'waiting'})}
  if(reduced||done.current){done.current=true;setFrame({value:target,state:'complete'});return}
  const start=()=>{if(cancelled||done.current)return;observer?.disconnect();let began=null;setFrame({value:0,state:'running'});
   const tick=now=>{if(cancelled)return;if(began===null)began=now;const result=countFrame(now-began,target);setFrame({value:result.value,state:result.complete?'complete':'running'});if(result.complete)done.current=true;else raf=requestAnimationFrame(tick)};
   raf=requestAnimationFrame(tick);
  };
  if(typeof IntersectionObserver==='undefined')start();else{observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))start()},{threshold:.45});if(ref.current)observer.observe(ref.current)}
  return()=>{cancelled=true;cancelAnimationFrame(raf);observer?.disconnect()};
 },[target,reduced]);
 const digits=String(frame.value).padStart(String(target).length,'0').split('');
 return <strong ref={ref} className={'nuruk-counter is-'+frame.state} data-count-value={frame.value} data-count-state={frame.state} data-count-target={target}><span className="count-sr-only">{target}</span><span className="count-visual" aria-hidden="true">{digits.map((digit,i)=><span className="count-digit-window" key={i}><span className="count-digit" key={i+'-'+digit}>{digit}</span></span>)}</span></strong>;
}
