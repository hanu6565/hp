import React from 'react';
import SiteFooter from './components/SiteFooter.jsx';
import {COMPANY_INFO} from './lib/company.js';
import {FRANCHISE_CONTACTS} from './lib/franchise-contacts.js';
import {DEFAULT_CONTENT} from './lib/defaults.js';
export default function PrivacyPage({navigate}){
 return <div className="public-site story-v7 story-v11 privacy-page"><header className="privacy-page-header"><a href="/" onClick={e=>{e.preventDefault();navigate('/')}}>금막창</a><a href="/" onClick={e=>{e.preventDefault();navigate('/')}}>홈으로</a></header>
  <main className="privacy-page-main"><p className="eyebrow">WEBSITE INFORMATION</p><h1>개인정보처리 안내</h1><p className="privacy-page-lead">{COMPANY_INFO.name}가 운영하는 금막창 공개 홈페이지의 현재 정보 처리 방식을 안내합니다.</p><p className="privacy-updated">최종 안내일: {COMPANY_INFO.privacyUpdated}</p>
   <section><h2>1. 홈페이지 내 온라인 접수</h2><p>현재 공개 홈페이지에서는 회원가입, 로그인, 이름·연락처 입력을 통한 온라인 문의 접수를 운영하지 않습니다. 운영 DB 및 관리자 인증이 연결되기 전까지 공개 관리자 화면과 개인정보 입력 폼을 비활성화했습니다.</p></section>
   <section><h2>2. 이메일·카카오 문의</h2><p>이메일과 카카오 오픈채팅 링크는 이용자가 선택한 메일 앱 또는 해당 서비스로 연결됩니다. 링크를 누르는 것만으로 이 홈페이지가 문의 내용을 자동 전송하거나 상담방에 자동 참여시키지는 않습니다. 해당 채널에서 직접 보내는 내용과 회신 정보의 처리는 홈페이지의 브라우저 내 저장과 별개입니다. 문의 정보의 보관·삭제에 관한 사항은 아래 연락처로 확인하거나 요청할 수 있습니다.</p></section>
   <section><h2>3. 브라우저 저장과 선택적 방문 통계</h2><p>사이트는 통계 동의 상태와 팝업 닫기 설정 등을 이용자 브라우저의 로컬 저장소에 보관할 수 있습니다. 방문 통계를 허용한 경우에만 무작위 방문자·세션 식별값, 방문 시각, 유입 출처의 호스트, 페이지·구간·버튼 이용과 체류 정보가 브라우저의 IndexedDB 또는 임시 메모리에 기록됩니다. 이름·연락처는 통계에 포함하지 않으며, 이 자체 통계 이벤트를 운영 서버나 Google Analytics로 전송하지 않습니다.</p><p>통계 설정은 언제든 변경할 수 있습니다. 거부하면 추가 통계 기록이 중단되고 방문자·세션 식별값이 초기화됩니다. 기존 로컬 기록에는 별도 시간 기준 자동 삭제가 설정되어 있지 않습니다. 브라우저의 해당 사이트 데이터 삭제 기능으로 로컬 기록을 삭제할 수 있으며, 임시 메모리 기록은 페이지를 다시 열면 초기화될 수 있습니다.</p></section>
   <section><h2>4. 외부 지도와 호스팅</h2><p>페이지 제공에는 Vercel 호스팅을 이용하며, 매장 안내에는 Google 지도가 표시됩니다. 페이지 또는 지도를 불러오는 과정에서 브라우저와 해당 서비스 사이에 통신이 발생할 수 있습니다. 이메일·카카오·Google 지도 등 외부 서비스에서 이루어지는 정보 처리는 각 서비스의 정책과 설정을 함께 확인해 주세요.</p></section>
   <section><h2>5. 정보 관련 문의</h2><p>홈페이지와 문의 채널의 정보 처리, 열람·정정·삭제 등에 관한 확인이나 요청은 아래 창구로 보내실 수 있습니다.</p><dl className="privacy-contact"><div><dt>운영 사업자</dt><dd>{COMPANY_INFO.name}</dd></div><div><dt>주소</dt><dd>{COMPANY_INFO.address}</dd></div><div><dt>이메일</dt><dd><a href={'mailto:'+FRANCHISE_CONTACTS.email}>{FRANCHISE_CONTACTS.email}</a></dd></div></dl></section>
   <p className="privacy-scope-note">이 안내는 현재 공개 홈페이지의 실제 기능 범위를 설명합니다. 향후 온라인 문의 접수·회원 서비스·외부 통계 도구 등을 도입할 때에는 수집 항목·목적·보관 기간·위탁 및 국외 이전 등 해당 운영 방식에 맞는 사항을 확정하여 별도 안내를 갱신합니다.</p>
  </main><SiteFooter wordmark={DEFAULT_CONTENT.assets.wordmark} navigate={navigate}/></div>;
}
