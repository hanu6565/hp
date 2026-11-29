import React, { useState, useEffect, useMemo, useRef } from 'react';
import { INQUIRY_STATUSES, maskPhone, formatInquiryPhone } from '../lib/inquiries.js';
import './inquiries.css';

const TZ = 'Asia/Seoul';
const seoulFmt = new Intl.DateTimeFormat('ko-KR', {
  timeZone: TZ, year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const seoulShortFmt = new Intl.DateTimeFormat('ko-KR', {
  timeZone: TZ, month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const seoulDayFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: TZ, year: 'numeric', month: 'long', day: 'numeric' });
const SOURCE_LABELS = { page: '가맹 안내 페이지 (page)', widget: '플로팅 위젯 (widget)' };
const SOURCE_SHORT = { page: '페이지', widget: '위젯' };
const NOTE_MAX = 1000;
let inquiryScrollLocks=0;let inquiryOriginalOverflow='';
function lockInquiryScroll(){if(inquiryScrollLocks===0)inquiryOriginalOverflow=document.body.style.overflow;inquiryScrollLocks+=1;document.body.style.overflow='hidden';return()=>{inquiryScrollLocks=Math.max(0,inquiryScrollLocks-1);if(inquiryScrollLocks===0)document.body.style.overflow=inquiryOriginalOverflow}}

const DEFAULT_STATUSES = [
  { value: 'new', label: '신규' },
  { value: 'contacted', label: '연락중' },
  { value: 'completed', label: '완료' },
  { value: 'closed', label: '종료' },
];

function toTime(v) {
  const t = v ? new Date(v).getTime() : NaN;
  return Number.isNaN(t) ? 0 : t;
}
function fmt(f, v) {
  const t = toTime(v);
  return t ? f.format(new Date(t)) : '-';
}
function errText(e) {
  return (e && e.message) || '처리 중 문제가 생겼습니다. 다시 시도해 주세요.';
}
function safe(fn, v) {
  try {
    const r = fn(v);
    return typeof r === 'string' ? r : String(v == null ? '' : v);
  } catch (e) {
    return String(v == null ? '' : v);
  }
}
const digits = (v) => String(v == null ? '' : v).replace(/\D/g, '');

/* 네이티브 <dialog> 래퍼: Esc, Tab 가둠, 포커스 복귀는 브라우저가 처리 */
function NativeDialog({ titleId, onClose, busy, className = '', children }) {
  const ref = useRef(null);
  const busyRef = useRef(busy);
  busyRef.current = busy;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const opener = document.activeElement;
    if (typeof el.showModal === 'function' && !el.open) el.showModal();
    const unlockScroll=lockInquiryScroll();
    const first = el.querySelector('[data-autofocus]');
    if (first) first.focus();
    return () => {
      unlockScroll();
      if (el.open) el.close();
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={`inq-dialog ${className}`}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busyRef.current) closeRef.current();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busyRef.current) closeRef.current();
      }}
    >
      {children}
    </dialog>
  );
}

