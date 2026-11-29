import React from 'react';
import LunchStory from './LunchStory.jsx';

export default function MenuGallery({c,a}){
 const items=[{key:'flat',name:c.flatName,body:c.flatDescription,photo:a.menuFlat},{key:'round',name:c.roundName,body:c.roundDescription,photo:a.menuRound},{key:'pork',name:c.porkName,body:c.porkDescription,photo:a.porkPhoto},{key:'neck',name:c.neckName,body:c.neckDescription,photo:a.neckPhoto},{key:'feet',name:c.feetName,body:c.feetDescription,photo:a.feetPhoto}];
 return <section className="menu-story menu-gallery menu-presentation brand-chapter" id="menu" aria-label="금막창 메인 메뉴와 핵심 사이드">
  <div className="chapter-heading"><p className="eyebrow" data-reveal>{c.eyebrow}</p><h2 className="brand-heading" data-reveal>{c.title}</h2><p className="chapter-intro">동글이와 넙적이, 삼겹살, 닭목살, 닭발까지.<br/>금막창의 한 상을 소개합니다.</p></div>
  <div className="menu-catalog-stage">
   <div className="main-menu-grid">{items.map((item,i)=><article key={item.key} className="catalog-item"><div className="catalog-select"><span className="catalog-number">0{i+1}</span><img src={item.photo} alt={item.name+' 실제 메뉴 사진'} loading="lazy"/><h3>{item.name}</h3><p>{item.body}</p></div></article>)}</div>
  </div>
  <div className="side-menu-story"><figure data-reveal><img src={a.ricePhoto} alt="된장술밥 실제 메뉴 사진" loading="lazy"/></figure><div><p className="eyebrow">ON THE SIDE</p><h3>{c.sideTitle}</h3><dl>{[1,2,3].map(n=><div key={n}><dt>{c['side'+n+'Name']}</dt><dd>{c['side'+n+'Body']}</dd></div>)}</dl></div></div>
  <LunchStory/>
  <p className="chapter-footnote">{c.note}</p>
 </section>;
}
