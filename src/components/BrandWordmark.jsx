import React,{useLayoutEffect,useRef} from 'react';
export default function BrandWordmark({text}){
 const ref=useRef(null);
 const title=String(text||'GEUM MAKCHANG').trim().toUpperCase();
 const words=title.split(/\s+/);
 const rows=words.length>1?[words[0],words.slice(1).join(' ')]:[title];
 useLayoutEffect(()=>{
  const el=ref.current;if(!el)return;let cancelled=false,raf=0,lastWidth=0;
  const fit=(force=false)=>{if(cancelled)return;const box=getComputedStyle(el),width=el.clientWidth-parseFloat(box.paddingLeft||0)-parseFloat(box.paddingRight||0);if(!width||(!force&&width===lastWidth))return;lastWidth=width;for(const line of el.querySelectorAll('.wordmark-fit-line')){if(!line.getClientRects().length)continue;for(let pass=0;pass<3;pass++){const size=parseFloat(getComputedStyle(line).fontSize),natural=line.getBoundingClientRect().width;if(!(natural>0&&size>0)||Math.abs(natural-width)<.25)break;line.style.fontSize=(Math.max(16,width*size/natural)).toFixed(3)+'px'}}el.dataset.fitted='true'};
  const schedule=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>fit())};
  fit(true);const resize=new ResizeObserver(schedule);resize.observe(el);addEventListener('resize',schedule);
  document.fonts?.load('900 100px "Inter Tight"').then(()=>fit(true)).catch(()=>fit(true));
  return()=>{cancelled=true;cancelAnimationFrame(raf);resize.disconnect();removeEventListener('resize',schedule)};
 },[title]);
 const letters=(line,offset=0)=>Array.from(line).map((letter,i)=><span className="wordmark-letter" key={i} style={{'--letter-delay':Math.min((offset+i)*20,260)+'ms'}}>{letter===' '?'\u00a0':letter}</span>);
 return <div ref={ref} className="brand-bridge brand-clean" data-reveal aria-label="금막창 브랜드 이름"><h1 aria-label={title}><span className="wordmark-desktop" aria-hidden="true"><span className="wordmark-fit-line">{letters(title)}</span></span><span className="wordmark-mobile" aria-hidden="true">{rows.map((line,i)=><span className="wordmark-mobile-row" key={i}><span className="wordmark-fit-line">{letters(line,i?words[0].length+1:0)}</span></span>)}</span></h1></div>;
}
