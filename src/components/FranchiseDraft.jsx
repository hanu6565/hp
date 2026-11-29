import React,{useState} from 'react';

// Local review draft only. No lead form, transmission, or unverified numeric claims.
export default function FranchiseDraft({c,a,onInquire}){
 return <section className="franchise-story franchise-draft brand-chapter" id="fire" aria-label="금막창 가맹 안내 수정용 예시">
  <span id="franchise" className="chapter-anchor"/>
  <div className="franchise-intro">
   <div className="franchise-copy">
    <p className="eyebrow" data-reveal>{c.eyebrow}</p>
    <span className="franchise-draft-label">{c.sampleLabel}</span>
    <h2 className="brand-heading" data-reveal>{c.title}</h2>
    <p className="chapter-intro">{c.body}</p>
    <p className="franchise-draft-notice">{c.sampleNotice}</p>
    <a className="underlined-link franchise-inquiry-link" href="/franchise" onClick={e=>{e.preventDefault();onInquire?.()}}>{c.ctaLabel||'가맹문의'} ↗</a>
   </div>
   <figure className="franchise-window" data-reveal><picture className="franchise-interior-picture"><source media="(max-width:760px)" srcSet={a.interiorMobilePhoto||a.interiorPhoto}/><img src={a.interiorPhoto} alt="금막창의 실제 매장 공간: 테이블과 전용 불판" width="1600" height="1067" loading="lazy" decoding="async"/></picture><figcaption>금막창 실제 매장 공간</figcaption></figure>
  </div>
 </section>;
}

// Moved verbatim from the former main-page section; used by FranchisePage.
export function FranchiseDetails({c}){
 const [phase,setPhase]=useState(1);
 return <div className="franchise-details-body">
  <div className="franchise-facts">
   {[1,2].map(n=><article key={n}><span className="franchise-mini-label">확인된 운영 기반 / 0{n}</span><h3>{c['detail'+n+'Title']}</h3><p>{c['detail'+n+'Body']}</p></article>)}
  </div>
  <div className="franchise-supply-flow" aria-label="확인된 본사 공급과 매장 조리 흐름">{['본사 제조','냉동 배송','냉장 해동','오븐 초벌','테이블 마무리'].map((step,i)=><React.Fragment key={step}>{i>0&&<span className="supply-arrow" aria-hidden="true">→</span>}<span>{step}</span></React.Fragment>)}</div>

  <div className="franchise-draft-block">
   <div className="franchise-section-heading"><span className="franchise-mini-label">지원 구성 예시</span><h3>{c.supportTitle}</h3><p>{c.supportNote}</p></div>
   <div className="franchise-support-grid">{[1,2,3].map(n=><article key={n}><span className="franchise-support-number">0{n}</span><h4>{c['support'+n+'Title']}</h4><p>{c['support'+n+'Body']}</p></article>)}</div>
  </div>

  <div className="franchise-draft-block">
   <div className="franchise-section-heading"><span className="franchise-mini-label">개설 절차 예시</span><h3>{c.processTitle}</h3><p>{c.processNote}</p></div>
   <div className="franchise-phase-navigator"><div className="franchise-phase-track" aria-hidden="true"><span style={{width:((phase-1)/4*100)+'%'}}/></div><div className="franchise-phases" role="group" aria-label="가맹 개설 절차 예시 단계 선택">{[1,2,3,4,5].map(n=><button type="button" key={n} className="franchise-phase-button" aria-pressed={phase===n} aria-controls="franchise-phase-detail" onClick={()=>setPhase(n)}><span>0{n}</span><strong>{c['process'+n+'Title']}</strong></button>)}</div></div>
   <div className="franchise-phase-detail" id="franchise-phase-detail" aria-live="polite" aria-atomic="true"><span className="franchise-mini-label">예시 단계 0{phase}</span><h4>{c['process'+phase+'Title']}</h4><p>{c['process'+phase+'Body']}</p></div>
  </div>

  <div className="franchise-bottom-grid franchise-draft-block">
   <div className="franchise-cost" id="franchise-cost">
    <div className="franchise-section-heading"><span className="franchise-mini-label">금액·조건 입력 대기</span><h3 id="franchise-cost-heading">{c.costTitle}</h3><p>{c.costNote}</p></div>
    <table aria-labelledby="franchise-cost-heading"><thead><tr><th scope="col">항목</th><th scope="col">금액·조건</th></tr></thead><tbody>{[1,2,3,4,5].map(n=><tr key={n}><th scope="row">{c['cost'+n+'Name']}</th><td>{c['cost'+n+'Value']}</td></tr>)}</tbody></table>
   </div>
   <div className="franchise-faq">
    <div className="franchise-section-heading"><span className="franchise-mini-label">FAQ · 검토용 초안</span><h3>{c.faqTitle}</h3></div>
    {[1,2,3,4].map(n=><details key={n}><summary>{c['faq'+n+'Question']}</summary><p>{c['faq'+n+'Answer']}</p></details>)}
   </div>
  </div>
 </div>;
}
