// 지점관리 순수 데이터 검증. 네트워크/빌드/실DB 없음. 실행: node scripts/verify-stores.mjs
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const url = (f, q = '') => pathToFileURL(path.join(root, f)).href + q;
delete globalThis.BroadcastChannel; // 프로세스 종료 방해 방지

// 최소 IndexedDB 가짜 (state/app 단일 키)
let idb = null; // null = indexedDB 없음(메모리 fallback), Map = 사용 가능
const installIdb = seed => {
  const data = new Map(seed ? [['app', structuredClone(seed)]] : []);
  idb = data;
  globalThis.indexedDB = {open() {
    const req = {};
    const db = {createObjectStore() {}, transaction() {
      const t = {objectStore: () => ({
        get(k) { const r = {}; setTimeout(() => { r.result = data.has(k) ? structuredClone(data.get(k)) : undefined; r.onsuccess?.(); }); return r; },
        put(v, k) { data.set(k, structuredClone(v)); setTimeout(() => t.oncomplete?.()); },
      })};
      return t;
    }};
    setTimeout(() => { req.result = db; req.onupgradeneeded?.(); req.onsuccess?.(); });
    return req;
  }};
  return data;
};
const noIdb = () => { delete globalThis.indexedDB; idb = null; };

let n = 0; const t = async (name, fn) => { try { await fn(); n++; console.log('ok   - ' + name); } catch (e) { console.error('FAIL - ' + name + '\n' + (e.stack || e)); process.exitCode = 1; } };
let uniq = 0; const freshRepo = () => import(url('src/lib/repository.js', '?t=' + (++uniq)));
const S = await import(url('src/lib/stores.js'));

