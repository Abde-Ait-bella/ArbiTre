import { useRef, useEffect } from 'react';
import { Icon } from './fields';
import { EVENT_KINDS, newEvent, goalsBySide, penaltyScore } from './model';

function EventRow({ ev, teams, errors, joueurs, onChange, onRemove, minuteRef }) {
    // Joueur déjà connu : on complète son numéro et sa licence s'ils sont vides
    const onNom = (nom) => {
        const j = joueurs.find((x) => x.nom.toUpperCase() === nom.trim().toUpperCase());
        onChange({ nom, ...(j && !ev.numero && j.numero ? { numero: String(j.numero) } : {}), ...(j && !ev.licence && j.licence ? { licence: j.licence } : {}) });
    };
    const kind = EVENT_KINDS[ev.kind];
    const p = `events.${ev.uid}`;
    const err = (k) => errors[`${p}.${k}`];
    const any = ['minute', 'numero', 'nom', 'licence', 'cause', 'out', 'in'].some(err);
    const input = (k, props) => (
        <input {...props} className={`amw-input ${props.className || ''} ${err(k) ? 'is-err' : ''}`}
            value={ev[k]} onChange={(e) => (k === 'nom' ? onNom(e.target.value) : onChange({ [k]: e.target.value }))} aria-invalid={!!err(k)} />
    );
    return (
        <div className={`amw-ev ${any ? 'has-err' : ''}`} role="group" aria-label={`${kind.label} ${ev.minute ? `الدقيقة ${ev.minute}` : ''}`}>
            <span className="amw-ev-kind" style={{ background: kind.bg, color: kind.fg }}>{kind.label}</span>
            {input('minute', { ref: minuteRef, className: 'amw-ev-min', inputMode: 'numeric', placeholder: 'الدقيقة', 'aria-label': 'الدقيقة' })}
            <span className="amw-seg" role="group" aria-label="الفريق">
                {['h', 'a'].map((s) => (
                    <button key={s} type="button" aria-pressed={ev.side === s} onClick={() => onChange({ side: s })} title={teams[s].name}>
                        {teams[s].short}
                    </button>
                ))}
            </span>
            {ev.kind === 'sub' ? (
                <>
                    {input('out', { className: 'amw-ev-grow', inputMode: 'numeric', placeholder: 'رقم اللاعب الخارج', 'aria-label': 'رقم اللاعب الخارج' })}
                    {input('in', { className: 'amw-ev-grow', inputMode: 'numeric', placeholder: 'رقم اللاعب الداخل', 'aria-label': 'رقم اللاعب الداخل' })}
                </>
            ) : (
                <>
                    {input('numero', { className: 'amw-ev-no', inputMode: 'numeric', placeholder: 'الرقم', 'aria-label': 'رقم اللاعب' })}
                    {input('nom', { className: 'amw-ev-grow', placeholder: 'اسم اللاعب', 'aria-label': 'اسم اللاعب', list: 'amw-joueurs' })}
                    {ev.kind !== 'goal' && (
                        <>
                            {input('licence', { className: 'amw-ev-grow', placeholder: 'رقم الرخصة', 'aria-label': 'رقم الرخصة' })}
                            {input('cause', { className: 'amw-ev-grow', placeholder: 'السبب', 'aria-label': 'السبب' })}
                        </>
                    )}
                </>
            )}
            <button type="button" className="amw-del" onClick={onRemove} aria-label={`حذف ${kind.label}`} title="حذف">{Icon.trash}</button>
            {any && <span className="amw-error" style={{ flexBasis: '100%' }}>{err('minute') || err('numero') || err('nom') || err('licence') || err('cause') || err('out') || err('in')}</span>}
        </div>
    );
}

