// 지점(stores) 순수 데이터 helper. React/브라우저 API/네트워크 의존 없음 (node에서 그대로 테스트 가능).
// 주소 출처는 웹조사로 확인. 전화/영업시간은 출처가 충돌해 초기값을 비워 둠(관리자가 확인 후 입력).
export const BRAND_NAME = '금막창';
export const STORE_LIMITS = Object.freeze({name: 40, address: 200, phone: 30, hours: 200, note: 500, max: 100});
const SEED_AT = '2026-11-28T00:00:00.000Z';
const mk = (id, name, address, sortOrder) => ({id, name, address, phone: '', hours: '', note: '', published: true, sortOrder, createdAt: SEED_AT, updatedAt: SEED_AT});
export const DEFAULT_STORES = Object.freeze([
  Object.freeze(mk('store-jongno', '종로점', '대구광역시 중구 중앙대로81길 43 1층', 1)),
  Object.freeze(mk('store-sinwolseong', '신월성점', '대구광역시 달서구 조암로 67', 2)),
  Object.freeze(mk('store-beomeo', '범어점', '대구광역시 수성구 범어천로 47', 3)),
]);
export const createDefaultStores = () => DEFAULT_STORES.map(s => ({...s}));

let seq = 0;
export function createStoreId() {
  seq += 1;
  const rnd = (globalThis.crypto && globalThis.crypto.randomUUID) ? globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 12) : Math.random().toString(36).slice(2, 14);
  return 'store-' + Date.now().toString(36) + seq.toString(36) + rnd;
}

const CTRL = /[\u0000-\u001f\u007f]/g;
const clean = (v, max) => String(v ?? '').replace(CTRL, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const cleanMulti = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\r\n?/g, '\n').trim().slice(0, max);
// 마크업/스크립트/URL 성격의 입력 차단 (name, address, phone, hours, note 공통)
const BAD_MARKUP = /[<>]|javascript:|data:|vbscript:|on\w+\s*=/i;
const HAS_URL = /(https?:)?\/\/|www\./i;

// 전화번호: 숫자, 공백, +, -, (, ) 만. 숫자 7~15개.
export function isSafePhone(v) {
  const s = String(v ?? '').trim();
  if (!s) return true; // 공란 허용 (미확정)
  if (s.length > STORE_LIMITS.phone || !/^[0-9+\-()\s]+$/.test(s)) return false;
  const digits = s.replace(/\D/g, '').length;
  return digits >= 7 && digits <= 15 && (s.indexOf('+') <= 0) && (s.match(/\+/g) || []).length <= 1;
}
export function toTelHref(phone) {
  const s = String(phone ?? '').trim();
  if (!s || !isSafePhone(s)) return '';
  return 'tel:' + s.replace(/[^\d+]/g, '');
}

const toIso = v => { if (!v) return ''; const d = new Date(v); return Number.isNaN(d.getTime()) ? '' : d.toISOString(); };
const toOrder = (v, fb) => { const n = Number(v); return Number.isFinite(n) && Math.abs(n) < 1e9 ? Math.round(n) : fb; };

// 검증: 허용 필드만 남김(임의 url/iframe/mapUrl 등 모든 미지정 필드 폐기). 에러는 필드별 메시지.
export function validateStore(input, opts = {}) {
  const p = input && typeof input === 'object' ? input : {};
  const errors = {};
  const name = clean(p.name, STORE_LIMITS.name + 1);
  const address = clean(p.address, STORE_LIMITS.address + 1);
  const phone = String(p.phone ?? '').trim();
  const hours = clean(p.hours, STORE_LIMITS.hours + 1);
  const note = cleanMulti(p.note, STORE_LIMITS.note + 1);
  if (!name) errors.name = '지점명을 입력해 주세요.';
  else if (name.length > STORE_LIMITS.name) errors.name = `지점명은 ${STORE_LIMITS.name}자 이내로 입력해 주세요.`;
  else if (BAD_MARKUP.test(name) || HAS_URL.test(name)) errors.name = '지점명에 사용할 수 없는 문자(태그·링크)가 있습니다.';
  if (!address) errors.address = '주소를 입력해 주세요.';
  else if (address.length > STORE_LIMITS.address) errors.address = `주소는 ${STORE_LIMITS.address}자 이내로 입력해 주세요.`;
  else if (BAD_MARKUP.test(address) || HAS_URL.test(address)) errors.address = '주소에 사용할 수 없는 문자(태그·링크)가 있습니다.';
  if (!isSafePhone(phone)) errors.phone = '전화번호는 숫자, +, -, 괄호, 공백만 사용할 수 있습니다(예: 053-000-0000).';
  if (hours.length > STORE_LIMITS.hours) errors.hours = `영업시간은 ${STORE_LIMITS.hours}자 이내로 입력해 주세요.`;
  else if (BAD_MARKUP.test(hours)) errors.hours = '영업시간에 사용할 수 없는 문자가 있습니다.';
  if (note.length > STORE_LIMITS.note) errors.note = `안내는 ${STORE_LIMITS.note}자 이내로 입력해 주세요.`;
  else if (BAD_MARKUP.test(note)) errors.note = '안내에 사용할 수 없는 문자(태그)가 있습니다.';
  const now = opts.now || new Date().toISOString();
  const value = {
    id: clean(p.id, 80) || '',
    name, address,
    phone: errors.phone ? '' : phone,
    hours, note,
    published: p.published === true,
    sortOrder: toOrder(p.sortOrder, opts.fallbackSortOrder ?? 0),
    createdAt: toIso(p.createdAt) || now,
    updatedAt: now,
  };
  return {ok: Object.keys(errors).length === 0, errors, value};
}

