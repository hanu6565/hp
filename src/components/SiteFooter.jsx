import React from 'react';
import {COMPANY_INFO} from '../lib/company.js';
import {FRANCHISE_CONTACTS} from '../lib/franchise-contacts.js';
import {IS_PUBLIC_HOST} from '../lib/config.js';
import {setConsent} from '../lib/analytics.js';
export default function SiteFooter({wordmark,navigate,onToggleMotion,motionOff=false,systemReduced=false,onStatsSettings,notice=''}){
 const go=(e,p)=>{if(navigate){e.preventDefault();navigate(p);if(p==='/')window.scrollTo({top:0,behavior:'instant'})}};
 const stats=()=>{setConsent('unknown');if(onStatsSettings)onStatsSettings();else navigate?.('/')};
 return <footer className="site-footer brand-site-footer" aria-label="금막창 회사 정보와 문의">
  <div className="brand-footer-main">
   <a className="brand-footer-logo" href="/" onClick={e=>go(e,'/')} aria-label="금막창 홈페이지 처음으로">{wordmark?<img src={wordmark} alt="금막창" width="140" height="72"/>:<span>금막창</span>}</a>
   <div className="brand-footer-company"><h2>{COMPANY_INFO.name}</h2><dl><div><dt>대표자</dt><dd>{COMPANY_INFO.representative}</dd></div><div><dt>사업자등록번호</dt><dd>{COMPANY_INFO.businessNumber}</dd></div><div><dt>주소</dt><dd><address>{COMPANY_INFO.address}</address></dd></div></dl></div>
   <div className="brand-footer-contact"><h2>문의</h2><a href={'mailto:'+FRANCHISE_CONTACTS.email}><span>이메일</span><strong>{FRANCHISE_CONTACTS.email}</strong></a><a href={FRANCHISE_CONTACTS.openChatUrl} target="_blank" rel="noopener noreferrer"><span>카카오 오픈채팅</span><strong>문의하기 ↗<span className="brand-footer-sr"> (새 창에서 열림)</span></strong></a></div>
  </div>
  <div className="brand-footer-bottom"><p>© {new Date().getFullYear()} GEUM MAKCHANG. All rights reserved.</p><nav className="brand-footer-links" aria-label="홈페이지 정책과 설정"><a href="/privacy" onClick={e=>go(e,'/privacy')}>개인정보처리 안내</a><button type="button" onClick={stats}>통계 설정</button>{onToggleMotion&&<button type="button" onClick={onToggleMotion} disabled={systemReduced}>{systemReduced?'시스템 모션 줄이기 사용 중':motionOff?'모션 다시 켜기':'모션 줄이기'}</button>}{!IS_PUBLIC_HOST&&navigate&&<a href="/admin" onClick={e=>go(e,'/admin')}>관리자(개발용)</a>}</nav></div>
  {notice&&<p className="brand-footer-notice">{notice}</p>}
 </footer>;
}
