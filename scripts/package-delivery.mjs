// Dependency-free local ZIP packaging. No network, deployment, or live account data.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {deflateRawSync,inflateRawSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root=process.env.GMHP_ROOT||path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=process.argv[2];
if(!out)throw new Error('Pass the user-visible artifact directory as the first argument.');
await fs.mkdir(out,{recursive:true});
const htmlName='금막창_홈페이지_소스메뉴간소화_v23.html';
const zipName='gmhp_소스메뉴간소화_v23_전체소스.zip';
await fs.copyFile(path.join(root,'미리보기.html'),path.join(out,htmlName));
const crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0});
const crc32=b=>{let c=0xFFFFFFFF;for(const n of b)c=crcTable[(c^n)&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
const files=[];
async function collect(dir){for(const e of await fs.readdir(dir,{withFileTypes:true})){if(['.git','node_modules'].includes(e.name)||(e.name.startsWith('.env')&&e.name!=='.env.example')||e.name.endsWith('.zip'))continue;const p=path.join(dir,e.name);if(e.isDirectory())await collect(p);else if(e.isFile())files.push(p)}}
await collect(root);files.sort();
const locals=[],centrals=[];let offset=0;
const date=new Date(),dosTime=(date.getHours()<<11)|(date.getMinutes()<<5)|(date.getSeconds()>>1),dosDate=((date.getFullYear()-1980)<<9)|((date.getMonth()+1)<<5)|date.getDate();
for(const file of files){const name=Buffer.from(path.relative(root,file).split(path.sep).join('/'),'utf8'),raw=await fs.readFile(file),zipped=deflateRawSync(raw,{level:6}),compressed=zipped.length<raw.length,body=compressed?zipped:raw,method=compressed?8:0,crc=crc32(raw),local=Buffer.alloc(30);local.writeUInt32LE(0x04034B50,0);local.writeUInt16LE(20,4);local.writeUInt16LE(0x800,6);local.writeUInt16LE(method,8);local.writeUInt16LE(dosTime,10);local.writeUInt16LE(dosDate,12);local.writeUInt32LE(crc,14);local.writeUInt32LE(body.length,18);local.writeUInt32LE(raw.length,22);local.writeUInt16LE(name.length,26);locals.push(local,name,body);
 const central=Buffer.alloc(46);central.writeUInt32LE(0x02014B50,0);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);central.writeUInt16LE(0x800,8);central.writeUInt16LE(method,10);central.writeUInt16LE(dosTime,12);central.writeUInt16LE(dosDate,14);central.writeUInt32LE(crc,16);central.writeUInt32LE(body.length,20);central.writeUInt32LE(raw.length,24);central.writeUInt16LE(name.length,28);central.writeUInt32LE(offset,42);centrals.push(central,name);offset+=local.length+name.length+body.length;
}
const centralSize=centrals.reduce((s,b)=>s+b.length,0),end=Buffer.alloc(22);end.writeUInt32LE(0x06054B50,0);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(centralSize,12);end.writeUInt32LE(offset,16);
const archive=Buffer.concat([...locals,...centrals,end]);await fs.writeFile(path.join(out,zipName),archive);
// Read back local records, inflate every entry, and verify size + CRC before handing off.
const zipRead=await fs.readFile(path.join(out,zipName));let pos=0,verifiedEntries=0;
while(pos<offset){if(zipRead.readUInt32LE(pos)!==0x04034B50)throw new Error('ZIP local header mismatch');const method=zipRead.readUInt16LE(pos+8),expectedCrc=zipRead.readUInt32LE(pos+14),size=zipRead.readUInt32LE(pos+18),rawSize=zipRead.readUInt32LE(pos+22),nameLen=zipRead.readUInt16LE(pos+26),extraLen=zipRead.readUInt16LE(pos+28),start=pos+30+nameLen+extraLen;const packed=zipRead.subarray(start,start+size),raw=method===8?inflateRawSync(packed):packed;if(raw.length!==rawSize||crc32(raw)!==expectedCrc)throw new Error('ZIP CRC mismatch');verifiedEntries++;pos=start+size;}
if(verifiedEntries!==files.length||pos!==offset)throw new Error('ZIP entry count mismatch');
const html=await fs.readFile(path.join(out,htmlName));
console.log(JSON.stringify({artifactDirectory:out,html:{name:htmlName,bytes:html.length,sha256:createHash('sha256').update(html).digest('hex')},zip:{name:zipName,files:files.length,verifiedEntries,bytes:archive.length,sha256:createHash('sha256').update(archive).digest('hex')},requiredSourceFiles:['SAUCE-SIMPLIFY-V23-VERIFICATION.json','docs/SAUCE-SIMPLIFY-V23.json','src/components/SauceFan.css','src/lib/sauce-fan.js','docs/SAUCE-FAN-V22.json','SAUCE-FAN-V22-VERIFICATION.json','SAUCE-FAN-LOCAL-TEST-RESULT.json','src/components/BrandWordmark.jsx','src/components/FranchiseDraft.jsx','src/components/NurukJourney.jsx','src/components/StoreExplorer.jsx','src/components/SauceSelector.jsx','src/components/MenuGallery.jsx','docs/EXPERIENCE-V11.md','EXPERIENCE-V11-VERIFICATION.json','SAUCE-PHOTOS-V12-VERIFICATION.json','INTERIOR-PHOTOS-V13-VERIFICATION.json','SAUCE-BACKDROP-V14-VERIFICATION.json','FRANCHISE-INQUIRY-V15-VERIFICATION.json','CONTACT-CHANNELS-V16-VERIFICATION.json','HERO-CAPTION-V17-VERIFICATION.json','NURUK-COPY-V18-VERIFICATION.json','PC-HERO-V19-VERIFICATION.json','NURUK-COPY-V20-VERIFICATION.json','NURUK-COPY-V21-VERIFICATION.json','docs/NURUK-COPY-V21.json','docs/NURUK-COPY-V20.json','NURUK-COPY-LOCAL-TEST-RESULT.json','docs/NURUK-COPY-V18.json','src/lib/franchise-contacts.js','INQUIRY-LOCAL-TEST-RESULT.json','docs/FRANCHISE-INQUIRY-V15.md','src/FranchisePage.jsx','src/components/InquiryForm.jsx','src/admin/Inquiries.jsx','src/lib/inquiries.js','src/lib/routes.js','docs/SAUCE-BACKDROP-SOURCES-V14.json','public/assets/sauce-makjang-backdrop-v14.webp','docs/INTERIOR-PHOTO-SOURCES-V13.json','public/assets/interior-wide-v13.webp','public/assets/interior-portrait-v13.webp','docs/SAUCE-PHOTO-SOURCES-V12.json','public/assets/sauce-nuruk-salt-v12.webp','public/assets/sauce-angelica-chili-v12.webp','public/assets/sauce-makjang-ai-v12.webp'].map(name=>({name,included:files.some(f=>path.relative(root,f).split(path.sep).join('/')===name)}))},null,2));