await t('DEFAULT_STORES 3지점/주소/공란', () => {
  assert.deepEqual(S.DEFAULT_STORES.map(s => s.name), ['종로점', '신월성점', '범어점']);
  assert.equal(S.DEFAULT_STORES[0].address, '대구광역시 중구 중앙대로81길 43 1층');
  assert.equal(S.DEFAULT_STORES[1].address, '대구광역시 달서구 조암로 67');
  assert.equal(S.DEFAULT_STORES[2].address, '대구광역시 수성구 범어천로 47');
  for (const s of S.DEFAULT_STORES) { assert.equal(s.phone, ''); assert.equal(s.hours, ''); assert.equal(s.published, true); }
});
await t('validate: 이름/주소 필수, 주소 누락 거부', () => {
  assert.equal(S.validateStore({name: '가', address: ''}).ok, false);
  assert.ok(S.validateStore({name: '가', address: ''}).errors.address);
  assert.ok(S.validateStore({name: ' ', address: '대구'}).errors.name);
  assert.equal(S.validateStore({name: '가', address: '대구 어딘가 1'}).ok, true);
});
await t('validate: 전화 안전, 악성 값 불허', () => {
  assert.equal(S.validateStore({name: 'a', address: 'b', phone: '053-123-4567'}).ok, true);
  assert.equal(S.validateStore({name: 'a', address: 'b', phone: 'javascript:alert(1)'}).ok, false);
  assert.equal(S.validateStore({name: 'a', address: 'b', phone: '053<script>'}).ok, false);
  assert.equal(S.toTelHref('053-123-4567'), 'tel:0531234567');
  assert.equal(S.toTelHref('javascript:1'), '');
  assert.equal(S.validateStore({name: '<img onerror=x>', address: 'b'}).ok, false);
  assert.equal(S.validateStore({name: 'a', address: 'https://evil.example/x'}).ok, false);
  assert.equal(S.validateStore({name: 'a', address: 'b', note: '<script>x</script>'}).ok, false);
});
await t('validate: 임의 url/iframe/embed 필드 폐기', () => {
  const r = S.validateStore({name: 'a', address: 'b', mapUrl: 'https://evil', embedUrl: 'javascript:1', iframe: '<iframe>', url: 'http://x'});
  assert.ok(r.ok);
  for (const k of ['mapUrl', 'embedUrl', 'iframe', 'url']) assert.ok(!(k in r.value));
});
await t('지도 URL helper', () => {
  const st = {name: '종로점', address: '대구광역시 중구 중앙대로81길 43 1층'};
  const e = S.buildMapEmbedUrl(st);
  assert.ok(e.startsWith('https://maps.google.com/maps?q=') && e.endsWith('&output=embed&z=16'));
  assert.ok(!/[ 가-힣]/.test(e));
  assert.equal(decodeURIComponent(e.split('q=')[1].split('&')[0]), '금막창 종로점 대구광역시 중구 중앙대로81길 43 1층');
  assert.ok(S.isAllowedEmbedUrl(e));
  assert.ok(!S.isAllowedEmbedUrl('https://evil.example/maps?q=a&output=embed&z=16'));
  assert.ok(!S.isAllowedEmbedUrl('https://maps.google.com/maps?q=a&output=embed&z=16&x=" onload='));
  assert.ok(S.buildMapSearchUrl(st).startsWith('https://www.google.com/maps/search/?api=1&query='));
  assert.equal(S.buildMapEmbedUrl({name: 'x', address: ''}), '');
  const evil = S.buildMapEmbedUrl({name: 'a"><script>', address: '&q=evil#'});
  assert.ok(S.isAllowedEmbedUrl(evil));
});
await t('sort/published filter', () => {
  const l = [{id: 'a', name: 'a', address: 'x', published: true, sortOrder: 3}, {id: 'b', name: 'b', address: 'x', published: false, sortOrder: 1}, {id: 'c', name: 'c', address: 'x', published: true, sortOrder: 2}];
  assert.deepEqual(S.getPublishedStores(l).map(s => s.id), ['c', 'a']);
  assert.deepEqual(S.sortStores(l).map(s => s.id), ['b', 'c', 'a']);
  assert.deepEqual(S.getPublishedStores(undefined), []);
});
await t('migrateStoresState: 없을 때만 / 빈 배열 유지', () => {
  assert.equal(S.migrateStoresState({a: 1}).state.stores.length, 3);
  assert.equal(S.migrateStoresState({stores: []}).state.stores.length, 0);
  assert.equal(S.migrateStoresState({stores: []}).migrated, false);
});

