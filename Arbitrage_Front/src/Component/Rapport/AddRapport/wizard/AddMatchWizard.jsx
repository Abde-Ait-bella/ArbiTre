import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import '../../../../style/Rapport/AddMatchWizard.css';
import { axiosClinet } from '../../../../Api/axios';
import { AuthUser } from '../../../../AuthContext';
import { Icon } from './fields';
import { STEPS, emptyForm, validateStep, matchPayload, eventPayloads, formFromServer, sortByMinute } from './model';
import { StepMatch } from './StepMatch';
import { StepOfficials } from './StepOfficials';
import { StepEvents } from './StepEvents';
import { StepReview } from './StepReview';

const toastOpts = { position: 'top-left', autoClose: 5000, closeOnClick: true, pauseOnHover: true };
const upper = (s) => (s || '').toUpperCase();
const loadMessage = (e, fallback) => {
    if (e.response?.status === 429) return 'طلبات كثيرة في وقت قصير. انتظر دقيقة ثم أعد تحميل الصفحة.';
    if (e.response?.status === 403) return 'لا تملك صلاحية الوصول إلى هذه المباراة.';
    return fallback;
};

/** Charge les listes de référence et les met au format des listes déroulantes. */
function useReferenceData(user) {
    const [refs, setRefs] = useState(null);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        if (!user) return;
        const mine = (rows) => (rows || []).filter((r) => user.role === 'super_admin' || r.user_id == null || parseInt(r.user_id, 10) === parseInt(user.id, 10));
        const names = ['arbitre', 'delegue', 'club', 'stade', 'ville', 'saison', 'competition', 'category', 'joueur'];
        Promise.all(names.map((n) => axiosClinet.get(`/${n}`).then((r) => (Array.isArray(r.data) ? r.data : r.data?.data || []))))
            .then(([arbitres, delegues, clubs, stades, villes, saisons, competitions, categories, joueurs]) => {
                const person = (p) => ({ value: p.id, label: `${upper(p.nom)} ${upper(p.prenom)}`.trim(), villeId: p.ville_id ?? p.ville?.id ?? '' });
                const simple = (x) => ({ value: x.id, label: x.nom });
                const arb = mine(arbitres);
                setRefs({
                    centres: arb.filter((a) => a.type === 'centre').map(person),
                    assistants: arb.filter((a) => a.type === 'assistant').map(person),
                    arbitres: arb.map(person),
                    delegues: mine(delegues).map(person),
                    clubs: mine(clubs).map((c) => ({
                        value: c.id,
                        label: c.abbr && upper(c.abbr) !== upper(c.nom) ? `${c.nom} (${upper(c.abbr)})` : c.nom,
                        nom: c.nom, abbr: c.abbr, stadeId: c.stade_id ?? c.stade?.id ?? '',
                    })),
                    stades: mine(stades).map((s) => ({ ...simple(s), villeId: s.ville_id ?? s.ville?.id ?? '' })),
                    villes: mine(villes).map(simple),
                    saisons: saisons.map(simple),
                    competitions: competitions.map(simple),
                    categories: categories.map(simple),
                    joueurs: [...new Map(mine(joueurs).filter((j) => j.nom || j.joueur_nom)
                        .map((j) => [upper(j.nom || j.joueur_nom), { nom: j.nom || j.joueur_nom, numero: j.joueur_numero, licence: j.joueur_numero_licence }])).values()],
                });
            })
            .catch((e) => setFailed(loadMessage(e, 'تعذر تحميل القوائم. تحقق من الاتصال ثم أعد تحميل الصفحة.')));
    }, [user]);
    return { refs, failed };
}

const list = (r) => (Array.isArray(r.data) ? r.data : r.data?.data || []);

/**
 * Assistant d'ajout (sans matchId) ou de modification (avec matchId) d'un match.
 * En modification : pas de brouillon, le formulaire est rempli depuis le serveur.
 */
