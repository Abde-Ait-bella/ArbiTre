import { goalsBySide, penaltyScore } from './model';

export function StepReview({ form, teams, labelOf, stepErrors, goTo, setRapport }) {
    const { match, score, events, penalties, officials } = form;
    const count = (k) => events.filter((ev) => ev.kind === k).length;
    const goals = goalsBySide(events);
    const mismatch = goals.h !== score.h || goals.a !== score.a;
    const nOfficials = ['arbitre_c_id', 'arbitre_a1_id', 'arbitre_a2_id', 'arbitre_4_id'].filter((k) => officials[k] !== '').length;
    const pens = penalties.enabled && score.h === score.a;
    const invalid = stepErrors.map((e, i) => (Object.keys(e).length ? i : -1)).filter((i) => i >= 0 && i < 3);
    const rows = [
        ['الأهداف', count('goal')],
        ['الإنذارات', count('yellow')],
        ['حالات الطرد', count('red')],
        ['التبديلات', count('sub')],
        ['الحكام', `${nOfficials}${officials.delegue_id !== '' ? ' + المراقب' : ''}`],
        ['ضربات الترجيح', pens ? `${penaltyScore(penalties.h)} – ${penaltyScore(penalties.a)}` : 'لا'],
    ];
    const meta = [labelOf('competitions', match.competition_id), labelOf('categories', match.categorie_id), match.date, match.temps]
        .filter(Boolean).join(' · ');

    return (
        <div className="amw-g2" style={{ gap: 20, alignItems: 'start' }}>
            <section className="amw-card" style={{ gap: 14 }} aria-labelledby="amw-s4a">
                <h2 id="amw-s4a">التقرير الإضافي</h2>
                <label className="amw-label" htmlFor="amw-rapport">ملاحظات الحكم (اختياري)</label>
                <textarea id="amw-rapport" className="amw-input" value={form.rapport_supp} onChange={(e) => setRapport(e.target.value)}
                    placeholder="مثال: تأخر انطلاق المباراة 10 دقائق بسبب..." />
                <span className="amw-hint">اتركه فارغاً إذا لم يكن هناك ما يُذكر.</span>
            </section>

            <section className="amw-card" style={{ gap: 14 }} aria-labelledby="amw-s4b">
                <h2 id="amw-s4b">مراجعة قبل الحفظ</h2>
                <div className="amw-summary">
                    {meta && <span className="amw-muted">{meta}</span>}
                    <b>{teams.h.short} {score.h} – {score.a} {teams.a.short}</b>
                    <span className="amw-muted">
                        {[labelOf('stades', match.stade_id), labelOf('villes', match.ville_id)].filter(Boolean).join(' — ')}
                    </span>
                </div>
                <div className="amw-g2" style={{ gap: 10 }}>
                    {rows.map(([k, v]) => <div key={k} className="amw-kv"><span>{k}</span><b>{v}</b></div>)}
                </div>
                {invalid.length > 0 ? (
                    <div className="amw-warn" role="alert" style={{ background: '#3a1d20', borderColor: '#7a3438', color: '#ff8b8e' }}>
                        <span>بعض الخانات الإجبارية ناقصة.</span>
                        {invalid.map((i) => (
                            <button key={i} type="button" className="amw-btn amw-small" onClick={() => goTo(i)}>الرجوع إلى الخطوة {i + 1}</button>
                        ))}
                    </div>
                ) : mismatch ? (
                    <div className="amw-warn" role="status">
                        <span>تنبيه: عدد الأهداف ({goals.h} – {goals.a}) لا يطابق النتيجة.</span>
                        <button type="button" className="amw-btn amw-small" onClick={() => goTo(2)}>مراجعة الأحداث</button>
                    </div>
                ) : (
                    <p style={{ fontSize: 14, color: '#7fd8a4' }}>كل شيء جاهز. سيُحفظ التقرير والأحداث دفعة واحدة.</p>
                )}
            </section>
        </div>
    );
}
