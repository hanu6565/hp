import React from 'react';
import {IS_PUBLIC_HOST} from './lib/config.js';
import {DEFAULT_CONTENT} from './lib/defaults.js';
import {FranchiseDetails} from './components/FranchiseDraft.jsx';
import InquiryForm from './components/InquiryForm.jsx';

export default function FranchisePage({content,navigate,onSubmitInquiry}){
 const c={...DEFAULT_CONTENT.sections.franchise,...content?.sections?.franchise};
 const go=(e,path)=>{e.preventDefault();navigate?.(path)};
 const jump=e=>{e.preventDefault();document.getElementById('franchise-inquiry')?.scrollIntoView?.({block:'start'});document.getElementById('franchise-page-name')?.focus?.({preventScroll:true})};
 return <div className="public-site story-v7 story-v11 franchise-page">
  <header className="franchise-page-header">
   <a className="franchise-page-brand" href="/" onClick={e=>go(e,'/')}>금막창</a>
   <nav aria-label="가맹문의 페이지"><a href="/" onClick={e=>go(e,'/')}>홈으로</a><a href="#franchise-inquiry" onClick={jump}>문의하기</a></nav>
  </header>
  <main className="franchise-page-main">
   <div className="franchise-page-intro"><p className="eyebrow">{c.eyebrow}</p><h1>가맹문의</h1><p className="franchise-page-lead">{c.body}</p><p className="franchise-draft-notice">{c.sampleNotice}</p></div>
   <div className="franchise-page-grid">
    <aside className="franchise-page-widget" id="franchise-inquiry" aria-labelledby="franchise-inquiry-title">
     <h2 id="franchise-inquiry-title">문의 남기기</h2>
     <InquiryForm onSubmit={onSubmitInquiry} source="page" idPrefix="franchise-page"/>
    </aside>
    <section className="franchise-page-details" aria-labelledby="franchise-details-title">
     <h2 id="franchise-details-title">{c.title}</h2>
     <FranchiseDetails c={c}/>
    </section>
   </div>
  </main>
  <footer className="franchise-page-footer"><small>금막창 가맹 안내는 검토용 예시이며 확정된 조건이 아닙니다.</small>{!IS_PUBLIC_HOST&&navigate&&<a href="/admin/inquiries" onClick={e=>go(e,'/admin/inquiries')}>관리자 문의 확인 (개발용)</a>}</footer>
 </div>;
}