export default function AddMatchWizard({ matchId = null }) {
    const { user } = AuthUser();
    const navigate = useNavigate();
    const { refs, failed } = useReferenceData(user);
    const editing = matchId != null;
    const draftKey = user && !editing ? `amw-draft-${user.id}` : null;
    const [loaded, setLoaded] = useState(!editing);
    const [loadError, setLoadError] = useState('');
    const initialJson = useRef('');

    const [form, setForm] = useState(emptyForm);
    const [step, setStep] = useState(0);
    const [shown, setShown] = useState([false, false, false, false]); // erreurs visibles par étape
    const [saving, setSaving] = useState(false);
    const [draftSaved, setDraftSaved] = useState(false);
    const restored = useRef(false);
    const headRef = useRef(null);

    // Mode modification : charger le match et ses événements
    useEffect(() => {
        if (!editing || !user) return;
        const mid = String(matchId);
        Promise.all(['/matche', '/but', '/avertissement', '/changement', '/penalty'].map((u) => axiosClinet.get(u).then(list)))
            .then(([matches, buts, averts, changements, penalties]) => {
                const m = matches.find((x) => String(x.id) === mid);
                if (!m) { setLoadError('هذه المباراة غير موجودة أو لا تملك صلاحية تعديلها.'); return; }
                const of = (rows) => rows.filter((r) => String(r.matche_id) === mid);
                const f = formFromServer(m, { buts: of(buts), averts: of(averts), changements: of(changements), penalties: of(penalties) });
                initialJson.current = JSON.stringify(f);
                setForm(f);
                setLoaded(true);
            })
            .catch((e) => setLoadError(loadMessage(e, 'تعذر تحميل المباراة. أعد تحميل الصفحة.')));
    }, [editing, matchId, user]);

    // Prévenir avant de quitter la page avec des modifications non enregistrées
    const dirty = editing && loaded && JSON.stringify(form) !== initialJson.current;
    useEffect(() => {
        if (!dirty) return undefined;
        const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty]);

    // Reprise du brouillon enregistré dans ce navigateur
    useEffect(() => {
        if (!draftKey || restored.current) return;
        restored.current = true;
        try {
            const saved = JSON.parse(localStorage.getItem(draftKey) || 'null');
            if (saved?.form) {
                setForm({ ...emptyForm(), ...saved.form });
                setStep(saved.step || 0);
                setDraftSaved(true);
            }
        } catch { /* brouillon illisible : on repart de zéro */ }
    }, [draftKey]);

    // Sauvegarde automatique du brouillon
    useEffect(() => {
        if (!draftKey || !restored.current) return undefined;
        const t = setTimeout(() => {
            const isEmpty = JSON.stringify(form) === JSON.stringify(emptyForm());
            if (isEmpty) { localStorage.removeItem(draftKey); setDraftSaved(false); return; }
            localStorage.setItem(draftKey, JSON.stringify({ form, step }));
            setDraftSaved(true);
        }, 600);
        return () => clearTimeout(t);
    }, [form, step, draftKey]);

    const stepErrors = useMemo(() => STEPS.map((_, i) => validateStep(i, form)), [form]);
    const errors = shown[step] ? stepErrors[step] : {};

    const labelOf = (list, value) => (value === '' || !refs ? '' : refs[list].find((o) => o.value === value)?.label || String(value));
    const teams = useMemo(() => {
        const team = (value, fallback) => {
            const c = refs?.clubs.find((o) => o.value === value);
            const name = c ? c.nom : value || fallback;
            return { name, short: c?.abbr ? upper(c.abbr) : String(name).slice(0, 14) };
        };
        return { h: team(form.match.club_id_1, 'الفريق المستقبِل'), a: team(form.match.club_id_2, 'الفريق الزائر') };
    }, [form.match.club_id_1, form.match.club_id_2, refs]);

    const merge = (key) => (value) => setForm((f) => ({ ...f, [key]: { ...f[key], ...value } }));
    const put = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

    // En quittant l'étape des événements (index 2), on les range par minute, une seule
    // fois : pendant la saisie, l'ordre reste celui de l'ajout pour que la ligne en
    // cours ne change pas de place.
    const prevStep = useRef(step);
    useEffect(() => {
        if (prevStep.current === 2 && step !== 2) {
            setForm((f) => ({ ...f, events: sortByMinute(f.events) }));
        }
        prevStep.current = step;
    }, [step]);

    const goTo = (target) => {
        // On avance seulement si les étapes intermédiaires sont complètes
        for (let i = step; i < target; i++) {
            if (Object.keys(stepErrors[i]).length) {
                setShown((s) => s.map((v, k) => (k === i ? true : v)));
                setStep(i);
                toast.error('أكمل الخانات المعلّمة باللون الأحمر قبل المتابعة', toastOpts);
                return;
            }
        }
        setStep(target);
    };
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        headRef.current?.focus({ preventScroll: true });
    }, [step]);

    const resetDraft = () => {
        if (!window.confirm('هل تريد مسح كل ما أدخلته والبدء من جديد؟')) return;
        localStorage.removeItem(draftKey);
        setForm(emptyForm());
        setShown([false, false, false, false]);
        setStep(0);
        setDraftSaved(false);
    };

    const save = async () => {
        const firstInvalid = stepErrors.findIndex((e) => Object.keys(e).length);
        if (firstInvalid !== -1) {
            setShown([true, true, true, true]);
            setStep(firstInvalid);
            toast.error('بعض الخانات الإجبارية ناقصة', toastOpts);
            return;
        }
        setSaving(true);
        if (editing) { await saveEdit(); return; }
        let created;
        try {
            const res = await axiosClinet.post('/matche', matchPayload(form));
            created = res.data?.data;
        } catch (error) {
            setSaving(false);
            toast.error(error.response?.data?.message || 'حدث خطأ أثناء حفظ المباراة. لم يُحفظ أي شيء، حاول مرة أخرى.', toastOpts);
            return;
        }
        // Le serveur renvoie l'id du match et les id réels des équipes (même nouvellement créées)
        const requests = eventPayloads(form, created.id, { h: created.club_id_1, a: created.club_id_2 });
        const results = await Promise.allSettled(requests.map(([url, items]) => axiosClinet.post(url, items)));
        localStorage.removeItem(draftKey);
        setSaving(false);
        if (results.some((r) => r.status === 'rejected')) {
            toast.error('تم حفظ المباراة، لكن بعض الأحداث لم تُحفظ. أكملها في صفحة التعديل.', toastOpts);
            navigate(`/dashboard/updateMatche/${created.id}`);
            return;
        }
        navigate('/dashboard/addedRapport');
    };

    const saveEdit = async () => {
        let updated;
        try {
            const res = await axiosClinet.put(`/matche/${matchId}`, matchPayload(form));
            // En cas d'erreur, ce point d'accès répond 200 avec status: false
            if (res.data?.status === false) throw new Error(res.data.message);
            updated = res.data?.data;
        } catch (error) {
            setSaving(false);
            toast.error(error.response?.data?.message || 'حدث خطأ أثناء حفظ التعديلات. لم يتغير أي شيء، حاول مرة أخرى.', toastOpts);
            return;
        }
        const requests = eventPayloads(form, Number(matchId), { h: updated.club_id_1, a: updated.club_id_2 }, true);
        const results = await Promise.allSettled(requests.map(([url, items]) => axiosClinet.put(`${url}/${matchId}`, items)));
        setSaving(false);
        if (results.some((r) => r.status === 'rejected')) {
            // Réessayer est sans risque : la synchronisation remplace les listes du match
            toast.error('تم حفظ المباراة، لكن بعض الأحداث لم تُحفظ. اضغط «حفظ التعديلات» مرة أخرى.', toastOpts);
            return;
        }
        initialJson.current = JSON.stringify(form);
        navigate('/dashboard/updatedMatche');
    };

    if (loadError) {
        return <div className="amw"><div className="amw-wrap"><div className="amw-card"><p>{loadError}</p></div></div></div>;
    }
    if (failed) {
        return <div className="amw"><div className="amw-wrap"><div className="amw-card"><p>{failed}</p></div></div></div>;
    }

    return (
        <div className="amw">
            <div className="amw-wrap">
                <div className="amw-head">
                    <div>
                        <h1 ref={headRef} tabIndex={-1} style={{ outline: 'none' }}>{editing ? 'تعديل تقرير مباراة' : 'إضافة تقرير مباراة'}</h1>
                        <p className="amw-muted" style={{ fontSize: 15 }}>
                            {editing ? 'انقر على أي خطوة لتعديلها، ثم احفظ التعديلات.' : 'أربع خطوات قصيرة. يمكنك الرجوع لأي خطوة في أي وقت.'}
                        </p>
                    </div>
                    {dirty && <span className="amw-chip" style={{ background: '#3a2a10', color: '#ffd27a', borderColor: '#6b4d14' }}>تعديلات غير محفوظة</span>}
                    {draftSaved && (
                        <div className="amw-draft">
                            <span className="amw-chip">{Icon.check} مسودة محفوظة تلقائياً</span>
                            <button type="button" className="amw-link" onClick={resetDraft}>مسح المسودة</button>
                        </div>
                    )}
                </div>

                <ol className="amw-steps" aria-label="خطوات الإضافة">
                    {STEPS.map((s, i) => {
                        const done = i < step && !Object.keys(stepErrors[i]).length;
                        const bad = shown[i] && Object.keys(stepErrors[i]).length > 0 && i !== step;
                        return (
                            <li key={s.title}>
                                <button type="button" onClick={() => goTo(i)} aria-current={i === step ? 'step' : undefined}
                                    className={`amw-step ${i === step ? 'is-on' : ''} ${done ? 'is-done' : ''} ${bad ? 'has-err' : ''}`}>
                                    <span className="amw-dot">{bad ? '!' : done ? '✓' : i + 1}</span>
                                    <span><b>{s.title}</b><small>{s.sub}</small></span>
                                </button>
                            </li>
                        );
                    })}
                </ol>

                {!refs || !loaded ? (
                    <div className="amw-card amw-loading" role="status">
                        <span className="spinner-border spinner-border-sm" aria-hidden="true" /> جارٍ تحميل القوائم…
                    </div>
                ) : (
                    <>
                        {step === 0 && <StepMatch form={form} refs={refs} errors={errors} setMatch={merge('match')} />}
                        {step === 1 && <StepOfficials form={form} refs={refs} errors={errors} setOfficials={merge('officials')} />}
                        {step === 2 && (
                            <StepEvents form={form} teams={teams} errors={errors} joueurs={refs.joueurs}
                                setScore={put('score')} setEvents={put('events')} setPenalties={put('penalties')} />
                        )}
                        {step === 3 && (
                            <StepReview form={form} teams={teams} labelOf={labelOf} stepErrors={stepErrors}
                                goTo={goTo} setRapport={put('rapport_supp')} />
                        )}
                    </>
                )}

                <div className="amw-bar">
                    <span className="amw-muted" style={{ fontSize: 15 }}>الخطوة {step + 1} من 4 · {STEPS[step].title}</span>
                    <div className="amw-bar-actions">
                        {step > 0 && <button type="button" className="amw-sec" onClick={() => setStep(step - 1)}>السابق</button>}
                        {step < 3 && (
                            <button type="button" className={editing ? 'amw-sec' : 'amw-prim'} disabled={!refs || !loaded} onClick={() => goTo(step + 1)}>التالي</button>
                        )}
                        {/* En modification, on peut enregistrer depuis n'importe quelle étape */}
                        {(step === 3 || editing) && (
                            <button type="button" className="amw-prim" disabled={saving || !loaded} onClick={save}>
                                {saving && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
                                {saving ? 'جارٍ الحفظ…' : editing ? 'حفظ التعديلات' : 'حفظ التقرير'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