// ---- repository (메모리 fallback) ----
await t('메모리 fallback 신규 상태에 3지점', async () => {
  noIdb();
  const r = await freshRepo();
  const s = await r.loadState();
  assert.equal(s.stores.length, 3);
  assert.ok(s.customers && s.contentPublished);
});
await t('추가/수정/숨김/공개/정렬/삭제', async () => {
  noIdb();
  const r = await freshRepo();
  let seen = 0; r.subscribe(() => seen++);
  const added = await r.commit('store.save', {name: '동성로점', address: '대구광역시 중구 동성로 1', phone: '053-111-2222', published: true});
  assert.ok(added.id && added.id.startsWith('store-'));
  let s = await r.loadState();
  assert.equal(s.stores.length, 4);
  assert.equal(s.stores[3].id, added.id); assert.equal(s.stores[3].sortOrder, 4);
  assert.ok(seen >= 1);
  await r.commit('store.save', {id: added.id, name: '동성로본점', address: '대구광역시 중구 동성로 2'});
  s = await r.loadState();
  const e = s.stores.find(x => x.id === added.id);
  assert.equal(e.name, '동성로본점'); assert.equal(e.phone, '053-111-2222'); assert.equal(e.published, true); // 미지정 필드 유지
  await r.commit('store.setPublished', {id: added.id, published: false});
  s = await r.loadState();
  assert.equal(S.getPublishedStores(s.stores).length, 3);
  await r.commit('store.setPublished', {id: added.id, published: true});
  s = await r.loadState(); assert.equal(S.getPublishedStores(s.stores).length, 4);
  await r.commit('store.move', {id: added.id, direction: 'up'});
  s = await r.loadState(); assert.deepEqual(S.sortStores(s.stores).map(x => x.name).slice(2), ['동성로본점', '범어점']);
  await r.commit('store.move', {id: s.stores[0].id, direction: 'up'}); // 경계: 변화 없음
  const ids = S.sortStores((await r.loadState()).stores).map(x => x.id).reverse();
  await r.commit('store.reorder', {ids});
  s = await r.loadState(); assert.deepEqual(S.sortStores(s.stores).map(x => x.id), ids);
  await assert.rejects(() => r.commit('store.reorder', {ids: ids.slice(1)}));
  await r.commit('store.delete', {id: added.id});
  s = await r.loadState(); assert.equal(s.stores.length, 3);
  assert.deepEqual(s.stores.map(x => x.sortOrder), [1, 2, 3]);
  await assert.rejects(() => r.commit('store.delete', {id: 'nope'}));
});
await t('주소 누락/악성 입력 저장 거부', async () => {
  noIdb();
  const r = await freshRepo();
  await assert.rejects(() => r.commit('store.save', {name: '가', address: ''}), /주소/);
  await assert.rejects(() => r.commit('store.save', {name: '', address: '대구'}), /지점명/);
  await assert.rejects(() => r.commit('store.save', {name: '가', address: '대구', phone: 'javascript:alert(1)'}));
  const ok = await r.commit('store.save', {name: '가', address: '대구 1', mapUrl: 'https://evil', embedUrl: 'javascript:1'});
  assert.ok(!('mapUrl' in ok) && !('embedUrl' in ok));
  assert.equal((await r.loadState()).stores.length, 4);
});
await t('id 없는 신규는 매번 서로 다른 id', async () => {
  noIdb();
  const r = await freshRepo();
  const a = await r.commit('store.save', {name: 'a', address: 'x1'});
  const b = await r.commit('store.save', {name: 'b', address: 'x2'});
  assert.notEqual(a.id, b.id);
});
await t('기존 CRM 로직 유지(고객/포인트)', async () => {
  noIdb();
  const r = await freshRepo();
  const c = await r.commit('customer.create', {name: '테스트'});
  await r.commit('points.add', {customerId: c.id, amount: 100, reason: 'x'});
  await assert.rejects(() => r.commit('points.add', {customerId: c.id, amount: -500, reason: 'x'}));
});

// ---- repository (IndexedDB 가짜): 상태 이전 ----
await t('저장 상태에 stores 없으면 기본 3개 채움 + 저장', async () => {
  noIdb();
  const base = (await (await freshRepo()).loadState());
  const old = {...base}; delete old.stores;
  const data = installIdb(old);
  const r = await freshRepo();
  const s = await r.loadState();
  assert.equal(s.stores.length, 3);
  assert.equal(data.get('app').stores.length, 3);
  assert.equal(r.getStorageStatus().mode, 'indexeddb');
});
await t('저장된 빈 배열은 빈 배열 유지', async () => {
  noIdb();
  const base = (await (await freshRepo()).loadState());
  const data = installIdb({...base, stores: []});
  const r = await freshRepo();
  assert.equal((await r.loadState()).stores.length, 0);
  assert.equal(data.get('app').stores.length, 0);
  await r.commit('store.save', {name: '새', address: '대구 1'});
  assert.equal((await r.loadState()).stores.length, 1);
  assert.equal(data.get('app').stores.length, 1);
});
await t('IndexedDB 신규 설치도 3지점', async () => {
  installIdb(null);
  const r = await freshRepo();
  assert.equal((await r.loadState()).stores.length, 3);
});

console.log(`\n${n} checks done` + (process.exitCode ? ' WITH FAILURES' : ' - all passed'));
process.exit(process.exitCode || 0);