// 저장 데이터 정규화(관대): 검증 실패 필드는 비우고, name/address가 없는 항목만 버림. 던지지 않음.
export function normalizeStore(input, fallbackSortOrder = 0) {
  const p = input && typeof input === 'object' ? input : {};
  const name = clean(p.name, STORE_LIMITS.name);
  const address = clean(p.address, STORE_LIMITS.address);
  if (!name || !address || BAD_MARKUP.test(name + address)) return null;
  const phone = String(p.phone ?? '').trim();
  const hours = clean(p.hours, STORE_LIMITS.hours);
  const note = cleanMulti(p.note, STORE_LIMITS.note);
  return {
    id: clean(p.id, 80) || createStoreId(),
    name, address,
    phone: isSafePhone(phone) ? phone : '',
    hours: BAD_MARKUP.test(hours) ? '' : hours,
    note: BAD_MARKUP.test(note) ? '' : note,
    published: p.published === true,
    sortOrder: toOrder(p.sortOrder, fallbackSortOrder),
    createdAt: toIso(p.createdAt) || SEED_AT,
    updatedAt: toIso(p.updatedAt) || toIso(p.createdAt) || SEED_AT,
  };
}
export function normalizeStores(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  list.forEach((s, i) => { const n = normalizeStore(s, i + 1); if (n && !seen.has(n.id)) { seen.add(n.id); out.push(n); } });
  return out;
}

// sortOrder 오름차순, 동률은 기존 배열 순서. 새 배열 반환.
export function sortStores(list) {
  return (Array.isArray(list) ? list : []).map((s, i) => [s, i]).sort((a, b) => (Number(a[0].sortOrder) || 0) - (Number(b[0].sortOrder) || 0) || a[1] - b[1]).map(x => x[0]);
}
// 정렬 후 sortOrder를 1..n 으로 재부여
export function resequenceStores(list) {
  return sortStores(list).map((s, i) => ({...s, sortOrder: i + 1}));
}
// 공개 홈페이지용: published === true, name/address 유효, 정렬됨.
export function getPublishedStores(list) {
  return sortStores(Array.isArray(list) ? list : []).filter(s => s && s.published === true && clean(s.name, 99) && clean(s.address, 999));
}
// 저장 상태에 stores 배열이 없을 때만 기본 3개. 빈 배열은 유지. state를 변경하지 않고 {state, migrated} 반환.
export function migrateStoresState(state) {
  if (!state || typeof state !== 'object') return {state, migrated: false};
  if (Array.isArray(state.stores)) return {state, migrated: false};
  return {state: {...state, stores: createDefaultStores()}, migrated: true};
}

const queryText = s => {
  const name = clean(s?.name, STORE_LIMITS.name), address = clean(s?.address, STORE_LIMITS.address);
  return [name.includes(BRAND_NAME) ? name : (name ? BRAND_NAME + ' ' + name : BRAND_NAME), address].filter(Boolean).join(' ');
};
// 지도 열기 링크 (새 탭 이동용, 키 불필요). 주소가 없으면 ''.
export function buildMapSearchUrl(store) {
  if (!clean(store?.address, 999)) return '';
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(queryText(store));
}
// 키 없이 query 기반 embed URL. 고정 형식: https://maps.google.com/maps?q=...&output=embed&z=16
export function buildMapEmbedUrl(store) {
  if (!clean(store?.address, 999)) return '';
  return 'https://maps.google.com/maps?q=' + encodeURIComponent(queryText(store)) + '&output=embed&z=16';
}
// 임의 iframe URL 방어: 우리가 만드는 형식만 true
export function isAllowedEmbedUrl(url) {
  return typeof url === 'string' && /^https:\/\/maps\.google\.com\/maps\?q=[^&\s"'<>]+&output=embed&z=16$/.test(url);
}