function DeleteConfirm({ item, onDelete, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async () => {
    setBusy(true);
    setError('');
    try {
      await onDelete(item);
      onClose(true);
    } catch (e) {
      setError(errText(e));
      setBusy(false);
    }
  };
  return (
    <NativeDialog titleId="inq-del-title" onClose={() => onClose(false)} busy={busy} className="inq-dialog--small">
      <div className="inq-dialog-inner" role="alertdialog" aria-labelledby="inq-del-title" aria-describedby="inq-del-desc">
        <h2 id="inq-del-title">이 가맹문의를 삭제할까요?</h2>
        <div id="inq-del-desc">
          <p>아래 문의 1건이 삭제되며 되돌릴 수 없습니다.</p>
          <dl className="inq-dl">
            <dt>이름</dt>
            <dd>{item.name || '(이름 없음)'}</dd>
            <dt>연락처</dt>
            <dd>{safe(maskPhone, item.phone)}</dd>
            <dt>접수 시간</dt>
            <dd>{fmt(seoulFmt, item.createdAt)}</dd>
            <dt>접수 번호</dt>
            <dd className="inq-break">{item.submissionId || item.id}</dd>
          </dl>
        </div>
        {error ? (
          <p className="admin-form-error" role="alert">
            삭제하지 못했습니다. 문의는 그대로 남아 있습니다. {error}
          </p>
        ) : null}
        <div className="inq-dialog-foot">
          <button type="button" className="admin-btn admin-btn--secondary" onClick={() => onClose(false)} disabled={busy} data-autofocus>
            취소
          </button>
          <button type="button" className="admin-btn admin-btn--danger" onClick={run} disabled={busy}>
            {busy ? '삭제 중…' : '삭제'}
          </button>
        </div>
      </div>
    </NativeDialog>
  );
}

function Detail({ item, statuses, act, onClose }) {
  const [status, setStatus] = useState(item.status);
  const [note, setNote] = useState(item.adminNote || '');
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);
  const baseRef = useRef({ status: item.status, note: item.adminNote || '' });

  const dirty = status !== baseRef.current.status || note !== baseRef.current.note;
  const statusKnown = statuses.some((s) => s.value === status);

  const save = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (note.length > NOTE_MAX) {
      setError(`메모는 ${NOTE_MAX}자 이하로 적어 주세요.`);
      return;
    }
    setBusy(true);
    setError('');
    setSaved('');
    try {
      await act('inquiry.update', { id: item.id, status, adminNote: note.trim() });
      baseRef.current = { status, note: note.trim() };
      setNote(note.trim());
      setSaved('저장했습니다.');
    } catch (err) {
      setError(`저장하지 못했습니다. ${errText(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const del = async (it) => {
    await act('inquiry.delete', { id: it.id }, '가맹문의를 삭제했습니다.');
  };

  return (
    <>
      <NativeDialog titleId="inq-detail-title" onClose={onClose} busy={busy} className="inq-dialog--wide">
        <form className="inq-dialog-inner" onSubmit={save} noValidate>
          <div className="inq-dialog-head">
            <h2 id="inq-detail-title">가맹문의 상세</h2>
            <button type="button" className="admin-btn admin-btn--ghost" onClick={onClose} disabled={busy} aria-label="닫기">
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <dl className="inq-dl">
            <dt>이름</dt>
            <dd>{item.name || '(이름 없음)'}</dd>
            <dt>연락처</dt>
            <dd>
              <span className="inq-phone" aria-live="polite">
                {revealed ? safe(formatInquiryPhone, item.phone) : safe(maskPhone, item.phone)}
              </span>{' '}
              <button
                type="button"
                className="admin-btn admin-btn--secondary admin-btn--small"
                onClick={() => setRevealed((v) => !v)}
                aria-pressed={revealed}
              >
                {revealed ? '연락처 가리기' : '연락처 보기'}
              </button>
            </dd>
            <dt>접수 시간 (서울)</dt>
            <dd>{fmt(seoulFmt, item.createdAt)}</dd>
            <dt>유입 위치</dt>
            <dd>{SOURCE_LABELS[item.source] || item.source || '-'}</dd>
            <dt>개인정보 동의</dt>
            <dd>{item.consent ? `동의함 · ${fmt(seoulDayFmt, item.consentAt)}` : '동의 기록 없음'}</dd>
            <dt>최근 수정</dt>
            <dd>{fmt(seoulFmt, item.updatedAt)}</dd>
          </dl>

          <div className="admin-field">
            <label htmlFor="inq-status">상담 상태</label>
            <select id="inq-status" className="admin-input" value={status} onChange={(e) => setStatus(e.target.value)} disabled={busy} data-autofocus>
              {!statusKnown ? <option value={status}>{status || '(알 수 없음)'}</option> : null}
              {statuses.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="admin-field">
            <label htmlFor="inq-note">관리자 메모</label>
            <textarea
              id="inq-note"
              className="admin-input admin-textarea"
              rows={4}
              maxLength={NOTE_MAX + 200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={busy}
              aria-describedby="inq-note-hint"
            />
            <p id="inq-note-hint" className="inq-hint">
              상담 진행 내용만 적어 주세요. 주민번호 등 불필요한 개인정보는 적지 않습니다. ({note.length}/{NOTE_MAX})
            </p>
          </div>

          <div aria-live="polite" className="inq-status-msg">
            {saved && !dirty ? <p className="inq-saved">{saved}</p> : null}
            {error ? (
              <p className="admin-form-error" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <div className="inq-dialog-foot inq-dialog-foot--split">
            <button type="button" className="admin-btn admin-btn--danger-ghost" onClick={() => setConfirmDel(true)} disabled={busy}>
              삭제
            </button>
            <span className="inq-foot-right">
              <button type="button" className="admin-btn admin-btn--secondary" onClick={onClose} disabled={busy}>
                닫기
              </button>
              <button type="submit" className="admin-btn admin-btn--primary" disabled={busy || !dirty}>
                {busy ? '저장 중…' : '저장'}
              </button>
            </span>
          </div>
        </form>
      </NativeDialog>
      {confirmDel ? (
        <DeleteConfirm
          item={item}
          onDelete={del}
          onClose={(deleted) => {
            setConfirmDel(false);
            if (deleted) onClose();
          }}
        />
      ) : null}
    </>
  );
}

export default function Inquiries({ data, act }) {
  const statuses = Array.isArray(INQUIRY_STATUSES) && INQUIRY_STATUSES.length ? INQUIRY_STATUSES : DEFAULT_STATUSES;
  const statusLabel = (v) => (statuses.find((s) => s.value === v) || {}).label || v || '-';
  const list = useMemo(() => {
    const raw = data && Array.isArray(data.franchiseInquiries) ? data.franchiseInquiries : [];
    return raw
      .filter((x) => x && typeof x === 'object' && x.id != null)
      .slice()
      .sort((a, b) => toTime(b.createdAt) - toTime(a.createdAt));
  }, [data]);

  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [openId, setOpenId] = useState(null);

  const counts = useMemo(() => {
    const c = { all: list.length, new: 0, contacted: 0, completed: 0 };
    for (const x of list) if (x.status in c && x.status !== 'all') c[x.status] += 1;
    return c;
  }, [list]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    const dq = digits(term);
    return list.filter((x) => {
      if (filter !== 'all' && x.status !== filter) return false;
      if (!term) return true;
      if (String(x.name || '').toLowerCase().includes(term)) return true;
      return dq.length > 0 && digits(x.phone).includes(dq);
    });
  }, [list, q, filter]);

  const opened = openId == null ? null : list.find((x) => x.id === openId) || null;
  const rowRefs = useRef({});
  // 열려 있던 문의가 사라지면(삭제 등) 닫는다
  useEffect(() => {
    if (openId != null && !opened) setOpenId(null);
  }, [openId, opened]);

  const closeDetail = () => setOpenId(null);
  const statCards = [
    { key: 'new', label: '신규', value: counts.new },
    { key: 'contacted', label: '연락중', value: counts.contacted },
    { key: 'completed', label: '완료', value: counts.completed },
    { key: 'all', label: '전체', value: counts.all },
  ];

  return (
    <div className="admin-stack inq">
      <p className="admin-callout admin-callout--warn">
        <strong>데모 화면입니다.</strong> 관리자 인증이 아직 연결되지 않았으므로 실제 고객의 이름·연락처를 입력하거나 확인하지 마세요. 연락처는 기본으로 가려 보이며, 사용자가 직접 &ldquo;연락처 보기&rdquo;를 눌러야 전체가 표시됩니다.
      </p>

      <div className="admin-stats inq-stats">
        {statCards.map((s) => (
          <button
            key={s.key}
            type="button"
            className={`admin-stat inq-stat${filter === s.key ? ' is-active' : ''}`}
            aria-pressed={filter === s.key}
            onClick={() => setFilter(s.key)}
          >
            <span className="admin-stat-label">{s.label}</span>
            <span className="admin-stat-value">{s.value}건</span>
          </button>
        ))}
      </div>

      <section className="admin-card" aria-labelledby="inq-list-title">
        <h2 id="inq-list-title">접수 목록 (최신순)</h2>
        <div className="inq-filters">
          <div className="admin-field">
            <label htmlFor="inq-search">이름 또는 연락처 검색</label>
            <input
              id="inq-search"
              type="search"
              className="admin-input"
              placeholder="이름, 전화번호 숫자"
              autoComplete="off"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="admin-field">
            <label htmlFor="inq-filter">상태</label>
            <select id="inq-filter" className="admin-input" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">전체</option>
              {statuses.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="inq-hint" aria-live="polite">
          {shown.length}건 표시 (전체 {list.length}건)
        </p>

        {list.length === 0 ? (
          <div className="admin-empty">
            <p className="admin-empty-title">아직 접수된 가맹문의가 없습니다</p>
            <p>홈페이지 가맹 안내의 문의 폼으로 접수하면 이 목록에 나타납니다. 지금은 이 브라우저에 저장된 로컬 데모 데이터만 보여 줍니다.</p>
          </div>
        ) : shown.length === 0 ? (
          <div className="admin-empty">
            <p className="admin-empty-title">조건에 맞는 문의가 없습니다</p>
            <p>검색어나 상태 필터를 바꿔 보세요.</p>
          </div>
        ) : (
          <div className="admin-table-wrap inq-table-wrap" tabIndex={0} role="region" aria-label="가맹문의 목록 (가로로 스크롤할 수 있습니다)">
            <table className="admin-table inq-table">
              <thead>
                <tr>
                  <th scope="col">접수 시간</th>
                  <th scope="col">이름</th>
                  <th scope="col">연락처</th>
                  <th scope="col">상태</th>
                  <th scope="col">유입</th>
                  <th scope="col">
                    <span className="admin-sr-only">상세</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((x) => (
                  <tr key={x.id}>
                    <td>{fmt(seoulShortFmt, x.createdAt)}</td>
                    <th scope="row">{x.name || '(이름 없음)'}</th>
                    <td>{safe(maskPhone, x.phone)}</td>
                    <td>
                      <span className={`admin-badge inq-st inq-st--${x.status}`}>{statusLabel(x.status)}</span>
                    </td>
                    <td>{SOURCE_SHORT[x.source] || x.source || '-'}</td>
                    <td>
                      <button
                        type="button"
                        ref={(el) => {
                          rowRefs.current[x.id] = el;
                        }}
                        className="admin-btn admin-btn--secondary admin-btn--small"
                        onClick={() => setOpenId(x.id)}
                        aria-label={`${x.name || '이름 없음'} 문의 열기`}
                      >
                        열기
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {opened ? <Detail key={opened.id} item={opened} statuses={statuses} act={act} onClose={closeDetail} /> : null}
    </div>
  );
}
