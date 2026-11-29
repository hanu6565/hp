import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { ASSET_POLICIES } from '../lib/contentPolicy.js';
import Stores from './Stores.jsx';
import Inquiries from './Inquiries.jsx';
import './admin.css';

/* =========================================================================
   상수
   ========================================================================= */
const TZ = 'Asia/Seoul';
const DAY_MS = 86400000;
const GRADES = ['일반', '실버', '골드', 'VIP'];
const GENDER_LABELS = { female: '여성', male: '남성', unspecified: '미입력' };
const CHANNEL_LABELS = { direct: '직접 방문', search: '검색', social: '소셜', referral: '외부 링크' };
const FREQ_LABELS = { session: '방문(세션)마다 1번', day: '하루에 1번', always: '페이지를 열 때마다' };
const PERIOD_LABELS = { '30': '최근 30일', '90': '최근 90일', all: '전체 기간' };
const SERIES_COLORS = ['#b3261e', '#2f5d8a', '#5f6f1f'];

const ROUTES = [
  { path: '/admin', label: '대시보드', icon: 'dashboard', desc: '고객·매출·포인트 현황을 한눈에 확인합니다.' },
  { path: '/admin/customers', label: '고객관리', icon: 'customers', desc: '고객을 찾고 추가·편집·보관하며, 거래와 포인트를 기록합니다.' },
  { path: '/admin/reports', label: '통계·리포트', icon: 'reports', desc: '홈페이지 방문 기록과 고객 매출을 기간별로 확인합니다.' },
  { path: '/admin/content', label: '콘텐츠관리', icon: 'content', desc: '홈페이지 문구와 사진 초안을 고치고 로컬 게시합니다.' },
  { path: '/admin/popups', label: '팝업관리', icon: 'popups', desc: '홈페이지에 띄울 안내 팝업의 내용·기간·빈도를 정합니다.' },
  { path: '/admin/stores', label: '지점관리', icon: 'home', desc: '지점 정보를 추가·수정하고 공개 여부와 노출 순서를 정합니다.' },
  { path: '/admin/inquiries', label: '가맹문의', icon: 'customers', desc: '등록된 이름·연락처와 상담 진행 상태를 관리합니다.' },
];

const SECTION_ORDER = ['hero', 'nuruk', 'sauces', 'fire', 'menu', 'franchise', 'stores'];
const SECTION_LABELS = {
  hero: '메인 상단',
  nuruk: '누룩 소개',
  sauces: '소스 소개',
  fire: '불맛 소개',
  menu: '메뉴',
  franchise: '가맹 안내',
  stores: '매장 안내',
};
const FIELD_LABELS = {
  scrollHint:'첫 화면 스크롤 안내',nextHint:'동글이 이후 스크롤 안내',displayName:'영문 브랜드 표시',sideRight:'첫 화면 오른쪽 문구',displayTitle:'영문 장면 제목',invitationTitle:'초대 장면 문구',detailsLabel:'상세 보기 버튼 문구',title: '제목', subtitle: '부제목', heading: '제목', headline: '헤드라인', eyebrow: '머리 문구', kicker: '머리 문구',
  body: '본문', description: '설명', desc: '설명', text: '문구', lead: '도입 문구', intro: '도입 문구', summary: '요약',
  cta: '버튼 문구', ctaLabel: '버튼 문구', ctaText: '버튼 문구', ctaUrl: '버튼 링크', ctaHref: '버튼 링크', ctaLink: '버튼 링크',
  primaryCta: '주 버튼 문구', secondaryCta: '보조 버튼 문구', note: '안내 문구', caption: '사진 설명', badge: '배지 문구',
  phone: '전화번호 표기', address: '주소 표기', hours: '영업시간 표기', label: '표시 문구', name: '이름',
  footnote:'하단 한 줄', detail:'추가 설명', timeLabel:'시간 설명',timeValue:'누룩 제조 시간 (확정 자료 기준)',timeUnit:'시간 단위',timeTitle:'누룩 제조 시간 문단 제목',timeBody:'누룩 제조 시간 설명',historySourceLabel:'누룩 역사 출처 표기',photoCaption:'누룩 사진 설명',watermark:'메뉴 배경 문구',backlinkLabel:'소스 이동 문구',
  step1Title:'1단계 제목', step1Body:'1단계 설명', step2Title:'2단계 제목', step2Body:'2단계 설명', step3Title:'3단계 제목', step3Body:'3단계 설명', step3Bridge:'소스 섹션 연결 문구',
  choice1:'첫 번째 소스 이름',choice2:'두 번째 소스 이름',choice3:'세 번째 소스 이름',choice1Body:'첫 번째 소스 설명',choice2Body:'두 번째 소스 설명',choice3Body:'세 번째 소스 설명',
  flatName:'넙적 메뉴명',flatDescription:'넙적 메뉴 설명',roundName:'동글 메뉴명',roundDescription:'동글 메뉴 설명',pairingLabel:'조합 제목',guideTitle:'즐기는 방법 제목',
  guide1Title:'즐기는 방법 1 제목',guide1Body:'즐기는 방법 1 설명',guide2Title:'즐기는 방법 2 제목',guide2Body:'즐기는 방법 2 설명',guide3Title:'즐기는 방법 3 제목',guide3Body:'즐기는 방법 3 설명',
  porkName:'돼지 막창 메뉴명',porkDescription:'돼지 막창 메뉴 설명',neckName:'목살 메뉴명',neckDescription:'목살 메뉴 설명',feetName:'족발 메뉴명',feetDescription:'족발 메뉴 설명',side1Name:'사이드 1 이름',side2Name:'사이드 2 이름',side3Name:'사이드 3 이름',side1Body:'사이드 1 설명',side2Body:'사이드 2 설명',side3Body:'사이드 3 설명',fact1:'운영 기준 1',fact2:'운영 기준 2',modalTitle:'상세창 제목',modalIntro:'상세창 소개',detail1Title:'상세 항목 1 제목',detail1Body:'상세 항목 1 내용',detail2Title:'상세 항목 2 제목',detail2Body:'상세 항목 2 내용',detail3Title:'상세 항목 3 제목',detail3Body:'상세 항목 3 내용',url:'연결 주소',
};

const ASSET_KEYS = ['heroFood', 'menuFlat', 'menuRound', 'sauce1', 'sauce2', 'sauce3', 'nurukPhoto', 'firePhoto', 'interiorPhoto', 'tablePhoto'];
const POLICIES = (ASSET_POLICIES && typeof ASSET_POLICIES === 'object') ? ASSET_POLICIES : {};
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_UPLOAD = 8 * 1024 * 1024;
const MAX_EDGE = 1600;

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/* =========================================================================
   날짜·숫자 helper (모두 Asia/Seoul 기준)
   ========================================================================= */
const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const partsFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});
const dateTimeFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: TZ, year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const dateFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: TZ, year: 'numeric', month: 'long', day: 'numeric' });
const numFmt = new Intl.NumberFormat('ko-KR');

function toDate(v) {
  if (v == null || v === '') return null;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}
function timeOf(v) {
  const d = toDate(v);
  return d ? d.getTime() : 0;
}
function dayKey(v) {
  const d = toDate(v);
  return d ? dayFmt.format(d) : '';
}
function seoulParts(v) {
  const d = toDate(v);
  if (!d) return null;
  const o = {};
  for (const p of partsFmt.formatToParts(d)) o[p.type] = p.value;
  if (o.hour === '24') o.hour = '00';
  return o;
}
function seoulYear(v) {
  const p = seoulParts(v);
  return p ? Number(p.year) : new Date().getFullYear();
}
function shiftKey(key, n) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
function keysBetween(from, to, cap = 366) {
  const out = [];
  let k = from;
  while (k <= to && out.length < cap) {
    out.push(k);
    k = shiftKey(k, 1);
  }
  return out;
}
function isDayKey(v) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
}
function fmtDateTime(v) {
  const d = toDate(v);
  return d ? dateTimeFmt.format(d) : '-';
}
function fmtDate(v) {
  const d = toDate(v);
  return d ? dateFmt.format(d) : '-';
}
function fmtShortKey(key) {
  const [, m, d] = String(key).split('-');
  return `${Number(m)}/${Number(d)}`;
}
function fmtNum(n) {
  return numFmt.format(Math.round(Number(n) || 0));
}
function fmtWon(n) {
  return `${fmtNum(n)}원`;
}
function fmtPct(a, b) {
  return b ? `${Math.round((a / b) * 1000) / 10}%` : '-';
}
function fmtDuration(ms) {
  const s = Math.round((Number(ms) || 0) / 1000);
  if (s < 60) return `${s}초`;
  return `${Math.floor(s / 60)}분 ${s % 60}초`;
}
function relTime(v, now) {
  const diff = now - timeOf(v);
  if (diff < 60000) return '방금 전';
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${m}분 전`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 전`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}일 전`;
  return fmtDate(v);
}
function ageOf(birthYear, now) {
  if (birthYear == null || birthYear === '') return null;
  const y = Number(birthYear);
  if (!Number.isInteger(y)) return null;
  return seoulYear(now) - y;
}
function parseIntOrNull(s) {
  if (s == null || String(s).trim() === '') return null;
  const t = String(s).replace(/,/g, '').trim();
  if (!/^-?\d+$/.test(t)) return NaN;
  return Number(t);
}
/** ISO → datetime-local 값(서울 시각) */
function isoToInput(iso) {
  const p = seoulParts(iso);
  return p ? `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}` : '';
}
/** datetime-local 값(서울 시각) → ISO */
function inputToIso(v) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(v || ''))) return null;
  const d = new Date(`${v}:00+09:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
function nowInput(offsetMs = 0) {
  return isoToInput(new Date(Date.now() + offsetMs).toISOString());
}
function errMsg(e) {
  return (e && e.message) || '처리 중 문제가 생겼습니다. 다시 시도해 주세요.';
}
function clone(o) {
  return JSON.parse(JSON.stringify(o == null ? {} : o));
}
function isPlainObject(v) {
  return v != null && typeof v === 'object' && !Array.isArray(v);
}

/* =========================================================================
   링크·이미지 안전성 / CSV / 이미지 변환
   ========================================================================= */
