import React,{useEffect,useId,useMemo,useState} from 'react';
import {getPublishedStores,normalizeStore,buildMapSearchUrl,buildMapEmbedUrl,isAllowedEmbedUrl,toTelHref} from '../lib/stores.js';

// 금막창 v11 지점 탐색기: 공개 지점 버튼 목록 + 선택 지점 1곳의 정보와 Google 지도 1개.
// 스타일은 StoreExplorer.css (부모가 styles.css에 합침). 이 파일에서 CSS를 import하지 않는다.

const MAP_SEARCH_PREFIX='https://www.google.com/maps/search/?api=1&query=';

// 공개 지점만, 정렬 순서 그대로, 저장 helper 기준으로 재정규화(태그/URL/잘못된 전화 제거). 순수 함수.
export function getExplorerStores(stores){
  const seen=new Set();
  const out=[];
  getPublishedStores(Array.isArray(stores)?stores:[]).forEach((raw,i)=>{
    const rawId=typeof raw.id==='string'?raw.id.trim():'';
    const n=normalizeStore({...raw,id:rawId||'store-auto-'+(i+1)},i+1);
    if(!n||seen.has(n.id))return;
    seen.add(n.id);
    out.push(n);
  });
  return out;
}

// 선택 id가 공개 목록에 없으면(삭제/숨김/미선택) 첫 공개 지점, 공개 0개면 null. 순수 함수.
export function resolveActiveStore(visible,selectedId){
  if(!Array.isArray(visible)||!visible.length)return null;
  return visible.find(s=>s.id===selectedId)||visible[0];
}

// 화면 표시용 안전 값. 전화는 tel 링크가 만들어지는 확정 번호만, 비어 있는 항목은 ''.
export function getStoreView(store){
  if(!store)return null;
  const tel=toTelHref(store.phone);
  const embed=buildMapEmbedUrl(store);
  const search=buildMapSearchUrl(store);
  return {
    phone:tel?String(store.phone).trim():'',
    tel,
    hours:String(store.hours||'').trim(),
    note:String(store.note||'').trim(),
    embedUrl:isAllowedEmbedUrl(embed)?embed:'',
    directionsUrl:search.startsWith(MAP_SEARCH_PREFIX)?search:'',
  };
}

const pad=n=>String(n).padStart(2,'0');

export default function StoreExplorer({c,stores}){
  const copy=c||{};
  const uid=useId();
  const panelId='store-explorer-panel-'+uid.replace(/[^a-zA-Z0-9_-]/g,'');
  const visible=useMemo(()=>getExplorerStores(stores),[stores]);
  const [selectedId,setSelectedId]=useState(null);
  const active=resolveActiveStore(visible,selectedId);
  const activeIndex=active?visible.indexOf(active):-1;
  const view=getStoreView(active);

  // 선택했던 지점이 삭제/숨김되면 선택 상태를 비워, 나중에 다시 공개돼도 갑자기 되돌아가지 않게 함.
  useEffect(()=>{if(selectedId&&!visible.some(s=>s.id===selectedId))setSelectedId(null)},[visible,selectedId]);

  return <section className="stores-story brand-chapter store-explorer" id="stores" aria-label="금막창 지점과 Google 지도" data-testid="store-explorer" data-store-count={visible.length}>
    <div className="chapter-heading">
      {copy.eyebrow&&<p className="eyebrow" data-reveal>{copy.eyebrow}</p>}
      {copy.title&&<h2 className="brand-heading" data-reveal>{copy.title}</h2>}
      <p className="chapter-intro">가까운 지점을 고르고, 위치와 길찾기를 확인하세요.</p>
    </div>
    {active?<div className="store-explorer-layout">
      <div className="store-explorer-picker" role="group" aria-label="지점 선택">
        <p className="store-explorer-count" aria-hidden="true">{pad(visible.length)} STORES</p>
        <ul className="store-explorer-list" data-testid="store-explorer-list">
          {visible.map((store,i)=>{const on=store.id===active.id;return <li key={store.id}>
            <button type="button" className={'store-explorer-option'+(on?' is-active':'')} data-testid="store-explorer-option" data-store-id={store.id} aria-pressed={on} aria-controls={panelId} onClick={()=>setSelectedId(store.id)}>
              <span className="store-explorer-option-number" aria-hidden="true">{pad(i+1)}</span>
              <span className="store-explorer-option-name">{store.name}</span>
              <span className="store-explorer-option-address">{store.address}</span>
              <small className="store-explorer-option-state">{on?'선택한 지점':'지점 보기'}</small>
            </button>
          </li>})}
        </ul>
      </div>
      <div className="store-explorer-panel" id={panelId} data-testid="store-explorer-panel" data-store-id={active.id}>
        <div className="store-explorer-map" data-testid="store-explorer-map">
          {view.embedUrl&&<iframe title={active.name+' Google 지도'} src={view.embedUrl} loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade"/>}
        </div>
        <div className="store-explorer-details" data-testid="store-explorer-details" aria-live="polite">
          <p className="store-explorer-detail-number" aria-hidden="true">{pad(activeIndex+1)}</p>
          <h3 className="store-explorer-name">{active.name}</h3>
          <dl className="store-explorer-facts">
            <div className="store-explorer-fact" data-testid="store-explorer-address"><dt>주소</dt><dd>{active.address}</dd></div>
            {view.tel&&<div className="store-explorer-fact" data-testid="store-explorer-phone"><dt>전화</dt><dd><a href={view.tel}>{view.phone}</a></dd></div>}
            {view.hours&&<div className="store-explorer-fact" data-testid="store-explorer-hours"><dt>영업시간</dt><dd>{view.hours}</dd></div>}
            {view.note&&<div className="store-explorer-fact store-explorer-note" data-testid="store-explorer-note"><dt>안내</dt><dd>{view.note}</dd></div>}
          </dl>
          {view.directionsUrl&&<a className="store-explorer-directions" data-testid="store-explorer-directions" href={view.directionsUrl} target="_blank" rel="noopener noreferrer">Google 지도에서 길찾기 <span aria-hidden="true">↗</span><span className="store-explorer-sr">(새 창)</span></a>}
        </div>
      </div>
    </div>:<p className="store-explorer-empty store-empty" data-testid="store-explorer-empty" role="status">공개된 지점을 준비하고 있습니다.</p>}
    <p className="chapter-footnote">{copy.note?copy.note+' ':''}지도는 Google에서 제공합니다.</p>
  </section>;
}

export {StoreExplorer};
