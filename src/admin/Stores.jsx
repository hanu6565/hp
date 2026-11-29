import React, {useState, useEffect, useRef, useMemo} from 'react';
import {sortStores, validateStore, buildMapSearchUrl, buildMapEmbedUrl, isAllowedEmbedUrl, STORE_LIMITS} from '../lib/stores.js';

const errText = e => (e && e.message) || '처리 중 문제가 생겼습니다. 다시 시도해 주세요.';
let seq = 0;

function Dialog({title, onClose, busy, children, footer}) {
  const ref = useRef(null);
  const [id] = useState(() => 'admin-stores-dlg-' + (++seq));
  useEffect(() => {
    const prev = document.activeElement;
    const el = ref.current;
    const first = el && (el.querySelector('[data-autofocus]') || el.querySelector('input,button,textarea,select'));
    (first || el)?.focus();
    return () => { if (prev && prev.focus && document.contains(prev)) prev.focus(); };
  }, []);
  return (
    <div className="admin-modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div ref={ref} className="admin-modal" role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}
        onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); if (!busy) onClose(); } }}>
        <div className="admin-modal-head">
          <h2 id={id}>{title}</h2>
          <button type="button" className="admin-btn admin-btn--ghost admin-icon-btn" onClick={onClose} disabled={busy} aria-label="닫기"><span aria-hidden="true">×</span></button>
        </div>
        <div className="admin-modal-body">{children}</div>
        {footer ? <div className="admin-modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

function StoreForm({store, onSave, onClose}) {
  const isEdit = !!store.id;
  const [uid] = useState(() => 'admin-store-' + (++seq));
  const formRef = useRef(null);
  const [v, setV] = useState(() => ({name: store.name || '', address: store.address || '', phone: store.phone || '', hours: store.hours || '', note: store.note || '', published: isEdit ? store.published === true : true}));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const set = (k, val) => { setV(p => ({...p, [k]: val})); if (errors[k]) setErrors(p => ({...p, [k]: ''})); };
  const mapUrl = buildMapSearchUrl(v);
  const embedUrl = buildMapEmbedUrl(v);

  const submit = async ev => {
    ev.preventDefault();
    const r = validateStore(v);
    setErrors(r.errors); setFormError('');
    if (!r.ok) { setTimeout(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus(), 0); return; }
    setBusy(true);
    try {
      await onSave({...(isEdit ? {id: store.id} : {}), name: v.name, address: v.address, phone: v.phone, hours: v.hours, note: v.note, published: v.published});
      onClose();
    } catch (e) { setFormError(errText(e)); setBusy(false); }
  };
  const field = (key, label, opts = {}) => (
    <div className="admin-field">
      <label htmlFor={`${uid}-${key}`}>{label}{opts.req ? <span className="admin-req"> (필수)</span> : null}</label>
      {opts.area
        ? <textarea id={`${uid}-${key}`} className="admin-input admin-textarea" rows={3} value={v[key]} maxLength={STORE_LIMITS[key] + 50} onChange={e => set(key, e.target.value)} aria-invalid={errors[key] ? 'true' : undefined} />
        : <input id={`${uid}-${key}`} className="admin-input" value={v[key]} placeholder={opts.ph} inputMode={opts.mode} onChange={e => set(key, e.target.value)} aria-invalid={errors[key] ? 'true' : undefined} data-autofocus={key === 'name' ? true : undefined} />}
      {opts.hint ? <p className="admin-hint">{opts.hint}</p> : null}
      {errors[key] ? <p className="admin-field-error" role="alert">{errors[key]}</p> : null}
    </div>
  );
  return (
    <Dialog title={isEdit ? '지점 편집' : '지점 추가'} onClose={onClose} busy={busy} footer={<>
      <button type="button" className="admin-btn admin-btn--secondary" onClick={onClose} disabled={busy}>취소</button>
      <button type="submit" form={`${uid}-form`} className="admin-btn admin-btn--primary" disabled={busy}>{busy ? '저장 중…' : '저장'}</button>
    </>}>
      <form id={`${uid}-form`} ref={formRef} className="admin-form" onSubmit={submit} noValidate>
        {formError ? <p className="admin-form-error" role="alert">{formError}</p> : null}
        {field('name', '지점명', {req: true, ph: '예: 종로점'})}
        {field('address', '주소', {req: true, ph: '대구광역시 …', hint: '지도 링크는 이 주소로 만들어집니다. 임의의 지도 주소(링크)는 저장할 수 없습니다.'})}
        {field('phone', '전화번호', {ph: '확인된 번호만 입력(비워 두면 홈페이지에 표시 안 됨)', mode: 'tel'})}
        {field('hours', '영업시간', {ph: '확인된 시간만 입력'})}
        {field('note', '안내 문구', {area: true})}
        <div className="admin-field admin-field--check">
          <input id={`${uid}-pub`} type="checkbox" className="admin-check" checked={v.published} onChange={e => set('published', e.target.checked)} />
          <label htmlFor={`${uid}-pub`}>홈페이지에 공개</label>
        </div>
        <div className="admin-actions">
          {mapUrl ? <a className="admin-btn admin-btn--secondary" href={mapUrl} target="_blank" rel="noopener noreferrer">지도에서 확인 (새 창)</a> : <span className="admin-hint">주소를 입력하면 지도 링크가 생깁니다.</span>}
          {embedUrl ? <button type="button" className="admin-btn admin-btn--ghost" onClick={() => setShowMap(s => !s)}>{showMap ? '지도 미리보기 닫기' : '지도 미리보기 열기'}</button> : null}
        </div>
        {showMap && isAllowedEmbedUrl(embedUrl) ? <iframe className="admin-store-map" title={`${v.name || '지점'} 지도 미리보기`} src={embedUrl} loading="lazy" referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin" /> : null}
      </form>
    </Dialog>
  );
}

function DeleteConfirm({store, onConfirm, onClose}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async () => { setBusy(true); setError(''); try { await onConfirm(); onClose(); } catch (e) { setError(errText(e)); setBusy(false); } };
  return (
    <Dialog title="지점 삭제" onClose={onClose} busy={busy} footer={<>
      <button type="button" className="admin-btn admin-btn--secondary" onClick={onClose} disabled={busy}>취소</button>
      <button type="button" className="admin-btn admin-btn--danger" onClick={run} disabled={busy} data-autofocus>{busy ? '삭제 중…' : '삭제'}</button>
    </>}>
      <p className="admin-confirm-text">‘{store.name}’ 지점을 삭제할까요? 이 브라우저의 로컬 데모 데이터에서 지워지며 되돌릴 수 없습니다. 일시적으로 감추려면 ‘숨기기’를 사용하세요.</p>
      {error ? <p className="admin-form-error" role="alert">{error}</p> : null}
    </Dialog>
  );
}

export default function Stores({data, act}) {
  const list = useMemo(() => sortStores(Array.isArray(data?.stores) ? data.stores : []), [data?.stores]);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [pending, setPending] = useState('');
  const run = async (key, type, payload, ok) => { setPending(key); try { await act(type, payload, ok); } catch (e) { /* 알림은 act에서 처리 */ } finally { setPending(''); } };
  const published = list.filter(s => s.published).length;
  return (
    <div className="admin-stack">
      <p className="admin-callout"><strong>로컬 데모:</strong> 지점 정보는 이 브라우저의 로컬 저장소 또는 임시 메모리에서만 관리됩니다. 현재 홈페이지에는 즉시 반영되며, 실제 서버·전체 방문자에게 공유되지는 않습니다. 전화번호와 영업시간은 출처가 엇갈려 비워 두었으니 확인된 값만 입력하세요.</p>
      <section className="admin-card" aria-labelledby="admin-stores-h">
        <div className="admin-card-head">
          <h2 id="admin-stores-h">지점 목록 <span className="admin-count">전체 {list.length}개 · 공개 {published}개</span></h2>
          <button type="button" className="admin-btn admin-btn--primary" onClick={() => setEditing({})}>+ 지점 추가</button>
        </div>
        <p>공개로 설정한 지점만 홈페이지에 표시되며, 아래 순서대로 보입니다.</p>
        {list.length ? (
          <ul className="admin-store-list" aria-live="polite">
            {list.map((s, i) => {
              const map = buildMapSearchUrl(s);
              return (
                <li key={s.id} className="admin-store-item">
                  <div className="admin-store-info">
                    <p className="admin-store-name">{s.name} <span className={`admin-badge ${s.published ? 'admin-badge--live' : ''}`}>{s.published ? '공개' : '숨김'}</span></p>
                    <p>{s.address}</p>
                    <p className="admin-hint">전화 {s.phone || '미입력'} · 영업시간 {s.hours || '미입력'}</p>
                    {s.note ? <p className="admin-hint">{s.note}</p> : null}
                  </div>
                  <div className="admin-row-actions">
                    <button type="button" className="admin-btn admin-btn--small" aria-label={`${s.name} 위로`} disabled={i === 0 || !!pending} onClick={() => run(s.id, 'store.move', {id: s.id, direction: 'up'})}>▲</button>
                    <button type="button" className="admin-btn admin-btn--small" aria-label={`${s.name} 아래로`} disabled={i === list.length - 1 || !!pending} onClick={() => run(s.id, 'store.move', {id: s.id, direction: 'down'})}>▼</button>
                    <button type="button" className="admin-btn admin-btn--small" disabled={!!pending} onClick={() => run(s.id, 'store.setPublished', {id: s.id, published: !s.published}, s.published ? '지점을 숨겼습니다.' : '지점을 공개했습니다.')}>{s.published ? '숨기기' : '공개'}</button>
                    <button type="button" className="admin-btn admin-btn--small" onClick={() => setEditing(s)}>편집</button>
                    {map ? <a className="admin-btn admin-btn--small" href={map} target="_blank" rel="noopener noreferrer">지도</a> : null}
                    <button type="button" className="admin-btn admin-btn--small admin-btn--danger-ghost" onClick={() => setDeleting(s)}>삭제</button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="admin-empty"><p className="admin-empty-title">등록된 지점이 없습니다</p><p>지점을 추가하면 공개 설정에 따라 홈페이지에 표시됩니다.</p></div>
        )}
      </section>
      {editing ? <StoreForm store={editing} onClose={() => setEditing(null)} onSave={obj => act('store.save', obj, obj.id ? '지점을 저장했습니다.' : '지점을 추가했습니다.')} /> : null}
      {deleting ? <DeleteConfirm store={deleting} onClose={() => setDeleting(null)} onConfirm={() => act('store.delete', {id: deleting.id}, '지점을 삭제했습니다.')} /> : null}
    </div>
  );
}