function isSafeLink(u) {
  const s = String(u || '').trim();
  if (!s || /[\s\u0000-\u001f\u007f]/.test(s)) return false;
  if (s.startsWith('#')) return true;
  if (s.startsWith('/')) return !s.startsWith('//') && !s.startsWith('/\\');
  if (!/^https?:\/\//i.test(s)) return false;
  try {
    const url = new URL(s);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (e) {
    return false;
  }
}
function isSafeImage(u) {
  const s = String(u || '').trim();
  if (!s) return false;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(s)) return true;
  if (s.startsWith('#')) return false;
  return isSafeLink(s);
}
function csvCell(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n']/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function downloadCsv(filename, rows) {
  const text = '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
async function processImage(file) {
  if (!file) throw new Error('파일을 선택해 주세요.');
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('JPEG, PNG, WebP 형식의 사진만 올릴 수 있습니다.');
  if (file.size > MAX_UPLOAD) throw new Error('8MB 이하의 사진만 올릴 수 있습니다.');
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('사진을 읽을 수 없습니다. 다른 파일을 선택해 주세요.'));
      i.src = objectUrl;
    });
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) throw new Error('사진 크기를 확인할 수 없습니다.');
    const scale = Math.min(1, MAX_EDGE / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('이 브라우저에서 사진을 변환할 수 없습니다.');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL('image/webp', 0.84);
    if (!data || !data.startsWith('data:image/')) throw new Error('사진 변환에 실패했습니다.');
    return data;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function normalizeData(s) {
  const arr = (v) => (Array.isArray(v) ? v : []);
  const content = (c) => (isPlainObject(c) ? c : { sections: {}, assets: {} });
  return {
    customers: arr(s && s.customers),
    transactions: arr(s && s.transactions),
    pointLedger: arr(s && s.pointLedger),
    events: arr(s && s.events),
    popups: arr(s && s.popups),
    stores: arr(s && s.stores),
    franchiseInquiries: arr(s && s.franchiseInquiries),
    contentDraft: content(s && s.contentDraft),
    contentPublished: content(s && s.contentPublished),
  };
}
function normalizeContent(src) {
  const c = clone(src);
  if (!isPlainObject(c.sections)) c.sections = {};
  if (!isPlainObject(c.assets)) c.assets = {};
  return c;
}
function normalizeRoute(route) {
  let r = String(route || '/admin').split('?')[0].split('#')[0];
  if (r.length > 1 && r.endsWith('/')) r = r.slice(0, -1);
  return ROUTES.some((x) => x.path === r) ? r : '/admin';
}

/* =========================================================================
   hooks
   ========================================================================= */
function useNow(ms = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}
let uidSeq = 0;
function useUid(prefix = 'admin') {
  const r = useRef(null);
  if (r.current === null) {
    uidSeq += 1;
    r.current = `${prefix}-${uidSeq}`;
  }
  return r.current;
}
function focusFirstInvalid(root) {
  setTimeout(() => {
    const el = root && root.querySelector('[aria-invalid="true"]');
    if (el && typeof el.focus === 'function') el.focus();
  }, 0);
}
function describedBy(id, error, hint) {
  const ids = [];
  if (hint) ids.push(`${id}-hint`);
  if (error) ids.push(`${id}-err`);
  return ids.length ? ids.join(' ') : undefined;
}

/* =========================================================================
   공통 UI
   ========================================================================= */
function Icon({ name }) {
  const paths = {
    dashboard: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
    customers: 'M16 11a3.5 3.5 0 1 0-3.5-3.5A3.5 3.5 0 0 0 16 11zM8 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm8 2c-2.7 0-7 1.3-7 4v3h14v-3c0-2.7-4.3-4-7-4zM8 13c-.4 0-.8 0-1.3.1C4.3 13.4 1 14.5 1 17v3h6v-3c0-1.5.8-2.8 2.2-3.7-.4-.2-.8-.3-1.2-.3z',
    reports: 'M4 20h16v-2H4v2zm2-4h3V9H6v7zm5 0h3V4h-3v12zm5 0h3v-6h-3v6z',
    content: 'M4 4h16v2H4V4zm0 4h10v2H4V8zm0 4h16v2H4v-2zm0 4h10v2H4v-2z',
    popups: 'M4 4h16v13H8l-4 4V4zm3 4v2h10V8H7zm0 4h7v-2H7v2z',
    home: 'M12 3 2 12h3v8h6v-6h2v6h6v-8h3L12 3z',
  };
  return (
    <svg className="admin-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
      <path d={paths[name] || paths.dashboard} fill="currentColor" />
    </svg>
  );
}

function Modal({ title, onClose, children, footer, wide = false, busy = false }) {
  const ref = useRef(null);
  const titleId = useUid('admin-modal-title');
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const busyRef = useRef(busy);
  busyRef.current = busy;

  useEffect(() => {
    const prev = document.activeElement;
    const el = ref.current;
    const first = el && (el.querySelector('[data-autofocus]') || el.querySelector(FOCUSABLE));
    if (first) first.focus();
    else if (el) el.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      if (prev && typeof prev.focus === 'function' && document.contains(prev)) prev.focus();
    };
  }, []);

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (!busyRef.current) closeRef.current();
      return;
    }
    if (e.key === 'Tab' && ref.current) {
      const items = Array.from(ref.current.querySelectorAll(FOCUSABLE)).filter((x) => x.getClientRects().length > 0);
      if (!items.length) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      className="admin-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busyRef.current) closeRef.current();
      }}
    >
      <div
        ref={ref}
        className={`admin-modal${wide ? ' admin-modal--wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <div className="admin-modal-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="admin-btn admin-btn--ghost admin-icon-btn" onClick={onClose} disabled={busy} aria-label="닫기">
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className="admin-modal-body">{children}</div>
        {footer ? <div className="admin-modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

function ConfirmModal({ title, message, confirmLabel = '확인', danger = false, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(errMsg(e));
      setBusy(false);
    }
  };
  return (
    <Modal
      title={title}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" className="admin-btn admin-btn--secondary" onClick={onClose} disabled={busy}>
            취소
          </button>
          <button
            type="button"
            className={`admin-btn ${danger ? 'admin-btn--danger' : 'admin-btn--primary'}`}
            onClick={run}
            disabled={busy}
            data-autofocus
          >
            {busy ? '처리 중…' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="admin-confirm-text">{message}</p>
      {error ? (
        <p className="admin-form-error" role="alert">
          {error}
        </p>
      ) : null}
    </Modal>
  );
}

function EmptyState({ title, text, action }) {
  return (
    <div className="admin-empty">
      {title ? <p className="admin-empty-title">{title}</p> : null}
      {text ? <p>{text}</p> : null}
      {action || null}
    </div>
  );
}

function StatCard({ label, value, sub }) {
  return (
    <div className="admin-stat">
      <p className="admin-stat-label">{label}</p>
      <p className="admin-stat-value">{value}</p>
      {sub ? <p className="admin-stat-sub">{sub}</p> : null}
    </div>
  );
}

function FieldError({ id, error }) {
  if (!error) return null;
  return (
    <p id={`${id}-err`} className="admin-field-error">
      {error}
    </p>
  );
}

function niceScale(maxV, ticks = 4) {
  if (!(maxV > 0)) return { top: ticks, step: 1 };
  const raw = maxV / ticks;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const n = raw / p;
  const s = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  const step = Math.max(1, s);
  return { top: step * ticks, step };
}

function BarChart({ data, title, unit = '' }) {
  const W = 640;
  const H = 260;
  const L = 52;
  const R = 12;
  const T = 28;
  const B = 44;
  const iw = W - L - R;
  const ih = H - T - B;
  const { top, step } = niceScale(Math.max(0, ...data.map((d) => d.value)));
  const ticks = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);
  const slot = iw / Math.max(1, data.length);
  const bw = Math.min(56, slot * 0.62);
  const summary = data.map((d) => `${d.label} ${fmtNum(d.value)}${unit}`).join(', ');
  return (
    <div className="admin-chart-wrap">
      <svg className="admin-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: ${summary}`}>
        {ticks.map((t) => {
          const y = T + ih - (t / top) * ih;
          return (
            <g key={`t${t}`}>
              <line x1={L} x2={W - R} y1={y} y2={y} className="admin-chart-grid" />
              <text x={L - 8} y={y + 5} textAnchor="end" className="admin-chart-axis">
                {fmtNum(t)}
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = (d.value / top) * ih;
          const x = L + slot * i + (slot - bw) / 2;
          const y = T + ih - h;
          return (
            <g key={d.key || d.label}>
              <rect x={x} y={y} width={bw} height={Math.max(h, d.value ? 2 : 0)} rx="4" className="admin-chart-bar" />
              <text x={x + bw / 2} y={y - 8} textAnchor="middle" className="admin-chart-value">
                {fmtNum(d.value)}
              </text>
              <text x={x + bw / 2} y={H - B + 26} textAnchor="middle" className="admin-chart-axis">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function LineChart({ labels, series, title }) {
  const W = 720;
  const H = 300;
  const L = 56;
  const R = 20;
  const T = 20;
  const B = 48;
  const iw = W - L - R;
  const ih = H - T - B;
  const n = labels.length;
  const { top, step } = niceScale(Math.max(0, ...series.flatMap((s) => s.values)));
  const ticks = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);
  const x = (i) => (n <= 1 ? L + iw / 2 : L + (iw * i) / (n - 1));
  const y = (v) => T + ih - (v / top) * ih;
  const every = Math.max(1, Math.ceil(n / 8));
  const totals = series.map((s) => `${s.name} 합계 ${fmtNum(s.values.reduce((a, b) => a + b, 0))}`).join(', ');
  return (
    <div>
      <ul className="admin-legend" aria-hidden="true">
        {series.map((s, i) => (
          <li key={s.name}>
            <span className="admin-legend-swatch" style={{ background: SERIES_COLORS[i % SERIES_COLORS.length] }} />
            {s.name}
          </li>
        ))}
      </ul>
      <div className="admin-chart-wrap">
        <svg className="admin-chart admin-chart--line" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: ${labels.length}일, ${totals}`}>
          {ticks.map((t) => (
            <g key={`t${t}`}>
              <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="admin-chart-grid" />
              <text x={L - 8} y={y(t) + 5} textAnchor="end" className="admin-chart-axis">
                {fmtNum(t)}
              </text>
            </g>
          ))}
          {labels.map((lb, i) =>
            i % every === 0 || i === n - 1 ? (
              <text key={lb} x={x(i)} y={H - B + 28} textAnchor="middle" className="admin-chart-axis">
                {fmtShortKey(lb)}
              </text>
            ) : null
          )}
          {series.map((s, si) => {
            const color = SERIES_COLORS[si % SERIES_COLORS.length];
            const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
            return (
              <g key={s.name}>
                <path d={d} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
                {n <= 31 ? s.values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="4" fill={color} />) : null}
              </g>
            );
          })}
        </svg>
      </div>
      <details className="admin-details">
        <summary>표로 보기</summary>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">날짜</th>
                {series.map((s) => (
                  <th key={s.name} scope="col">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {labels.map((lb, i) => (
                <tr key={lb}>
                  <th scope="row">{lb}</th>
                  {series.map((s) => (
                    <td key={s.name} className="admin-num">
                      {fmtNum(s.values[i])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function HBarList({ items, unit = '', emptyText = '표시할 데이터가 없습니다.', formatter }) {
  if (!items.length) return <EmptyState text={emptyText} />;
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="admin-hbars">
      {items.map((it) => (
        <li key={it.key}>
          <div className="admin-hbar-row">
            <span className="admin-hbar-label">{it.label}</span>
            <span className="admin-hbar-value">
              {formatter ? formatter(it.value) : `${fmtNum(it.value)}${unit}`}
              {it.extra ? <span className="admin-hbar-extra"> · {it.extra}</span> : null}
            </span>
          </div>
          <div className="admin-hbar-track" aria-hidden="true">
            <div className="admin-hbar-fill" style={{ width: `${(it.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* =========================================================================
   AdminApp
   ========================================================================= */
export default function AdminApp({ state, onAction, route, navigate, notify }) {
  const current = normalizeRoute(route);
  const meta = ROUTES.find((r) => r.path === current) || ROUTES[0];
  const data = useMemo(() => normalizeData(state), [state]);
  const now = useNow(30000);

  const say = useCallback(
    (message, type = 'info') => {
      if (typeof notify === 'function') notify(message, type);
    },
    [notify]
  );
  const act = useCallback(
    async (type, payload, okMessage) => {
      try {
        const res = await onAction(type, payload);
        if (okMessage) say(okMessage, 'success');
        return res;
      } catch (e) {
        say(errMsg(e), 'error');
        throw e instanceof Error ? e : new Error(errMsg(e));
      }
    },
    [onAction, say]
  );

  const dirtyRef = useRef(false);
  const setDirty = useCallback((v) => {
    dirtyRef.current = !!v;
  }, []);
  const [pendingPath, setPendingPath] = useState(null);
  const go = useCallback(
    (path) => {
      if (path === current) return;
      if (dirtyRef.current) {
        setPendingPath(path);
        return;
      }
      navigate(path);
    },
    [current, navigate]
  );

  const headingRef = useRef(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (headingRef.current) headingRef.current.focus();
  }, [current]);

  const mainRef = useRef(null);
  const skipToMain = () => {
    if (mainRef.current) mainRef.current.focus();
  };

  let page = null;
  if (current === '/admin') page = <Dashboard data={data} now={now} go={go} />;
  else if (current === '/admin/customers') page = <Customers data={data} now={now} act={act} say={say} />;
  else if (current === '/admin/reports') page = <Reports data={data} now={now} />;
  else if (current === '/admin/content') page = <ContentManager data={data} act={act} say={say} setDirty={setDirty} />;
  else if (current === '/admin/popups') page = <Popups data={data} now={now} act={act} />;
  else if (current === '/admin/stores') page = <Stores data={data} act={act} />;
  else if (current === '/admin/inquiries') page = <Inquiries data={data} act={act} />;
  const newInquiryCount = data.franchiseInquiries.filter((x) => x && x.status === 'new').length;

  return (
    <div className="admin-shell">
      <button type="button" className="admin-skip" onClick={skipToMain}>
        본문으로 건너뛰기
      </button>
      <div className="admin-demo-banner" role="note">
        <strong>개발용 로컬 데모 · 실제 고객정보 입력 금지 · 인증 연결 전</strong>
      </div>
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <p className="admin-brand">홈페이지 관리자</p>
          <nav aria-label="관리자 메뉴">
            <ul className="admin-nav">
              {ROUTES.map((r) => (
                <li key={r.path}>
                  <button
                    type="button"
                    className={`admin-nav-item${r.path === current ? ' is-active' : ''}`}
                    aria-current={r.path === current ? 'page' : undefined}
                    onClick={() => go(r.path)}
                  >
                    <Icon name={r.icon} />
                    <span>{r.label}</span>
                    {r.path === '/admin/inquiries' && newInquiryCount > 0 ? (
                      <span className="inq-nav-badge" aria-label={`신규 ${newInquiryCount}건`}>
                        {newInquiryCount > 99 ? '99+' : newInquiryCount}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <button type="button" className="admin-nav-item admin-nav-home" onClick={() => go('/')}>
            <Icon name="home" />
            <span>홈페이지 돌아가기</span>
          </button>
        </aside>
        <main className="admin-main" ref={mainRef} tabIndex={-1}>
          <header className="admin-page-head">
            <h1 ref={headingRef} tabIndex={-1}>
              {meta.label}
            </h1>
            <p>{meta.desc}</p>
          </header>
          {page}
        </main>
      </div>
      {pendingPath ? (
        <ConfirmModal
          title="저장하지 않은 변경이 있습니다"
          message="콘텐츠관리에서 저장하지 않은 수정 내용은 이 화면을 떠나면 사라집니다. 저장하지 않고 이동할까요?"
          confirmLabel="저장하지 않고 이동"
          danger
          onConfirm={() => {
            dirtyRef.current = false;
            navigate(pendingPath);
          }}
          onClose={() => setPendingPath(null)}
        />
      ) : null}
    </div>
  );
}

/* =========================================================================
   대시보드
   ========================================================================= */
function Dashboard({ data, now, go }) {
  const { customers, transactions, pointLedger } = data;
  const todayKey = dayKey(now);
  const m = useMemo(() => {
    const active = customers.filter((c) => !c.archived);
    const revenue = transactions.reduce((a, t) => a + (Number(t.amount) || 0), 0);
    const points = pointLedger.reduce((a, p) => a + (Number(p.amount) || 0), 0);
    const recent = [...active].sort((a, b) => timeOf(b.joinedAt) - timeOf(a.joinedAt)).slice(0, 8);
    const days = Array.from({ length: 7 }, (_, i) => shiftKey(todayKey, i - 6));
    const byDay = new Map(days.map((k) => [k, 0]));
    for (const c of customers) {
      const k = dayKey(c.joinedAt);
      if (byDay.has(k)) byDay.set(k, byDay.get(k) + 1);
    }
    const trend = days.map((k) => ({ key: k, label: fmtShortKey(k), value: byDay.get(k) }));
    const grades = GRADES.map((g) => {
      const n = active.filter((c) => c.grade === g).length;
      return { key: g, label: g, value: n, extra: fmtPct(n, active.length) };
    });
    return { active, archived: customers.length - active.length, revenue, points, recent, trend, grades };
  }, [customers, transactions, pointLedger, todayKey]);

  const weekTotal = m.trend.reduce((a, d) => a + d.value, 0);

  return (
    <div className="admin-stack">
      <p className="admin-callout">
        아래 수치는 이 브라우저에 저장된 <strong>가상(데모) 데이터</strong>로 계산한 값이며, 실제 매장 실적이 아닙니다.
      </p>
      <div className="admin-stats">
        <StatCard label="고객 수" value={`${fmtNum(m.active.length)}명`} sub={`보관 고객 ${fmtNum(m.archived)}명 제외`} />
        <StatCard label="누적 매출" value={fmtWon(m.revenue)} sub="등록된 전체 거래 합계" />
        <StatCard label="거래 수" value={`${fmtNum(transactions.length)}건`} sub="등록된 전체 거래" />
        <StatCard label="현재 포인트 합계" value={`${fmtNum(m.points)}P`} sub="지급·차감 내역 합계" />
      </div>
      <div className="admin-grid-2">
        <section className="admin-card" aria-labelledby="admin-dash-trend">
          <h2 id="admin-dash-trend">최근 7일 고객 등록 추이</h2>
          <p>7일 동안 {fmtNum(weekTotal)}명이 등록되었습니다(보관 고객 포함).</p>
          <BarChart data={m.trend} title="최근 7일 고객 등록 수" unit="명" />
        </section>
        <section className="admin-card" aria-labelledby="admin-dash-grade">
          <h2 id="admin-dash-grade">등급 분포</h2>
          <p>보관하지 않은 고객 {fmtNum(m.active.length)}명 기준입니다.</p>
          <HBarList items={m.grades} unit="명" emptyText="아직 등록된 고객이 없습니다." />
        </section>
      </div>
      <section className="admin-card" aria-labelledby="admin-dash-recent">
        <div className="admin-card-head">
          <h2 id="admin-dash-recent">신규 고객</h2>
          <span className="admin-badge admin-badge--live">자동 갱신</span>
        </div>
        <p>고객이 추가되면 이 목록이 바로 바뀝니다. 가입일이 최근인 순서로 최대 8명을 보여 줍니다.</p>
        <div aria-live="polite">
          {m.recent.length ? (
            <ul className="admin-recent">
              {m.recent.map((c) => (
                <li key={c.id}>
                  <span className="admin-recent-name">{c.name || '(이름 없음)'}</span>
                  <span className={`admin-badge admin-grade admin-grade--${GRADES.indexOf(c.grade)}`}>{c.grade || '일반'}</span>
                  <span className="admin-recent-time">{relTime(c.joinedAt, now)} 등록</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="아직 고객이 없습니다" text="고객관리에서 가상 고객을 추가해 보세요." />
          )}
        </div>
        <div className="admin-actions">
          <button type="button" className="admin-btn admin-btn--secondary" onClick={() => go('/admin/customers')}>
            고객관리로 이동
          </button>
        </div>
      </section>
    </div>
  );
}

/* =========================================================================
   고객관리
   ========================================================================= */
const EMPTY_FILTERS = {
  q: '',
  gender: 'all',
  ageMin: '',
  ageMax: '',
  grade: 'all',
  period: 'all',
  countMin: '',
  countMax: '',
  amountMin: '',
  amountMax: '',
  includeArchived: false,
};

function RangeField({ idBase, legend, unit, minVal, maxVal, onMin, onMax, error }) {
  return (
    <fieldset className="admin-range">
      <legend>{legend}</legend>
      <div className="admin-range-row">
        <label htmlFor={`${idBase}-min`} className="admin-sr-only">
          {legend} 최소
        </label>
        <input
          id={`${idBase}-min`}
          className="admin-input"
          inputMode="numeric"
          placeholder="최소"
          value={minVal}
          onChange={(e) => onMin(e.target.value)}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${idBase}-err` : undefined}
        />
        <span aria-hidden="true">~</span>
        <label htmlFor={`${idBase}-max`} className="admin-sr-only">
          {legend} 최대
        </label>
        <input
          id={`${idBase}-max`}
          className="admin-input"
          inputMode="numeric"
          placeholder="최대"
          value={maxVal}
          onChange={(e) => onMax(e.target.value)}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${idBase}-err` : undefined}
        />
        {unit ? <span className="admin-range-unit">{unit}</span> : null}
      </div>
      <FieldError id={idBase} error={error} />
    </fieldset>
  );
}

function Customers({ data, now, act, say }) {
  const { customers, transactions, pointLedger } = data;
  const [f, setF] = useState(EMPTY_FILTERS);
  const [sort, setSort] = useState('joined');
  const [detailId, setDetailId] = useState(null);
  const [editing, setEditing] = useState(null); // { customer: null | object }
  const [archiving, setArchiving] = useState(null);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const uid = useUid('admin-cf');

  const pointsById = useMemo(() => {
    const m = new Map();
    for (const p of pointLedger) m.set(p.customerId, (m.get(p.customerId) || 0) + (Number(p.amount) || 0));
    return m;
  }, [pointLedger]);

  const since = f.period === 'all' ? -Infinity : timeOf(`${shiftKey(dayKey(now), -(Number(f.period) - 1))}T00:00:00+09:00`);
  const statsById = useMemo(() => {
    const m = new Map();
    for (const t of transactions) {
      if (timeOf(t.occurredAt) < since) continue;
      const s = m.get(t.customerId) || { count: 0, amount: 0 };
      s.count += 1;
      s.amount += Number(t.amount) || 0;
      m.set(t.customerId, s);
    }
    return m;
  }, [transactions, since]);

  const parsed = useMemo(() => {
    const errs = {};
    const out = {};
    const pairs = [
      ['age', 'ageMin', 'ageMax', '연나이'],
      ['count', 'countMin', 'countMax', '구매 횟수'],
      ['amount', 'amountMin', 'amountMax', '구매 금액'],
    ];
    for (const [k, a, b, label] of pairs) {
      const lo = parseIntOrNull(f[a]);
      const hi = parseIntOrNull(f[b]);
      if (Number.isNaN(lo) || Number.isNaN(hi) || (lo != null && lo < 0) || (hi != null && hi < 0)) {
        errs[k] = `${label}: 0 이상의 정수로 입력해 주세요. 이 조건은 지금 적용되지 않습니다.`;
        continue;
      }
      if (lo != null && hi != null && lo > hi) {
        errs[k] = `${label}: 최솟값이 최댓값보다 큽니다. 이 조건은 지금 적용되지 않습니다.`;
        continue;
      }
      if (lo != null || hi != null) out[k] = [lo, hi];
    }
    return { errs, out };
  }, [f]);

  const rows = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    const inRange = (v, r) => !r || ((r[0] == null || v >= r[0]) && (r[1] == null || v <= r[1]));
    const list = customers.filter((c) => {
      if (!f.includeArchived && c.archived) return false;
      if (q && !`${c.name || ''} ${c.note || ''} ${c.id || ''}`.toLowerCase().includes(q)) return false;
      if (f.gender !== 'all' && c.gender !== f.gender) return false;
      if (f.grade !== 'all' && c.grade !== f.grade) return false;
      if (parsed.out.age) {
        const age = ageOf(c.birthYear, now);
        if (age == null || !inRange(age, parsed.out.age)) return false;
      }
      const st = statsById.get(c.id) || { count: 0, amount: 0 };
      if (!inRange(st.count, parsed.out.count)) return false;
      if (!inRange(st.amount, parsed.out.amount)) return false;
      return true;
    });
    const stat = (c) => statsById.get(c.id) || { count: 0, amount: 0 };
    list.sort((a, b) => {
      if (sort === 'name') return String(a.name || '').localeCompare(String(b.name || ''), 'ko');
      if (sort === 'amount') return stat(b).amount - stat(a).amount;
      if (sort === 'count') return stat(b).count - stat(a).count;
      return timeOf(b.joinedAt) - timeOf(a.joinedAt);
    });
    return list;
  }, [customers, f, parsed, statsById, sort, now]);

  const periodLabel = PERIOD_LABELS[f.period];
  const activeFilterCount =
    (f.q.trim() ? 1 : 0) +
    (f.gender !== 'all' ? 1 : 0) +
    (f.grade !== 'all' ? 1 : 0) +
    Object.keys(parsed.out).length +
    (f.includeArchived ? 1 : 0);

  const exportCsv = () => {
    if (!rows.length) {
      say('내보낼 고객이 없습니다. 필터를 확인해 주세요.', 'info');
      return;
    }
    const header = ['고객ID', '이름', '성별', '출생연도', '연나이', '등급', '가입일', '마케팅 수신 동의', '집계 기간', '구매 횟수', '구매 금액', '포인트 잔액', '메모', '상태'];
    const body = rows.map((c) => {
      const st = statsById.get(c.id) || { count: 0, amount: 0 };
      const age = ageOf(c.birthYear, now);
      return [
        String(c.id || ''),
        c.name || '',
        GENDER_LABELS[c.gender] || '미입력',
        c.birthYear == null ? '' : Number(c.birthYear),
        age == null ? '' : age,
        c.grade || '',
        dayKey(c.joinedAt),
        c.marketingConsent ? '동의' : '미동의',
        periodLabel,
        st.count,
        st.amount,
        pointsById.get(c.id) || 0,
        c.note || '',
        c.archived ? '보관' : '사용 중',
      ];
    });
    downloadCsv(`customers-${dayKey(now)}.csv`, [header, ...body]);
    say(`${fmtNum(rows.length)}명 명단을 CSV 파일로 내보냈습니다.`, 'success');
  };

  const detail = detailId ? customers.find((c) => c.id === detailId) : null;

  return (
    <div className="admin-stack">
      <section className="admin-card" aria-labelledby={`${uid}-filters`}>
        <div className="admin-card-head">
          <h2 id={`${uid}-filters`}>고객 찾기</h2>
          <div className="admin-actions">
            <button type="button" className="admin-btn admin-btn--primary" onClick={() => setEditing({ customer: null })}>
              + 고객 추가
            </button>
          </div>
        </div>
        <p>모든 조건은 함께(그리고) 적용됩니다. 입력하는 즉시 아래 명단이 바뀝니다.</p>
        <form className="admin-filter-grid" onSubmit={(e) => e.preventDefault()} role="search" aria-label="고객 필터">
          <div className="admin-field admin-field--wide">
            <label htmlFor={`${uid}-q`}>검색어</label>
            <input
              id={`${uid}-q`}
              className="admin-input"
              type="search"
              value={f.q}
              placeholder="이름, 메모, 고객ID"
              onChange={(e) => set('q', e.target.value)}
            />
          </div>
          <div className="admin-field">
            <label htmlFor={`${uid}-gender`}>성별</label>
            <select id={`${uid}-gender`} className="admin-input" value={f.gender} onChange={(e) => set('gender', e.target.value)}>
              <option value="all">전체</option>
              <option value="female">여성</option>
              <option value="male">남성</option>
              <option value="unspecified">미입력</option>
            </select>
          </div>
          <div className="admin-field">
            <label htmlFor={`${uid}-grade`}>등급</label>
            <select id={`${uid}-grade`} className="admin-input" value={f.grade} onChange={(e) => set('grade', e.target.value)}>
              <option value="all">전체</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <RangeField
            idBase={`${uid}-age`}
            legend="연나이 (올해 − 출생연도)"
            unit="세"
            minVal={f.ageMin}
            maxVal={f.ageMax}
            onMin={(v) => set('ageMin', v)}
            onMax={(v) => set('ageMax', v)}
            error={parsed.errs.age}
          />
          <div className="admin-field">
            <label htmlFor={`${uid}-period`}>구매 집계 기간</label>
            <select id={`${uid}-period`} className="admin-input" value={f.period} onChange={(e) => set('period', e.target.value)}>
              <option value="30">최근 30일</option>
              <option value="90">최근 90일</option>
              <option value="all">전체 기간</option>
            </select>
          </div>
          <RangeField
            idBase={`${uid}-count`}
            legend={`구매 횟수 (${periodLabel})`}
            unit="회"
            minVal={f.countMin}
            maxVal={f.countMax}
            onMin={(v) => set('countMin', v)}
            onMax={(v) => set('countMax', v)}
            error={parsed.errs.count}
          />
          <RangeField
            idBase={`${uid}-amount`}
            legend={`구매 금액 (${periodLabel})`}
            unit="원"
            minVal={f.amountMin}
            maxVal={f.amountMax}
            onMin={(v) => set('amountMin', v)}
            onMax={(v) => set('amountMax', v)}
            error={parsed.errs.amount}
          />
          <div className="admin-field admin-field--check">
            <input
              id={`${uid}-arch`}
              type="checkbox"
              className="admin-check"
              checked={f.includeArchived}
              onChange={(e) => set('includeArchived', e.target.checked)}
            />
            <label htmlFor={`${uid}-arch`}>보관한 고객도 보기</label>
          </div>
        </form>
        <div className="admin-actions">
          <button type="button" className="admin-btn admin-btn--secondary" onClick={() => setF(EMPTY_FILTERS)} disabled={!activeFilterCount && f.period === 'all'}>
            필터 초기화
          </button>
        </div>
      </section>

      <section className="admin-card" aria-labelledby={`${uid}-list`}>
        <div className="admin-card-head">
          <h2 id={`${uid}-list`}>
            고객 명단 <span className="admin-count">{fmtNum(rows.length)}명</span>
          </h2>
          <div className="admin-actions">
            <label htmlFor={`${uid}-sort`} className="admin-inline-label">
              정렬
            </label>
            <select id={`${uid}-sort`} className="admin-input admin-input--auto" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="joined">최근 가입순</option>
              <option value="name">이름순</option>
              <option value="amount">구매 금액 많은순</option>
              <option value="count">구매 횟수 많은순</option>
            </select>
            <button type="button" className="admin-btn admin-btn--secondary" onClick={exportCsv}>
              CSV 내보내기
            </button>
          </div>
        </div>
        <p aria-live="polite">
          조건에 맞는 고객 {fmtNum(rows.length)}명 / 전체 {fmtNum(customers.length)}명. CSV에는 지금 보이는 명단만 담깁니다.
        </p>
        {rows.length ? (
          <div className="admin-table-wrap" role="region" aria-label="고객 명단 표" tabIndex={0}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">이름</th>
                  <th scope="col">성별</th>
                  <th scope="col">연나이</th>
                  <th scope="col">등급</th>
                  <th scope="col">구매 횟수</th>
                  <th scope="col">구매 금액</th>
                  <th scope="col">포인트</th>
                  <th scope="col">가입일</th>
                  <th scope="col">수신 동의</th>
                  <th scope="col">관리</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const st = statsById.get(c.id) || { count: 0, amount: 0 };
                  const age = ageOf(c.birthYear, now);
                  return (
                    <tr key={c.id} className={c.archived ? 'is-archived' : undefined}>
                      <th scope="row">
                        <button type="button" className="admin-link-btn" onClick={() => setDetailId(c.id)} aria-label={`${c.name || '이름 없음'} 상세 보기`}>
                          {c.name || '(이름 없음)'}
                        </button>
                        {c.archived ? <span className="admin-badge admin-badge--muted">보관</span> : null}
                      </th>
                      <td>{GENDER_LABELS[c.gender] || '미입력'}</td>
                      <td className="admin-num">{age == null ? '-' : `${age}세`}</td>
                      <td>
                        <span className={`admin-badge admin-grade admin-grade--${GRADES.indexOf(c.grade)}`}>{c.grade || '일반'}</span>
                      </td>
                      <td className="admin-num">{fmtNum(st.count)}회</td>
                      <td className="admin-num">{fmtWon(st.amount)}</td>
                      <td className="admin-num">{fmtNum(pointsById.get(c.id) || 0)}P</td>
                      <td>{dayKey(c.joinedAt) || '-'}</td>
                      <td>{c.marketingConsent ? '동의' : '미동의'}</td>
                      <td>
                        <div className="admin-row-actions">
                          <button type="button" className="admin-btn admin-btn--small" onClick={() => setDetailId(c.id)}>
                            상세
                          </button>
                          {!c.archived ? (
                            <>
                              <button type="button" className="admin-btn admin-btn--small" onClick={() => setEditing({ customer: c })}>
                                편집
                              </button>
                              <button type="button" className="admin-btn admin-btn--small admin-btn--danger-ghost" onClick={() => setArchiving(c)}>
                                보관
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={customers.length ? '조건에 맞는 고객이 없습니다' : '아직 등록된 고객이 없습니다'}
            text={customers.length ? '필터 조건을 줄이거나 초기화해 보세요.' : '“고객 추가” 버튼으로 가상 고객을 등록해 보세요.'}
            action={
              customers.length ? (
                <button type="button" className="admin-btn admin-btn--secondary" onClick={() => setF(EMPTY_FILTERS)}>
                  필터 초기화
                </button>
              ) : (
                <button type="button" className="admin-btn admin-btn--primary" onClick={() => setEditing({ customer: null })}>
                  + 고객 추가
                </button>
              )
            }
          />
        )}
      </section>

      {detail ? (
        <CustomerDetail
          customer={detail}
          data={data}
          now={now}
          act={act}
          onClose={() => setDetailId(null)}
          onEdit={() => setEditing({ customer: detail })}
          onArchive={() => setArchiving(detail)}
        />
      ) : null}
      {editing ? (
        <CustomerFormModal
          customer={editing.customer}
          now={now}
          onClose={() => setEditing(null)}
          onSubmit={(values) =>
            editing.customer
              ? act('customer.update', { id: editing.customer.id, ...values }, '고객 정보를 저장했습니다.')
              : act('customer.create', values, '고객을 추가했습니다.')
          }
        />
      ) : null}
      {archiving ? (
        <ConfirmModal
          title="고객 보관"
          message={`‘${archiving.name || '이름 없음'}’ 고객을 보관할까요? 보관한 고객은 기본 명단에서 숨겨지고 거래 등록·포인트 지급을 할 수 없습니다. 기록은 이 브라우저에 그대로 남습니다.`}
          confirmLabel="보관하기"
          danger
          onConfirm={() => act('customer.archive', { id: archiving.id }, '고객을 보관했습니다.')}
          onClose={() => setArchiving(null)}
        />
      ) : null}
    </div>
  );
}

function CustomerFormModal({ customer, now, onSubmit, onClose }) {
  const isEdit = !!customer;
  const uid = useUid('admin-cust');
  const formId = `${uid}-form`;
  const thisYear = seoulYear(now);
  const todayKey = dayKey(now);
  const [v, setV] = useState(() =>
    customer
      ? {
          name: customer.name || '',
          gender: GENDER_LABELS[customer.gender] ? customer.gender : 'unspecified',
          birthYear: customer.birthYear == null ? '' : String(customer.birthYear),
          grade: GRADES.includes(customer.grade) ? customer.grade : '일반',
          joinedDate: dayKey(customer.joinedAt) || todayKey,
          note: customer.note || '',
          marketingConsent: !!customer.marketingConsent,
        }
      : { name: '', gender: 'unspecified', birthYear: '', grade: '일반', joinedDate: todayKey, note: '', marketingConsent: false }
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const formRef = useRef(null);
  const set = (k, val) => {
    setV((p) => ({ ...p, [k]: val }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: '' }));
  };

  const validate = () => {
    const e = {};
    const name = v.name.trim();
    if (!name) e.name = '이름을 입력해 주세요.';
    else if (name.length > 40) e.name = '이름은 40자 이내로 입력해 주세요.';
    if (v.birthYear.trim() !== '') {
      const y = parseIntOrNull(v.birthYear);
      if (Number.isNaN(y) || y < 1900 || y > thisYear) e.birthYear = `출생연도는 1900~${thisYear} 사이의 네 자리 숫자로 입력해 주세요.`;
    }
    if (!isDayKey(v.joinedDate)) e.joinedDate = '가입일을 선택해 주세요.';
    else if (v.joinedDate > todayKey) e.joinedDate = '가입일은 오늘 이후로 정할 수 없습니다.';
    if (v.note.length > 300) e.note = '메모는 300자 이내로 입력해 주세요.';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    setFormError('');
    if (Object.values(e).some(Boolean)) {
      focusFirstInvalid(formRef.current);
      return;
    }
    let joinedAt;
    if (isEdit && v.joinedDate === dayKey(customer.joinedAt)) joinedAt = customer.joinedAt;
    else if (v.joinedDate === dayKey(Date.now())) joinedAt = new Date().toISOString();
    else joinedAt = new Date(`${v.joinedDate}T12:00:00+09:00`).toISOString();
    const values = {
      name: v.name.trim(),
      gender: v.gender,
      birthYear: v.birthYear.trim() === '' ? null : Number(v.birthYear),
      grade: v.grade,
      joinedAt,
      note: v.note.trim(),
      marketingConsent: v.marketingConsent,
    };
    setBusy(true);
    try {
      await onSubmit(values);
      onClose();
    } catch (err) {
      setFormError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={isEdit ? '고객 정보 편집' : '고객 추가'}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" className="admin-btn admin-btn--secondary" onClick={onClose} disabled={busy}>
            취소
          </button>
          <button type="submit" form={formId} className="admin-btn admin-btn--primary" disabled={busy}>
            {busy ? '저장 중…' : isEdit ? '저장' : '추가'}
          </button>
        </>
      }
    >
      <form id={formId} ref={formRef} className="admin-form" onSubmit={submit} noValidate>
        {formError ? (
          <p className="admin-form-error" role="alert">
            {formError}
          </p>
        ) : null}
        <div className="admin-field">
          <label htmlFor={`${uid}-name`}>
            이름 <span className="admin-req">(필수)</span>
          </label>
          <input
            id={`${uid}-name`}
            className="admin-input"
            value={v.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="예: 가상 고객 A"
            aria-invalid={errors.name ? 'true' : undefined}
            aria-describedby={describedBy(`${uid}-name`, errors.name)}
            data-autofocus
          />
          <FieldError id={`${uid}-name`} error={errors.name} />
        </div>
        <div className="admin-form-row">
          <div className="admin-field">
            <label htmlFor={`${uid}-gender`}>성별</label>
            <select id={`${uid}-gender`} className="admin-input" value={v.gender} onChange={(e) => set('gender', e.target.value)}>
              <option value="unspecified">미입력</option>
              <option value="female">여성</option>
              <option value="male">남성</option>
            </select>
          </div>
          <div className="admin-field">
            <label htmlFor={`${uid}-by`}>출생연도</label>
            <input
              id={`${uid}-by`}
              className="admin-input"
              inputMode="numeric"
              value={v.birthYear}
              onChange={(e) => set('birthYear', e.target.value)}
              placeholder="예: 1975"
              aria-invalid={errors.birthYear ? 'true' : undefined}
              aria-describedby={describedBy(`${uid}-by`, errors.birthYear, true)}
            />
            <p id={`${uid}-by-hint`} className="admin-hint">
              비워 두면 연나이 필터에서 제외됩니다.
            </p>
            <FieldError id={`${uid}-by`} error={errors.birthYear} />
          </div>
        </div>
        <div className="admin-form-row">
          <div className="admin-field">
            <label htmlFor={`${uid}-grade`}>등급</label>
            <select id={`${uid}-grade`} className="admin-input" value={v.grade} onChange={(e) => set('grade', e.target.value)}>
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div className="admin-field">
            <label htmlFor={`${uid}-joined`}>가입일</label>
            <input
              id={`${uid}-joined`}
              className="admin-input"
              type="date"
              max={todayKey}
              value={v.joinedDate}
              onChange={(e) => set('joinedDate', e.target.value)}
              aria-invalid={errors.joinedDate ? 'true' : undefined}
              aria-describedby={describedBy(`${uid}-joined`, errors.joinedDate)}
            />
            <FieldError id={`${uid}-joined`} error={errors.joinedDate} />
          </div>
        </div>
        <div className="admin-field">
          <label htmlFor={`${uid}-note`}>메모</label>
          <textarea
            id={`${uid}-note`}
            className="admin-input admin-textarea"
            rows={3}
            value={v.note}
            onChange={(e) => set('note', e.target.value)}
            aria-invalid={errors.note ? 'true' : undefined}
            aria-describedby={describedBy(`${uid}-note`, errors.note, true)}
          />
          <p id={`${uid}-note-hint`} className="admin-hint">
            {v.note.length} / 300자
          </p>
          <FieldError id={`${uid}-note`} error={errors.note} />
        </div>
        <div className="admin-field admin-field--check">
          <input
            id={`${uid}-consent`}
            type="checkbox"
            className="admin-check"
            checked={v.marketingConsent}
            onChange={(e) => set('marketingConsent', e.target.checked)}
          />
          <label htmlFor={`${uid}-consent`}>마케팅 수신 동의</label>
        </div>
      </form>
    </Modal>
  );
}

function CustomerDetail({ customer, data, now, act, onClose, onEdit, onArchive }) {
  const txs = useMemo(
    () => data.transactions.filter((t) => t.customerId === customer.id).sort((a, b) => timeOf(b.occurredAt) - timeOf(a.occurredAt)),
    [data.transactions, customer.id]
  );
  const pts = useMemo(
    () => data.pointLedger.filter((p) => p.customerId === customer.id).sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt)),
    [data.pointLedger, customer.id]
  );
  const total = txs.reduce((a, t) => a + (Number(t.amount) || 0), 0);
  const balance = pts.reduce((a, p) => a + (Number(p.amount) || 0), 0);
  const age = ageOf(customer.birthYear, now);
  const locked = !!customer.archived;

  return (
    <Modal
      title={`고객 상세 · ${customer.name || '이름 없음'}`}
      onClose={onClose}
      wide
      footer={
        <button type="button" className="admin-btn admin-btn--secondary" onClick={onClose}>
          닫기
        </button>
      }
    >
      <div className="admin-stack">
        {locked ? <p className="admin-callout admin-callout--warn">보관한 고객입니다. 거래 등록과 포인트 지급을 할 수 없습니다.</p> : null}
        <dl className="admin-dl">
          <div>
            <dt>성별</dt>
            <dd>{GENDER_LABELS[customer.gender] || '미입력'}</dd>
          </div>
          <div>
            <dt>출생연도 · 연나이</dt>
            <dd>{customer.birthYear == null ? '미입력' : `${customer.birthYear}년 · ${age}세`}</dd>
          </div>
          <div>
            <dt>등급</dt>
            <dd>{customer.grade || '일반'}</dd>
          </div>
          <div>
            <dt>가입일</dt>
            <dd>{fmtDate(customer.joinedAt)}</dd>
          </div>
          <div>
            <dt>마케팅 수신 동의</dt>
            <dd>
              <span className={`admin-badge ${customer.marketingConsent ? 'admin-badge--ok' : 'admin-badge--muted'}`}>
                {customer.marketingConsent ? '동의' : '미동의'}
              </span>
            </dd>
          </div>
          <div>
            <dt>누적 구매</dt>
            <dd>
              {fmtNum(txs.length)}회 · {fmtWon(total)}
            </dd>
          </div>
          <div>
            <dt>포인트 잔액</dt>
            <dd>{fmtNum(balance)}P</dd>
          </div>
          <div className="admin-dl-wide">
            <dt>메모</dt>
            <dd className="admin-prewrap">{customer.note || '없음'}</dd>
          </div>
        </dl>
        {!locked ? (
          <div className="admin-actions">
            <button type="button" className="admin-btn admin-btn--secondary" onClick={onEdit}>
              정보 편집
            </button>
            <button type="button" className="admin-btn admin-btn--danger-ghost" onClick={onArchive}>
              고객 보관
            </button>
          </div>
        ) : null}
        <div className="admin-grid-2">
          <section className="admin-subcard">
            <h3>거래 등록</h3>
            <TransactionForm customerId={customer.id} disabled={locked} act={act} />
          </section>
          <section className="admin-subcard">
            <h3>포인트 지급·차감</h3>
            <PointsForm customerId={customer.id} balance={balance} disabled={locked} act={act} />
          </section>
        </div>
        <section>
          <h3>거래 내역 ({fmtNum(txs.length)}건)</h3>
          {txs.length ? (
            <div className="admin-table-wrap admin-table-wrap--short" role="region" aria-label="거래 내역" tabIndex={0}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">일시</th>
                    <th scope="col">금액</th>
                    <th scope="col">메모</th>
                  </tr>
                </thead>
                <tbody>
                  {txs.map((t) => (
                    <tr key={t.id}>
                      <td>{fmtDateTime(t.occurredAt)}</td>
                      <td className="admin-num">{fmtWon(t.amount)}</td>
                      <td>{t.memo || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState text="아직 거래 내역이 없습니다." />
          )}
        </section>
        <section>
          <h3>포인트 내역 ({fmtNum(pts.length)}건)</h3>
          {pts.length ? (
            <div className="admin-table-wrap admin-table-wrap--short" role="region" aria-label="포인트 내역" tabIndex={0}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">일시</th>
                    <th scope="col">포인트</th>
                    <th scope="col">사유</th>
                  </tr>
                </thead>
                <tbody>
                  {pts.map((p) => (
                    <tr key={p.id}>
                      <td>{fmtDateTime(p.createdAt)}</td>
                      <td className={`admin-num ${Number(p.amount) < 0 ? 'admin-minus' : 'admin-plus'}`}>
                        {Number(p.amount) > 0 ? '+' : ''}
                        {fmtNum(p.amount)}P
                      </td>
                      <td>{p.reason || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState text="아직 포인트 내역이 없습니다." />
          )}
        </section>
      </div>
    </Modal>
  );
}

function TransactionForm({ customerId, disabled, act }) {
  const uid = useUid('admin-tx');
  const [amount, setAmount] = useState('');
  const [occurred, setOccurred] = useState(() => nowInput());
  const [memo, setMemo] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const formRef = useRef(null);

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    const n = parseIntOrNull(amount);
    if (n == null) e.amount = '금액을 입력해 주세요.';
    else if (Number.isNaN(n) || n < 1 || n > 100000000) e.amount = '금액은 1원 이상 1억 원 이하의 정수로 입력해 주세요.';
    const iso = inputToIso(occurred);
    if (!iso) e.occurred = '거래 일시를 선택해 주세요.';
    else if (timeOf(iso) > Date.now() + 5 * 60000) e.occurred = '미래 일시는 등록할 수 없습니다.';
    if (memo.length > 100) e.memo = '메모는 100자 이내로 입력해 주세요.';
    setErrors(e);
    setFormError('');
    if (Object.keys(e).length) {
      focusFirstInvalid(formRef.current);
      return;
    }
    setBusy(true);
    try {
      await act('transaction.add', { customerId, amount: n, occurredAt: iso, memo: memo.trim() }, '거래를 등록했습니다.');
      setAmount('');
      setMemo('');
      setOccurred(nowInput());
    } catch (err) {
      setFormError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form ref={formRef} className="admin-form" onSubmit={submit} noValidate>
      <fieldset disabled={disabled || busy} className="admin-plain-fieldset">
        {formError ? (
          <p className="admin-form-error" role="alert">
            {formError}
          </p>
        ) : null}
        <div className="admin-field">
          <label htmlFor={`${uid}-amt`}>
            금액(원) <span className="admin-req">(필수)</span>
          </label>
          <input
            id={`${uid}-amt`}
            className="admin-input"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="예: 32000"
            aria-invalid={errors.amount ? 'true' : undefined}
            aria-describedby={describedBy(`${uid}-amt`, errors.amount)}
          />
          <FieldError id={`${uid}-amt`} error={errors.amount} />
        </div>
        <div className="admin-field">
          <label htmlFor={`${uid}-at`}>거래 일시 (서울 시각)</label>
          <input
            id={`${uid}-at`}
            className="admin-input"
            type="datetime-local"
            value={occurred}
            onChange={(e) => setOccurred(e.target.value)}
            aria-invalid={errors.occurred ? 'true' : undefined}
            aria-describedby={describedBy(`${uid}-at`, errors.occurred)}
          />
          <FieldError id={`${uid}-at`} error={errors.occurred} />
        </div>
        <div className="admin-field">
          <label htmlFor={`${uid}-memo`}>메모</label>
          <input
            id={`${uid}-memo`}
            className="admin-input"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="예: 막창 2인분"
            aria-invalid={errors.memo ? 'true' : undefined}
            aria-describedby={describedBy(`${uid}-memo`, errors.memo)}
          />
          <FieldError id={`${uid}-memo`} error={errors.memo} />
        </div>
        <button type="submit" className="admin-btn admin-btn--primary">
          {busy ? '등록 중…' : '거래 등록'}
        </button>
      </fieldset>
    </form>
  );
}

function PointsForm({ customerId, balance, disabled, act }) {
  const uid = useUid('admin-pt');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const formRef = useRef(null);

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    const n = parseIntOrNull(amount);
    if (n == null) e.amount = '포인트를 입력해 주세요.';
    else if (Number.isNaN(n) || n === 0 || Math.abs(n) > 1000000) e.amount = '포인트는 0이 아닌 정수로, 100만 이하로 입력해 주세요.';
    else if (balance + n < 0) e.amount = `차감 후 잔액이 0보다 작아집니다. 현재 잔액은 ${fmtNum(balance)}P입니다.`;
    const r = reason.trim();
    if (!r) e.reason = '사유를 입력해 주세요.';
    else if (r.length > 60) e.reason = '사유는 60자 이내로 입력해 주세요.';
    setErrors(e);
    setFormError('');
    if (Object.keys(e).length) {
      focusFirstInvalid(formRef.current);
      return;
    }
    setBusy(true);
    try {
      await act('points.add', { customerId, amount: n, reason: r }, n > 0 ? '포인트를 지급했습니다.' : '포인트를 차감했습니다.');
      setAmount('');
      setReason('');
    } catch (err) {
      setFormError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form ref={formRef} className="admin-form" onSubmit={submit} noValidate>
      <fieldset disabled={disabled || busy} className="admin-plain-fieldset">
        {formError ? (
          <p className="admin-form-error" role="alert">
            {formError}
          </p>
        ) : null}
        <p>현재 잔액: <strong>{fmtNum(balance)}P</strong></p>
        <div className="admin-field">
          <label htmlFor={`${uid}-amt`}>
            포인트 <span className="admin-req">(필수)</span>
          </label>
          <input
            id={`${uid}-amt`}
            className="admin-input"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="지급: 500 / 차감: -500"
            aria-invalid={errors.amount ? 'true' : undefined}
            aria-describedby={describedBy(`${uid}-amt`, errors.amount, true)}
          />
          <p id={`${uid}-amt-hint`} className="admin-hint">
            차감할 때는 앞에 빼기(-)를 붙입니다.
          </p>
          <FieldError id={`${uid}-amt`} error={errors.amount} />
        </div>
        <div className="admin-field">
          <label htmlFor={`${uid}-reason`}>
            사유 <span className="admin-req">(필수)</span>
          </label>
          <input
            id={`${uid}-reason`}
            className="admin-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="예: 재방문 감사 적립"
            aria-invalid={errors.reason ? 'true' : undefined}
            aria-describedby={describedBy(`${uid}-reason`, errors.reason)}
          />
          <FieldError id={`${uid}-reason`} error={errors.reason} />
        </div>
        <button type="submit" className="admin-btn admin-btn--primary">
          {busy ? '처리 중…' : '포인트 반영'}
        </button>
      </fieldset>
    </form>
  );
}

/* =========================================================================
   통계·리포트
   ========================================================================= */
function Reports({ data, now }) {
  const uid = useUid('admin-rep');
  const todayKey = dayKey(now);
  const [preset, setPreset] = useState('7');
  const [from, setFrom] = useState(() => shiftKey(dayKey(Date.now()), -6));
  const [to, setTo] = useState(() => dayKey(Date.now()));
  const [includeDemo, setIncludeDemo] = useState(true);

  const publicEvents = useMemo(() => data.events.filter((e) => !String(e.path || '').startsWith('/admin')), [data.events]);
  const adminExcluded = data.events.length - publicEvents.length;

  const applyPreset = (p) => {
    setPreset(p);
    if (p === 'all') {
      let min = todayKey;
      for (const e of publicEvents) {
        const k = dayKey(e.occurredAt);
        if (k && k < min) min = k;
      }
      for (const t of data.transactions) {
        const k = dayKey(t.occurredAt);
        if (k && k < min) min = k;
      }
      setFrom(min);
      setTo(todayKey);
      return;
    }
    const n = Number(p);
    setFrom(shiftKey(todayKey, -(n - 1)));
    setTo(todayKey);
  };

  useEffect(() => { if (preset !== 'custom') applyPreset(preset); }, [todayKey]);
  const rangeError = !isDayKey(from) || !isDayKey(to) ? '시작일과 종료일을 모두 선택해 주세요.' : from.slice(0,4) < '1900' || to.slice(0,4) < '1900' ? '1900년 이후 날짜를 선택해 주세요.' : from > to ? '시작일이 종료일보다 늦습니다.' : '';

  const r = useMemo(() => {
    if (rangeError) return null;
    const evs = publicEvents.filter((e) => {
      if (!includeDemo && e.demo) return false;
      const k = dayKey(e.occurredAt);
      return k >= from && k <= to;
    });
    const demoCount = evs.filter((e) => e.demo).length;
    const visitors = new Set();
    const sessions = new Set();
    let views = 0;
    let cta = 0;
    let popupViews = 0;
    let popupClicks = 0;
    const engagedSessions = new Set();
    const keys = keysBetween(from, to, 366);
    const daily = new Map(keys.map((k) => [k, { views: 0, sessions: new Set(), cta: 0 }]));
    const sessionFirst = new Map();
    const clicks = new Map();
    for (const e of evs) {
      if (e.visitorId) visitors.add(e.visitorId);
      if (e.sessionId) sessions.add(e.sessionId);
      const d = daily.get(dayKey(e.occurredAt));
      if (d && e.sessionId) d.sessions.add(e.sessionId);
      if (e.name === 'page_view') {
        views += 1;
        if (d) d.views += 1;
      } else if (e.name === 'cta_click') {
        cta += 1;
        if (d) d.cta += 1;
        const label = e.label || '(이름 없는 버튼)';
        clicks.set(label, (clicks.get(label) || 0) + 1);
      } else if (e.name === 'popup_view') {
        popupViews += 1;
      } else if (e.name === 'popup_click') {
        popupClicks += 1;
        const label = `팝업: ${e.label || '(이름 없음)'}`;
        clicks.set(label, (clicks.get(label) || 0) + 1);
      } else if (e.name === 'engagement' && Number(e.durationMs) > 0) {
        if (e.sessionId) engagedSessions.add(e.sessionId);
      }
      if (e.sessionId) {
        const prev = sessionFirst.get(e.sessionId);
        if (!prev || timeOf(e.occurredAt) < timeOf(prev.occurredAt)) sessionFirst.set(e.sessionId, e);
      }
    }
    const channelCount = new Map();
    const refCount = new Map();
    for (const e of sessionFirst.values()) {
      const ch = CHANNEL_LABELS[e.channel] ? e.channel : 'direct';
      channelCount.set(ch, (channelCount.get(ch) || 0) + 1);
      if (e.referrerHost) refCount.set(e.referrerHost, (refCount.get(e.referrerHost) || 0) + 1);
    }
    const totalSessions = sessionFirst.size;
    const channels = Object.keys(CHANNEL_LABELS).map((ch) => ({
      key: ch,
      label: CHANNEL_LABELS[ch],
      value: channelCount.get(ch) || 0,
      extra: fmtPct(channelCount.get(ch) || 0, totalSessions),
    }));
    const referrers = [...refCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ key: k, label: k, value: v }));
    const clickList = [...clicks.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => ({ key: k, label: k, value: v }));

    // 매출
    const custById = new Map(data.customers.map((c) => [c.id, c]));
    const txs = data.transactions.filter((t) => {
      const k = dayKey(t.occurredAt);
      return k >= from && k <= to;
    });
    const revenue = txs.reduce((a, t) => a + (Number(t.amount) || 0), 0);
    const byGrade = new Map(GRADES.map((g) => [g, { amount: 0, count: 0, buyers: new Set() }]));
    const byCust = new Map();
    for (const t of txs) {
      const c = custById.get(t.customerId);
      const g = c && byGrade.has(c.grade) ? c.grade : null;
      const amt = Number(t.amount) || 0;
      if (g) {
        const s = byGrade.get(g);
        s.amount += amt;
        s.count += 1;
        s.buyers.add(t.customerId);
      }
      const bc = byCust.get(t.customerId) || { amount: 0, count: 0 };
      bc.amount += amt;
      bc.count += 1;
      byCust.set(t.customerId, bc);
    }
    const gradeList = GRADES.map((g) => {
      const s = byGrade.get(g);
      return { key: g, label: g, value: s.amount, extra: `${fmtNum(s.count)}건 · 고객 ${fmtNum(s.buyers.size)}명` };
    });
    const top = [...byCust.entries()]
      .sort((a, b) => b[1].amount - a[1].amount)
      .slice(0, 10)
      .map(([id, s]) => ({ id, customer: custById.get(id), ...s }));
    const buyers = byCust.size;
    let repeat = 0;
    let repeatAmount = 0;
    for (const s of byCust.values()) {
      if (s.count >= 2) {
        repeat += 1;
        repeatAmount += s.amount;
      }
    }

    return {
      evCount: evs.length,
      demoCount,
      visitors: visitors.size,
      sessions: sessions.size,
      views,
      cta,
      popupViews,
      popupClicks,
      engageN: engagedSessions.size,
      keys,
      dailyViews: keys.map((k) => daily.get(k).views),
      dailySessions: keys.map((k) => daily.get(k).sessions.size),
      dailyCta: keys.map((k) => daily.get(k).cta),
      channels,
      totalSessions,
      referrers,
      clickList,
      txCount: txs.length,
      revenue,
      gradeList,
      top,
      buyers,
      repeat,
      repeatAmount,
    };
  }, [publicEvents, data.customers, data.transactions, from, to, includeDemo, rangeError]);

  const rangeDays = !rangeError ? keysBetween(from, to, 100000).length : 0;

  return (
    <div className="admin-stack">
      <section className="admin-card" aria-labelledby={`${uid}-range`}>
        <h2 id={`${uid}-range`}>기간 선택 (서울 날짜 기준)</h2>
        <div className="admin-chip-row" role="group" aria-label="빠른 기간 선택">
          {[
            ['1', '오늘'],
            ['7', '최근 7일'],
            ['30', '최근 30일'],
            ['90', '최근 90일'],
            ['all', '전체'],
          ].map(([p, label]) => (
            <button key={p} type="button" className={`admin-chip${preset === p ? ' is-active' : ''}`} aria-pressed={preset === p} onClick={() => applyPreset(p)}>
              {label}
            </button>
          ))}
        </div>
        <div className="admin-form-row">
          <div className="admin-field">
            <label htmlFor={`${uid}-from`}>시작일</label>
            <input
              id={`${uid}-from`}
              className="admin-input"
              type="date"
              value={from}
              max={todayKey}
              onChange={(e) => {
                setFrom(e.target.value);
                setPreset('custom');
              }}
              aria-invalid={rangeError ? 'true' : undefined}
              aria-describedby={rangeError ? `${uid}-range-err` : undefined}
            />
          </div>
          <div className="admin-field">
            <label htmlFor={`${uid}-to`}>종료일</label>
            <input
              id={`${uid}-to`}
              className="admin-input"
              type="date"
              value={to}
              max={todayKey}
              onChange={(e) => {
                setTo(e.target.value);
                setPreset('custom');
              }}
              aria-invalid={rangeError ? 'true' : undefined}
              aria-describedby={rangeError ? `${uid}-range-err` : undefined}
            />
          </div>
          <div className="admin-field admin-field--check">
            <input id={`${uid}-demo`} type="checkbox" className="admin-check" checked={includeDemo} onChange={(e) => setIncludeDemo(e.target.checked)} />
            <label htmlFor={`${uid}-demo`}>데모(가상) 이벤트 포함</label>
          </div>
        </div>
        {rangeError ? (
          <p id={`${uid}-range-err`} className="admin-form-error" role="alert">
            {rangeError}
          </p>
        ) : null}
      </section>

      <section className="admin-callout" aria-labelledby={`${uid}-notice`}>
        <h2 id={`${uid}-notice`} className="admin-callout-title">
          숫자를 읽기 전에 꼭 확인하세요
        </h2>
        <ul className="admin-bullets">
          <li>방문 통계는 기록에 동의한 방문자가 <strong>이 브라우저(로컬 저장소)</strong>에 남긴 기록만 집계합니다. 다른 기기·브라우저의 방문은 포함되지 않으므로 실제 방문자 수와 다릅니다.</li>
          <li>“주요 CTA 클릭”은 버튼을 누른 횟수로 본 관심의 대리 지표입니다. 실제 매장 방문이나 매출을 뜻하지 않습니다.</li>
          <li>
            관리자 화면(/admin) 경로에서 생긴 이벤트는 집계에서 자동으로 제외합니다{adminExcluded ? ` (현재 ${fmtNum(adminExcluded)}건 제외)` : ''}. 다만 같은 브라우저에서 관리자가 홈페이지를 직접 둘러본 기록은 구분되지 않아 포함될 수 있습니다.
          </li>
          <li>
            데모 표시가 된 가상 이벤트는 위의 체크를 끄면 뺄 수 있습니다{r ? ` (현재 기간 데모 이벤트 ${fmtNum(r.demoCount)}건)` : ''}. 고객 매출도 직접 입력한 가상 데이터입니다.
          </li>
        </ul>
      </section>

      {!r ? (
        <EmptyState title="기간을 다시 선택해 주세요" text={rangeError} />
      ) : (
        <>
          <div className="admin-stats">
            <StatCard label="방문 브라우저" value={`${fmtNum(r.visitors)}개`} sub="고유 방문자 ID 기준" />
            <StatCard label="세션" value={`${fmtNum(r.sessions)}회`} sub="방문 묶음 수" />
            <StatCard label="페이지 조회" value={`${fmtNum(r.views)}회`} sub="page_view 기록" />
            <StatCard label="주요 CTA 클릭" value={`${fmtNum(r.cta)}회`} sub="버튼 클릭 대리 지표" />
          </div>
          <div className="admin-stats admin-stats--3">
            <StatCard label="10초 이상 본 세션" value={`${fmtNum(r.engageN)}회`} sub={`${fmtPct(r.engageN, r.sessions)} · 전체 평균 체류시간 아님`} />
            <StatCard label="팝업 노출 / 클릭" value={`${fmtNum(r.popupViews)} / ${fmtNum(r.popupClicks)}`} sub={`클릭률 ${fmtPct(r.popupClicks, r.popupViews)}`} />
            <StatCard label="집계한 이벤트" value={`${fmtNum(r.evCount)}건`} sub={`${from} ~ ${to}`} />
          </div>

          <section className="admin-card" aria-labelledby={`${uid}-daily`}>
            <h2 id={`${uid}-daily`}>일별 추이</h2>
            {rangeDays > 366 ? <p>기간이 길어 앞쪽 366일만 차트에 표시합니다.</p> : null}
            {r.evCount ? (
              <LineChart
                title="일별 조회·세션·주요 CTA 클릭"
                labels={r.keys}
                series={[
                  { name: '페이지 조회', values: r.dailyViews },
                  { name: '세션', values: r.dailySessions },
                  { name: '주요 CTA 클릭', values: r.dailyCta },
                ]}
              />
            ) : (
              <EmptyState title="이 기간에 방문 기록이 없습니다" text="기간을 넓히거나 데모 이벤트 포함을 켜 보세요." />
            )}
          </section>

          <div className="admin-grid-2">
            <section className="admin-card" aria-labelledby={`${uid}-ch`}>
              <h2 id={`${uid}-ch`}>유입 경로</h2>
              <p>세션의 첫 기록 기준, 전체 {fmtNum(r.totalSessions)}세션</p>
              <HBarList items={r.totalSessions ? r.channels : []} unit="세션" emptyText="이 기간에 세션 기록이 없습니다." />
              {r.referrers.length ? (
                <>
                  <h3>참조 사이트 상위</h3>
                  <HBarList items={r.referrers} unit="세션" />
                </>
              ) : null}
            </section>
            <section className="admin-card" aria-labelledby={`${uid}-clk`}>
              <h2 id={`${uid}-clk`}>버튼별 클릭</h2>
              <p>주요 CTA와 팝업 버튼 클릭 수입니다(상위 12개).</p>
              <HBarList items={r.clickList} unit="회" emptyText="이 기간에 버튼 클릭 기록이 없습니다." />
            </section>
          </div>

          <section className="admin-card" aria-labelledby={`${uid}-sales`}>
            <h2 id={`${uid}-sales`}>고객 매출 (가상 데이터)</h2>
            <p>
              선택 기간 거래 {fmtNum(r.txCount)}건 · 합계 {fmtWon(r.revenue)}. 직접 등록한 가상 거래만 집계합니다.
            </p>
            <div className="admin-stats admin-stats--3">
              <StatCard label="구매 고객" value={`${fmtNum(r.buyers)}명`} sub="기간 내 1회 이상" />
              <StatCard label="재구매 고객" value={`${fmtNum(r.repeat)}명`} sub={`재구매율 ${fmtPct(r.repeat, r.buyers)}`} />
              <StatCard label="재구매 고객 매출 비중" value={fmtPct(r.repeatAmount, r.revenue)} sub={fmtWon(r.repeatAmount)} />
            </div>
            <div className="admin-grid-2">
              <div>
                <h3>등급별 매출</h3>
                <HBarList items={r.txCount ? r.gradeList : []} formatter={fmtWon} emptyText="이 기간에 거래가 없습니다." />
              </div>
              <div>
                <h3>매출 상위 고객</h3>
                {r.top.length ? (
                  <div className="admin-table-wrap" role="region" aria-label="매출 상위 고객" tabIndex={0}>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th scope="col">순위</th>
                          <th scope="col">이름</th>
                          <th scope="col">등급</th>
                          <th scope="col">횟수</th>
                          <th scope="col">금액</th>
                        </tr>
                      </thead>
                      <tbody>
                        {r.top.map((t, i) => (
                          <tr key={t.id}>
                            <td className="admin-num">{i + 1}</td>
                            <th scope="row">
                              {t.customer ? t.customer.name || '(이름 없음)' : '(삭제된 고객)'}
                              {t.customer && t.customer.archived ? <span className="admin-badge admin-badge--muted">보관</span> : null}
                            </th>
                            <td>{t.customer ? t.customer.grade : '-'}</td>
                            <td className="admin-num">{fmtNum(t.count)}회</td>
                            <td className="admin-num">{fmtWon(t.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState text="이 기간에 거래가 없습니다." />
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

/* =========================================================================
   콘텐츠관리
   ========================================================================= */
function fieldSpec(key, baseValue) {
  const k = String(key).toLowerCase();
  const base = String(baseValue == null ? '' : baseValue);
  if (k === 'timevalue') return { kind:'title', max:3, multiline:false };
  if (/(url|href|link)$/.test(k) && !/(label|text)/.test(k)) return { kind: 'link', max: 300, multiline: false };
  const titleLike = /(title|heading|headline|label|name|cta|button|eyebrow|kicker|tag|badge|caption)/.test(k) && !/(desc|body)/.test(k);
  const bodyLike = /(body|desc|text|copy|content|paragraph|summary|lead|detail|note|intro|message|answer|notice)/.test(k);
  if (titleLike) return { kind: 'title', max: 70, multiline: base.includes('\n') };
  if (bodyLike || titleLike) return { kind: 'body', max: 800, multiline: true };
  return base.length > 70 || base.includes('\n') ? { kind: 'body', max: 800, multiline: true } : { kind: 'title', max: 70, multiline: false };
}
function fieldLabel(key, section) {
  const fact=section==='franchise'&&key.match(/^detail([12])(Title|Body)$/);
  if(fact)return '운영 기반 '+fact[1]+' · '+(fact[2]==='Title'?'제목':'설명');
  const added={sampleLabel:'가맹 예시 표시',sampleNotice:'확정 전 안내',supportTitle:'지원 구성 제목',supportNote:'지원 예시 안내',processTitle:'개설 절차 제목',processNote:'절차 예시 안내',costTitle:'비용·조건 제목',costNote:'비용 입력 안내',faqTitle:'가맹 FAQ 제목'};
  const m=key.match(/^(support|process|cost|faq)([1-5])(Title|Body|Name|Value|Question|Answer)$/);
  return FIELD_LABELS[key] || added[key] || (m?({support:'지원 예시',process:'개설 단계',cost:'비용 항목',faq:'가맹 FAQ'}[m[1]]+' '+m[2]+' · '+{Title:'제목',Body:'설명',Name:'항목명',Value:'금액·조건',Question:'질문',Answer:'답변'}[m[3]]):key);
}
function sectionKeys(sections) {
  const keys = Object.keys(sections || {});
  return [...SECTION_ORDER.filter((k) => keys.includes(k)), ...keys.filter((k) => !SECTION_ORDER.includes(k))];
}

function ContentManager({ data, act, say, setDirty }) {
  const uid = useUid('admin-content');
  const dataRef = useRef(data);
  dataRef.current = data;
  const [draft, setDraft] = useState(() => normalizeContent(data.contentDraft));
  const [dirty, setDirtyState] = useState(false);
  const dirtyRef = useRef(false);
  const [uploading, setUploading] = useState({});
  const [assetErrors, setAssetErrors] = useState({});
  const [busy, setBusy] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const rootRef = useRef(null);

  const markDirty = useCallback(
    (v) => {
      dirtyRef.current = v;
      setDirtyState(v);
      setDirty(v);
    },
    [setDirty]
  );

  // 저장 안 된 변경이 없을 때만 부모 초안과 동기화 (편집 중인 내용 보존)
  useEffect(() => {
    if (!dirtyRef.current) setDraft(normalizeContent(data.contentDraft));
  }, [data.contentDraft]);

  useEffect(() => () => setDirty(false), [setDirty]);

  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const baseSections = (data.contentDraft && data.contentDraft.sections) || {};

  const updateField = (sec, key, val) => {
    setDraft((d) => ({ ...d, sections: { ...d.sections, [sec]: { ...(d.sections[sec] || {}), [key]: val } } }));
    markDirty(true);
    setStatusMsg('');
  };
  const updateAsset = (key, val) => {
    setDraft((d) => {
      const assets = { ...d.assets };
      if (val == null || val === '') delete assets[key];
      else assets[key] = val;
      return { ...d, assets };
    });
    markDirty(true);
    setStatusMsg('');
  };

  const fieldErrors = useMemo(() => {
    const errs = {};
    for (const sec of Object.keys(draft.sections)) {
      const fields = draft.sections[sec];
      if (!isPlainObject(fields)) continue;
      for (const [key, value] of Object.entries(fields)) {
        if (typeof value !== 'string') continue;
        const spec = fieldSpec(key, baseSections[sec] && baseSections[sec][key]);
        if (value.length > spec.max) errs[`${sec}.${key}`] = `${spec.max}자 이내로 줄여 주세요. (현재 ${value.length}자)`;
        else if (spec.kind === 'link' && value.trim() && !isSafeLink(value)) errs[`${sec}.${key}`] = '링크는 #, / 로 시작하는 주소나 http(s):// 주소만 쓸 수 있습니다.';
      }
    }
    return errs;
  }, [draft.sections, baseSections]);
  const errorCount = Object.keys(fieldErrors).length;
  const anyUploading = Object.values(uploading).some(Boolean);

  const publishedDiffers = useMemo(() => {
    try {
      return JSON.stringify(data.contentDraft) !== JSON.stringify(data.contentPublished);
    } catch (e) {
      return true;
    }
  }, [data.contentDraft, data.contentPublished]);

  const guard = () => {
    if (anyUploading) {
      say('사진 변환이 끝난 뒤 다시 시도해 주세요.', 'info');
      return false;
    }
    if (errorCount) {
      say(`고칠 항목이 ${errorCount}개 있습니다. 빨간 안내를 확인해 주세요.`, 'error');
      focusFirstInvalid(rootRef.current);
      return false;
    }
    return true;
  };

  const save = async () => {
    if (!guard()) return;
    setBusy('save');
    try {
      await act('content.saveDraft', draft, '초안을 저장했습니다.');
      markDirty(false);
      setStatusMsg('초안을 저장했습니다. 홈페이지에 반영하려면 “로컬 게시”를 누르세요.');
    } catch (e) {
      setStatusMsg(`저장하지 못했습니다: ${errMsg(e)}`);
    } finally {
      setBusy('');
    }
  };

  const publish = async () => {
    if (!guard()) return;
    setBusy('publish');
    try {
      await act('content.saveDraft', draft);
      markDirty(false);
      await act('content.publish', {}, '로컬 게시를 마쳤습니다. 이 브라우저의 홈페이지 미리보기에 반영됩니다.');
      setStatusMsg('로컬 게시를 마쳤습니다. 실제 인터넷에 공개된 것은 아닙니다.');
    } catch (e) {
      setStatusMsg(`로컬 게시하지 못했습니다: ${errMsg(e)}`);
    } finally {
      setBusy('');
    }
  };

  const reset = async () => {
    await act('content.resetDraft', {}, '초안을 초기화했습니다.');
    markDirty(false);
    setAssetErrors({});
    setDraft(normalizeContent(dataRef.current.contentDraft));
    setStatusMsg('초안을 초기화했습니다.');
  };

  const pickAsset = async (key, file) => {
    setUploading((u) => ({ ...u, [key]: true }));
    setAssetErrors((e) => ({ ...e, [key]: '' }));
    try {
      const dataUrl = await processImage(file);
      updateAsset(key, dataUrl);
    } catch (e) {
      setAssetErrors((x) => ({ ...x, [key]: errMsg(e) }));
    } finally {
      setUploading((u) => ({ ...u, [key]: false }));
    }
  };

  const secKeys = sectionKeys(draft.sections);
  const assetKeys = Array.from(new Set([...ASSET_KEYS, ...Object.keys(POLICIES), ...Object.keys(draft.assets)]));

  const jumpTo = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const h = el.querySelector('h2');
      if (h) h.focus({ preventScroll: true });
    }
  };

  const disabledAll = !!busy;

  return (
    <div className="admin-stack" ref={rootRef}>
      <p className="admin-callout">
        <strong>로컬 게시</strong>는 이 브라우저에 저장된 홈페이지 미리보기에만 반영되며, <strong>실제 인터넷에 공개되지 않습니다.</strong> 저장하지 않은 수정 내용은 다른 메뉴로 이동하면 사라집니다.
      </p>

      <div className="admin-sticky-bar" role="region" aria-label="콘텐츠 저장 도구">
        <div className="admin-status" aria-live="polite">
          {dirty ? (
            <span className="admin-badge admin-badge--warn">저장하지 않은 변경 있음</span>
          ) : publishedDiffers ? (
            <span className="admin-badge admin-badge--info">저장된 초안이 아직 게시되지 않음</span>
          ) : (
            <span className="admin-badge admin-badge--ok">초안과 게시본이 같음</span>
          )}
          {errorCount ? <span className="admin-badge admin-badge--danger">고칠 항목 {errorCount}개</span> : null}
          {anyUploading ? <span className="admin-badge admin-badge--info">사진 변환 중…</span> : null}
          {statusMsg ? <span className="admin-status-msg">{statusMsg}</span> : null}
        </div>
        <div className="admin-actions">
          <button type="button" className="admin-btn admin-btn--ghost" onClick={() => setConfirmReset(true)} disabled={disabledAll}>
            초안 초기화
          </button>
          <button type="button" className="admin-btn admin-btn--secondary" onClick={save} disabled={disabledAll || anyUploading}>
            {busy === 'save' ? '저장 중…' : '초안 저장'}
          </button>
          <button type="button" className="admin-btn admin-btn--primary" onClick={publish} disabled={disabledAll || anyUploading}>
            {busy === 'publish' ? '게시 중…' : '저장 후 로컬 게시'}
          </button>
        </div>
      </div>

      <nav className="admin-chip-row" aria-label="콘텐츠 영역 바로가기">
        {secKeys.map((sec) => (
          <button key={sec} type="button" className="admin-chip" onClick={() => jumpTo(`${uid}-${sec}`)}>
            {SECTION_LABELS[sec] || sec}
          </button>
        ))}
        <button type="button" className="admin-chip" onClick={() => jumpTo(`${uid}-assets`)}>
          사진
        </button>
      </nav>

      {!secKeys.length ? <EmptyState title="편집할 문구 영역이 없습니다" text="초안 데이터에 영역(sections)이 없습니다." /> : null}

      {secKeys.map((sec) => {
        const fields = draft.sections[sec];
        const entries = isPlainObject(fields) ? Object.entries(fields) : [];
        const textEntries = entries.filter(([k, v]) => typeof v === 'string' && !(sec === 'franchise' && ['detail','fact1','fact2','modalTitle','modalIntro','detail3Title','detail3Body'].includes(k))); // retain legacy values in storage, hide unused v10 controls
        const otherEntries = entries.filter(([, v]) => typeof v !== 'string');
        return (
          <section key={sec} id={`${uid}-${sec}`} className="admin-card" aria-labelledby={`${uid}-${sec}-h`}>
            <h2 id={`${uid}-${sec}-h`} tabIndex={-1}>
              {SECTION_LABELS[sec] || sec}
            </h2>
            {!textEntries.length ? <EmptyState text="이 영역에는 편집할 문구가 없습니다." /> : null}
            <div className="admin-form">
              {textEntries.map(([key, value]) => {
                const spec = fieldSpec(key, baseSections[sec] && baseSections[sec][key]);
                const id = `${uid}-${sec}-${key}`;
                const err = fieldErrors[`${sec}.${key}`];
                const hint = `${spec.kind === 'link' ? '링크 주소' : spec.kind === 'title' ? '짧은 문구' : '본문'} · ${value.length} / ${spec.max}자`;
                const common = {
                  id,
                  className: `admin-input${spec.multiline ? ' admin-textarea' : ''}`,
                  value,
                  onChange: (e) => updateField(sec, key, e.target.value),
                  'aria-invalid': err ? 'true' : undefined,
                  'aria-describedby': describedBy(id, err, true),
                  disabled: disabledAll,
                };
                return (
                  <div key={key} className="admin-field">
                    <label htmlFor={id}>
                      {fieldLabel(key, sec)} <span className="admin-key">({key})</span>
                    </label>
                    {spec.multiline ? <textarea rows={Math.min(10, Math.max(3, Math.ceil(value.length / 60)))} {...common} /> : <input type="text" {...common} />}
                    <p id={`${id}-hint`} className={`admin-hint${value.length > spec.max ? ' is-over' : ''}`}>
                      {hint}
                    </p>
                    <FieldError id={id} error={err} />
                  </div>
                );
              })}
            </div>
            {otherEntries.length ? (
              <p className="admin-note">
                목록·숫자 형식 항목({otherEntries.map(([k]) => k).join(', ')})은 이 화면에서 편집하지 않으며 그대로 유지됩니다.
              </p>
            ) : null}
          </section>
        );
      })}

      <section id={`${uid}-assets`} className="admin-card" aria-labelledby={`${uid}-assets-h`}>
        <h2 id={`${uid}-assets-h`} tabIndex={-1}>
          사진
        </h2>
        <p>JPEG·PNG·WebP, 8MB 이하. 올린 사진은 긴 변 1600px 이하 WebP로 줄여 이 브라우저에 저장됩니다. 잠긴 사진은 바꿀 수 없습니다.</p>
        <div className="admin-asset-grid">
          {assetKeys.map((key) => {
            const policy = POLICIES[key] || { label: key, locked: false, reason: '', defaultSrc: '' };
            const current = draft.assets[key];
            const src = current || policy.defaultSrc || '';
            return (
              <AssetCard
                key={key}
                assetKey={key}
                policy={policy}
                src={src}
                isDefault={!current || current === policy.defaultSrc}
                uploading={!!uploading[key]}
                error={assetErrors[key]}
                disabled={disabledAll}
                onPick={(file) => pickAsset(key, file)}
                onRestore={() => {
                  updateAsset(key, policy.defaultSrc || '');
                  setAssetErrors((e) => ({ ...e, [key]: '' }));
                }}
              />
            );
          })}
        </div>
      </section>

      {confirmReset ? (
        <ConfirmModal
          title="초안 초기화"
          message="지금까지의 초안 수정 내용(저장하지 않은 변경 포함)을 버리고 초안을 초기화할까요? 이 작업은 되돌릴 수 없습니다."
          confirmLabel="초기화"
          danger
          onConfirm={reset}
          onClose={() => setConfirmReset(false)}
        />
      ) : null}
    </div>
  );
}

function AssetCard({ assetKey, policy, src, isDefault, uploading, error, disabled, onPick, onRestore }) {
  const inputRef = useRef(null);
  const uid = useUid('admin-asset');
  const label = policy.label || assetKey;
  const locked = !!policy.locked;
  return (
    <div className={`admin-asset${locked ? ' is-locked' : ''}`}>
      <div className="admin-asset-preview">
        {src ? <img src={src} alt={`${label} 미리보기`} loading="lazy" /> : <span>이미지 없음</span>}
        {uploading ? (
          <div className="admin-asset-loading" role="status">
            변환 중…
          </div>
        ) : null}
      </div>
      <div className="admin-asset-body">
        <p className="admin-asset-title">
          {label} <span className="admin-key">({assetKey})</span>
        </p>
        {locked ? (
          <>
            <p id={`${uid}-reason`} className="admin-asset-reason">
              변경할 수 없음: {policy.reason || '고정된 사진입니다.'}
            </p>
            <button type="button" className="admin-btn admin-btn--secondary" disabled aria-describedby={`${uid}-reason`}>
              사진 바꾸기 (잠김)
            </button>
          </>
        ) : (
          <>
            <p>{isDefault ? '기본 사진 사용 중' : '새로 올린 사진 사용 중'}</p>
            <input
              ref={inputRef}
              id={`${uid}-file`}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="admin-sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                const file = e.target.files && e.target.files[0];
                e.target.value = '';
                if (file) onPick(file);
              }}
            />
            <div className="admin-actions">
              <button
                type="button"
                className="admin-btn admin-btn--secondary"
                onClick={() => inputRef.current && inputRef.current.click()}
                disabled={uploading || disabled}
                aria-describedby={error ? `${uid}-err` : undefined}
              >
                {uploading ? '변환 중…' : '사진 바꾸기'}
              </button>
              {!isDefault ? (
                <button type="button" className="admin-btn admin-btn--ghost" onClick={onRestore} disabled={uploading || disabled}>
                  기본 사진으로
                </button>
              ) : null}
            </div>
            {error ? (
              <p id={`${uid}-err`} className="admin-field-error" role="alert">
                {error}
              </p>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   팝업관리
   ========================================================================= */
function popupStatus(p, now) {
  if (!p.enabled) return { label: '꺼짐', tone: 'muted' };
  const s = timeOf(p.startAt);
  const e = timeOf(p.endAt);
  if (s && now < s) return { label: '예정', tone: 'info' };
  if (e && now > e) return { label: '종료', tone: 'muted' };
  return { label: '노출 중', tone: 'ok' };
}

function Popups({ data, now, act }) {
  const [editing, setEditing] = useState(null); // {} 신규 | popup
  const [deleting, setDeleting] = useState(null);
  const [toggling, setToggling] = useState('');
  const list = useMemo(() => [...data.popups].sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt)), [data.popups]);

  const toggle = async (p) => {
    setToggling(p.id);
    try {
      await act('popup.save', { ...p, enabled: !p.enabled }, p.enabled ? '팝업을 껐습니다.' : '팝업을 켰습니다.');
    } catch (e) {
      /* notify 처리됨 */
    } finally {
      setToggling('');
    }
  };

  return (
    <div className="admin-stack">
      <section className="admin-card">
        <div className="admin-card-head">
          <h2>팝업 목록 <span className="admin-count">{fmtNum(list.length)}개</span></h2>
          <button type="button" className="admin-btn admin-btn--primary" onClick={() => setEditing({})}>
            + 새 팝업
          </button>
        </div>
        <p>“노출 중” 상태이면서 기간 안에 있는 팝업만 이 브라우저의 홈페이지 미리보기에 뜹니다.</p>
        {list.length ? (
          <ul className="admin-popup-list">
            {list.map((p) => {
              const st = popupStatus(p, now);
              return (
                <li key={p.id} className="admin-popup-item">
                  <div className="admin-popup-thumb">{p.image && isSafeImage(p.image) ? <img src={p.image} alt="" /> : <span aria-hidden="true">이미지 없음</span>}</div>
                  <div className="admin-popup-info">
                    <p className="admin-popup-title">
                      {p.title || '(제목 없음)'} <span className={`admin-badge admin-badge--${st.tone}`}>{st.label}</span>
                    </p>
                    <p>
                      {fmtDateTime(p.startAt)} ~ {fmtDateTime(p.endAt)}
                    </p>
                    <p>빈도: {FREQ_LABELS[p.frequency] || p.frequency}</p>
                  </div>
                  <div className="admin-row-actions">
                    <button type="button" className="admin-btn admin-btn--small" onClick={() => setEditing(p)}>
                      편집
                    </button>
                    <button type="button" className="admin-btn admin-btn--small" onClick={() => toggle(p)} disabled={toggling === p.id}>
                      {toggling === p.id ? '처리 중…' : p.enabled ? '끄기' : '켜기'}
                    </button>
                    <button type="button" className="admin-btn admin-btn--small admin-btn--danger-ghost" onClick={() => setDeleting(p)}>
                      삭제
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            title="아직 팝업이 없습니다"
            text="새 팝업을 만들어 기간과 빈도를 정해 보세요."
            action={
              <button type="button" className="admin-btn admin-btn--primary" onClick={() => setEditing({})}>
                + 새 팝업
              </button>
            }
          />
        )}
      </section>
      {editing ? (
        <PopupFormModal
          popup={editing}
          onClose={() => setEditing(null)}
          onSave={(obj) => act('popup.save', obj, obj.id ? '팝업을 저장했습니다.' : '팝업을 만들었습니다.')}
        />
      ) : null}
      {deleting ? (
        <ConfirmModal
          title="팝업 삭제"
          message={`‘${deleting.title || '제목 없음'}’ 팝업을 삭제할까요? 이 브라우저에 저장된 팝업이 지워지며 되돌릴 수 없습니다.`}
          confirmLabel="삭제"
          danger
          onConfirm={() => act('popup.delete', { id: deleting.id }, '팝업을 삭제했습니다.')}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  );
}

function PopupFormModal({ popup, onSave, onClose }) {
  const isEdit = !!popup.id;
  const uid = useUid('admin-pop');
  const formId = `${uid}-form`;
  const formRef = useRef(null);
  const fileRef = useRef(null);
  const [v, setV] = useState(() => ({
    title: popup.title || '',
    body: popup.body || '',
    image: popup.image || '',
    linkLabel: popup.linkLabel || '',
    linkUrl: popup.linkUrl || '',
    start: isoToInput(popup.startAt) || nowInput(),
    end: isoToInput(popup.endAt) || nowInput(7 * DAY_MS),
    enabled: popup.id ? !!popup.enabled : true,
    frequency: FREQ_LABELS[popup.frequency] ? popup.frequency : 'session',
  }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (k, val) => {
    setV((p) => ({ ...p, [k]: val }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: '' }));
  };

  const pickImage = async (file) => {
    setUploading(true);
    setErrors((p) => ({ ...p, image: '' }));
    try {
      const dataUrl = await processImage(file);
      set('image', dataUrl);
    } catch (e) {
      setErrors((p) => ({ ...p, image: errMsg(e) }));
    } finally {
      setUploading(false);
    }
  };

  const validate = () => {
    const e = {};
    const title = v.title.trim();
    if (!title) e.title = '제목을 입력해 주세요.';
    else if (title.length > 40) e.title = '제목은 40자 이내로 입력해 주세요.';
    if (v.body.length > 300) e.body = '본문은 300자 이내로 입력해 주세요.';
    if (v.image.trim() && !isSafeImage(v.image)) e.image = '이미지는 올린 사진, / 로 시작하는 주소, http(s):// 주소만 쓸 수 있습니다.';
    const label = v.linkLabel.trim();
    const url = v.linkUrl.trim();
    if (label.length > 20) e.linkLabel = '버튼 문구는 20자 이내로 입력해 주세요.';
    if (label && !url) e.linkUrl = '버튼 문구를 넣었다면 링크 주소도 입력해 주세요.';
    if (url && !label) e.linkLabel = '링크 주소를 넣었다면 버튼 문구도 입력해 주세요.';
    if (url && !isSafeLink(url)) e.linkUrl = '링크는 # 또는 / 로 시작하는 주소, http(s):// 주소만 쓸 수 있습니다.';
    const s = inputToIso(v.start);
    const en = inputToIso(v.end);
    if (!s) e.start = '시작 일시를 선택해 주세요.';
    if (!en) e.end = '종료 일시를 선택해 주세요.';
    if (s && en && timeOf(en) <= timeOf(s)) e.end = '종료 일시는 시작 일시보다 뒤여야 합니다.';
    return { e, s, en };
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (uploading) return;
    const { e, s, en } = validate();
    setErrors(e);
    setFormError('');
    if (Object.keys(e).length) {
      focusFirstInvalid(formRef.current);
      return;
    }
    const obj = {
      ...(isEdit ? { id: popup.id } : {}),
      title: v.title.trim(),
      body: v.body.trim(),
      image: v.image.trim(),
      linkLabel: v.linkLabel.trim(),
      linkUrl: v.linkUrl.trim(),
      startAt: s,
      endAt: en,
      enabled: !!v.enabled,
      frequency: v.frequency,
      createdAt: popup.createdAt || new Date().toISOString(),
    };
    setBusy(true);
    try {
      await onSave(obj);
      onClose();
    } catch (err) {
      setFormError(errMsg(err));
      setBusy(false);
    }
  };

  const showLink = v.linkLabel.trim() && isSafeLink(v.linkUrl);

  return (
    <Modal
      title={isEdit ? '팝업 편집' : '새 팝업'}
      onClose={onClose}
      wide
      busy={busy}
      footer={
        <>
          <button type="button" className="admin-btn admin-btn--secondary" onClick={onClose} disabled={busy}>
            취소
          </button>
          <button type="submit" form={formId} className="admin-btn admin-btn--primary" disabled={busy || uploading}>
            {busy ? '저장 중…' : '저장'}
          </button>
        </>
      }
    >
      <div className="admin-popup-editor">
        <form id={formId} ref={formRef} className="admin-form" onSubmit={submit} noValidate>
          {formError ? (
            <p className="admin-form-error" role="alert">
              {formError}
            </p>
          ) : null}
          <div className="admin-field">
            <label htmlFor={`${uid}-title`}>
              제목 <span className="admin-req">(필수)</span>
            </label>
            <input
              id={`${uid}-title`}
              className="admin-input"
              value={v.title}
              onChange={(e) => set('title', e.target.value)}
              aria-invalid={errors.title ? 'true' : undefined}
              aria-describedby={describedBy(`${uid}-title`, errors.title, true)}
              data-autofocus
            />
            <p id={`${uid}-title-hint`} className="admin-hint">
              {v.title.length} / 40자
            </p>
            <FieldError id={`${uid}-title`} error={errors.title} />
          </div>
          <div className="admin-field">
            <label htmlFor={`${uid}-body`}>본문</label>
            <textarea
              id={`${uid}-body`}
              className="admin-input admin-textarea"
              rows={4}
              value={v.body}
              onChange={(e) => set('body', e.target.value)}
              aria-invalid={errors.body ? 'true' : undefined}
              aria-describedby={describedBy(`${uid}-body`, errors.body, true)}
            />
            <p id={`${uid}-body-hint`} className="admin-hint">
              {v.body.length} / 300자
            </p>
            <FieldError id={`${uid}-body`} error={errors.body} />
          </div>
          <div className="admin-field">
            <label htmlFor={`${uid}-image`}>이미지 주소</label>
            <input
              id={`${uid}-image`}
              className="admin-input"
              value={v.image.startsWith('data:') ? '(올린 사진 사용 중)' : v.image}
              readOnly={v.image.startsWith('data:')}
              onChange={(e) => set('image', e.target.value)}
              placeholder="/images/event.webp 또는 https://…"
              aria-invalid={errors.image ? 'true' : undefined}
              aria-describedby={describedBy(`${uid}-image`, errors.image, true)}
            />
            <p id={`${uid}-image-hint`} className="admin-hint">
              사진을 직접 올릴 수도 있습니다(JPEG·PNG·WebP, 8MB 이하).
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="admin-sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                const file = e.target.files && e.target.files[0];
                e.target.value = '';
                if (file) pickImage(file);
              }}
            />
            <div className="admin-actions">
              <button type="button" className="admin-btn admin-btn--secondary" onClick={() => fileRef.current && fileRef.current.click()} disabled={uploading || busy}>
                {uploading ? '변환 중…' : '사진 올리기'}
              </button>
              {v.image ? (
                <button type="button" className="admin-btn admin-btn--ghost" onClick={() => set('image', '')} disabled={uploading || busy}>
                  이미지 지우기
                </button>
              ) : null}
            </div>
            <FieldError id={`${uid}-image`} error={errors.image} />
          </div>
          <div className="admin-form-row">
            <div className="admin-field">
              <label htmlFor={`${uid}-ll`}>버튼 문구</label>
              <input
                id={`${uid}-ll`}
                className="admin-input"
                value={v.linkLabel}
                onChange={(e) => set('linkLabel', e.target.value)}
                placeholder="예: 메뉴 보기"
                aria-invalid={errors.linkLabel ? 'true' : undefined}
                aria-describedby={describedBy(`${uid}-ll`, errors.linkLabel)}
              />
              <FieldError id={`${uid}-ll`} error={errors.linkLabel} />
            </div>
            <div className="admin-field">
              <label htmlFor={`${uid}-lu`}>버튼 링크</label>
              <input
                id={`${uid}-lu`}
                className="admin-input"
                value={v.linkUrl}
                onChange={(e) => set('linkUrl', e.target.value)}
                placeholder="#menu, /stores, https://…"
                aria-invalid={errors.linkUrl ? 'true' : undefined}
                aria-describedby={describedBy(`${uid}-lu`, errors.linkUrl, true)}
              />
              <p id={`${uid}-lu-hint`} className="admin-hint">
                # 또는 / 로 시작하는 주소, http(s):// 주소만 쓸 수 있습니다.
              </p>
              <FieldError id={`${uid}-lu`} error={errors.linkUrl} />
            </div>
          </div>
          <div className="admin-form-row">
            <div className="admin-field">
              <label htmlFor={`${uid}-s`}>
                시작 일시 (서울) <span className="admin-req">(필수)</span>
              </label>
              <input
                id={`${uid}-s`}
                className="admin-input"
                type="datetime-local"
                value={v.start}
                onChange={(e) => set('start', e.target.value)}
                aria-invalid={errors.start ? 'true' : undefined}
                aria-describedby={describedBy(`${uid}-s`, errors.start)}
              />
              <FieldError id={`${uid}-s`} error={errors.start} />
            </div>
            <div className="admin-field">
              <label htmlFor={`${uid}-e`}>
                종료 일시 (서울) <span className="admin-req">(필수)</span>
              </label>
              <input
                id={`${uid}-e`}
                className="admin-input"
                type="datetime-local"
                value={v.end}
                onChange={(e) => set('end', e.target.value)}
                aria-invalid={errors.end ? 'true' : undefined}
                aria-describedby={describedBy(`${uid}-e`, errors.end)}
              />
              <FieldError id={`${uid}-e`} error={errors.end} />
            </div>
          </div>
          <div className="admin-form-row">
            <div className="admin-field">
              <label htmlFor={`${uid}-f`}>노출 빈도</label>
              <select id={`${uid}-f`} className="admin-input" value={v.frequency} onChange={(e) => set('frequency', e.target.value)}>
                {Object.entries(FREQ_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="admin-field admin-field--check">
              <input id={`${uid}-en`} type="checkbox" className="admin-check" checked={v.enabled} onChange={(e) => set('enabled', e.target.checked)} />
              <label htmlFor={`${uid}-en`}>팝업 켜기</label>
            </div>
          </div>
        </form>
        <div className="admin-popup-preview-wrap">
          <p className="admin-preview-label">미리보기</p>
          <div className="admin-popup-preview" aria-label="팝업 미리보기">
            {v.image && isSafeImage(v.image) ? <img src={v.image} alt="" /> : null}
            <div className="admin-popup-preview-body">
              <p className="admin-popup-preview-title">{v.title.trim() || '제목을 입력하세요'}</p>
              {v.body.trim() ? <p className="admin-prewrap">{v.body}</p> : null}
              <div className="admin-popup-preview-actions">
                {showLink ? <span className="admin-btn admin-btn--primary admin-btn--fake">{v.linkLabel.trim()}</span> : null}
                <span className="admin-btn admin-btn--secondary admin-btn--fake">닫기</span>
              </div>
              {showLink ? <p className="admin-preview-url">연결 주소: {v.linkUrl.trim()}</p> : null}
            </div>
          </div>
          <p>
            {FREQ_LABELS[v.frequency]} · {v.enabled ? '켜짐' : '꺼짐'}
          </p>
        </div>
      </div>
    </Modal>
  );
}
