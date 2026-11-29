import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=process.env.GMHP_ROOT||path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const d=await import('data:text/javascript;base64,'+Buffer.from(await fs.readFile(path.join(root,'src/lib/defaults.js'),'utf8')).toString('base64'));
let checks=0;const check=(name,f)=>{f();checks++;console.log('ok - '+name)};
const urls=['/assets/sauce-nuruk-salt-v12.webp','/assets/sauce-angelica-chili-v12.webp','/assets/sauce-makjang-backdrop-v14.webp'];
check('소스 이름·사진 순서',()=>{assert.deepEqual([1,2,3].map(n=>d.DEFAULT_CONTENT.assets['sauce'+n]),urls);assert.deepEqual([1,2,3].map(n=>d.DEFAULT_CONTENT.sections.sauces['choice'+n]),['누룩소금 시즈닝','당귀고추장소스','막장'])});
for(const [i,url]of urls.entries()){const b=await fs.readFile(path.join(root,'public',url));check('웹용 사진 '+(i+1),()=>{assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert(b.length<300000)})}
const legacy=structuredClone(d.DEFAULT_CONTENT);legacy.assets={...legacy.assets,sauce1:'/assets/sauce-1.webp',sauce2:'/assets/sauce-2.webp',sauce3:'/assets/sauce-3.webp'};legacy.sections.hero.title='사용자 편집 문구 유지';const before=JSON.stringify(legacy),m=d.migrateStoryContent(legacy);
check('v10 기존 기본 사진만 새 사진으로 이전',()=>assert.deepEqual([1,2,3].map(n=>m.assets['sauce'+n]),urls));
check('사용자 문구·schema 유지 및 원본 불변',()=>{assert.equal(m.sections.hero.title,'사용자 편집 문구 유지');assert.equal(m.schemaVersion,10);assert.equal(JSON.stringify(legacy),before)});
const custom=structuredClone(d.DEFAULT_CONTENT);custom.assets.sauce1='data:image/webp;base64,USERIMAGE';check('사용자 업로드 임의 교체 안 함',()=>assert.equal(d.migrateStoryContent(custom).assets.sauce1,custom.assets.sauce1));
const legacy12=structuredClone(d.DEFAULT_CONTENT);legacy12.assets.sauce3='/assets/sauce-makjang-ai-v12.webp';check('이전 막장 기본 사진을 새 배경으로 이전',()=>assert.equal(d.migrateStoryContent(legacy12).assets.sauce3,urls[2]));
const jsx=await fs.readFile(path.join(root,'src/components/SauceSelector.jsx'),'utf8');check('출처 캡션 제거와 사진·설명 연결',()=>{assert(!jsx.includes('AI 연출 이미지'));assert(!jsx.includes('실제 촬영'));assert(!jsx.includes('nuruk-history-source'));assert(jsx.includes('data-photo-mapping="matched"'));assert(jsx.includes('figcaption className="sauce-fan-name"'));assert(!jsx.includes('aria-controls='));assert(!jsx.includes('sauce-common-photos'))});
console.log(checks+' sauce-photo checks passed');