export function StepEvents({ form, teams, errors, joueurs, setScore, setEvents, setPenalties }) {
    const { score, events, penalties } = form;
    const goals = goalsBySide(events);
    const mismatch = goals.h !== score.h || goals.a !== score.a;
    const draw = score.h === score.a;
    const focusUid = useRef(null);
    const minuteRefs = useRef({});

    useEffect(() => {
        if (focusUid.current && minuteRefs.current[focusUid.current]) {
            minuteRefs.current[focusUid.current].focus();
            focusUid.current = null;
        }
    }, [events]);

    const add = (kind) => {
        const ev = newEvent(kind);
        focusUid.current = ev.uid;
        setEvents([...events, ev]);
    };
    const update = (uid, patch) => setEvents(events.map((ev) => (ev.uid === uid ? { ...ev, ...patch } : ev)));
    const remove = (uid) => setEvents(events.filter((ev) => ev.uid !== uid));
    const bump = (side, d) => setScore({ ...score, [side]: Math.max(0, score[side] + d) });

    const cycle = (side, i) => {
        const shots = [...penalties[side]];
        shots[i] = (shots[i] + 1) % 3;
        setPenalties({ ...penalties, [side]: shots });
    };
    const addRound = () => setPenalties({ ...penalties, h: [...penalties.h, 0], a: [...penalties.a, 0] });

    return (
        <section className="amw-card" aria-labelledby="amw-s3">
            <div>
                <h2 id="amw-s3">النتيجة والأحداث</h2>
                <p className="amw-muted">سجّل الأحداث بالترتيب. النتيجة تتحقق تلقائياً من عدد الأهداف.</p>
            </div>

            <div className="amw-score">
                {['h', 'a'].map((side, i) => (
                    <div key={side} style={{ display: 'contents' }}>
                        {i === 1 && <span className="amw-colon" aria-hidden="true">:</span>}
                        <div className="amw-team">
                            <span>{teams[side].name}</span>
                            <div className="amw-num">
                                <button type="button" className="amw-pm" onClick={() => bump(side, 1)} aria-label={`زيادة هدف لـ ${teams[side].name}`}>+</button>
                                <output aria-live="polite">{score[side]}</output>
                                <button type="button" className="amw-pm" onClick={() => bump(side, -1)} disabled={score[side] === 0} aria-label={`إنقاص هدف لـ ${teams[side].name}`}>−</button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <b style={{ fontSize: 15, color: '#c9cddb' }}>إضافة حدث</b>
                <div className="amw-quick">
                    <button type="button" className="amw-btn" onClick={() => add('goal')}><span className="amw-ico-goal" />هدف</button>
                    <button type="button" className="amw-btn" onClick={() => add('yellow')}><span className="amw-ico-card" style={{ background: '#f5c518' }} />إنذار</button>
                    <button type="button" className="amw-btn" onClick={() => add('red')}><span className="amw-ico-card" style={{ background: '#e5484d' }} />طرد</button>
                    <button type="button" className="amw-btn" onClick={() => add('sub')}>{Icon.swap}تبديل</button>
                </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="amw-row">
                    <b style={{ fontSize: 15, color: '#c9cddb' }}>مجريات المباراة</b>
                    <span className="amw-muted">{events.length} أحداث</span>
                </div>
                {events.length === 0
                    ? <div className="amw-empty">لا توجد أحداث بعد. استعمل الأزرار أعلاه لإضافة هدف أو بطاقة أو تبديل.</div>
                    : events.map((ev) => (
                        <EventRow key={ev.uid} ev={ev} teams={teams} errors={errors} joueurs={joueurs}
                            minuteRef={(el) => { minuteRefs.current[ev.uid] = el; }}
                            /* Pas de tri pendant la saisie : la ligne changeait de place dès qu'on
                               quittait la minute. Le tri par minute se fait en quittant l'étape. */
                            onChange={(patch) => update(ev.uid, patch)} onRemove={() => remove(ev.uid)} />
                    ))}
                <datalist id="amw-joueurs">{joueurs.map((j) => <option key={j.nom} value={j.nom} />)}</datalist>
            </div>

            {mismatch && (
                <div className="amw-warn" role="status">
                    <span>عدد الأهداف المسجلة ({goals.h} – {goals.a}) لا يطابق النتيجة ({score.h} – {score.a}).</span>
                    <button type="button" className="amw-btn amw-small" onClick={() => setScore({ ...goals })}>مطابقة النتيجة مع الأهداف</button>
                </div>
            )}

            {draw && (
                <div className="amw-sub">
                    <label className="amw-switch">
                        <input type="checkbox" checked={penalties.enabled} onChange={(e) => setPenalties({ ...penalties, enabled: e.target.checked })} />
                        جرت ضربات الترجيح بعد التعادل
                    </label>
                    {penalties.enabled && (
                        <>
                            <p className="amw-muted" style={{ fontSize: 13 }}>انقر على كل ضربة: سُجّلت ← أُهدرت ← فارغة.</p>
                            {['h', 'a'].map((side) => (
                                <div key={side} className="amw-pens">
                                    <span className="amw-pens-team">{teams[side].name}</span>
                                    {penalties[side].map((v, i) => (
                                        <button key={i} type="button" className={`amw-pen ${['', 'ok', 'ko'][v]}`} onClick={() => cycle(side, i)}
                                            aria-label={`الضربة ${i + 1}: ${['فارغة', 'سُجّلت', 'أُهدرت'][v]}`}>
                                            {v === 1 ? '✓' : v === 2 ? '✕' : i + 1}
                                        </button>
                                    ))}
                                    <b style={{ marginInlineStart: 8 }}>{penaltyScore(penalties[side])}</b>
                                </div>
                            ))}
                            <div><button type="button" className="amw-btn amw-small" onClick={addRound}>+ ضربة إضافية</button></div>
                        </>
                    )}
                </div>
            )}
        </section>
    );
}
