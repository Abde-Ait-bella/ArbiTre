// État, validation et construction des requêtes de l'assistant d'ajout de match.

export const STEPS = [
    { title: 'المباراة', sub: 'الفرق، التاريخ، الملعب' },
    { title: 'الطاقم التحكيمي', sub: 'الحكام والمراقب' },
    { title: 'النتيجة والأحداث', sub: 'الأهداف، البطاقات، التبديلات' },
    { title: 'التقرير والمراجعة', sub: 'ملاحظات ومراجعة نهائية' },
];

export const OFFICIALS = [
    { field: 'arbitre_c_id', ville: 'centre_ville', label: 'الحكم', list: 'centres', required: true },
    { field: 'arbitre_a1_id', ville: 'assistant_1_ville', label: 'الحكم المساعد 1', list: 'assistants', required: true },
    { field: 'arbitre_a2_id', ville: 'assistant_2_ville', label: 'الحكم المساعد 2', list: 'assistants', required: true },
    { field: 'delegue_id', ville: 'delegue_ville', label: 'المراقب', list: 'delegues', required: true },
    { field: 'arbitre_4_id', ville: 'arbitre_4_ville', label: 'الحكم الرابع', list: 'arbitres', required: false },
];

export const EVENT_KINDS = {
    goal: { label: 'هدف', bg: '#ffffff', fg: '#14151d' },
    yellow: { label: 'إنذار', bg: '#f5c518', fg: '#1a1406' },
    red: { label: 'طرد', bg: '#e5484d', fg: '#ffffff' },
    sub: { label: 'تبديل', bg: '#173049', fg: '#9fd3ff' },
};

export const emptyForm = () => ({
    match: { club_id_1: '', club_id_2: '', date: '', temps: '', saison_id: '', competition_id: '', categorie_id: '', stade_id: '', ville_id: '' },
    officials: { arbitre_c_id: '', centre_ville: '', arbitre_a1_id: '', assistant_1_ville: '', arbitre_a2_id: '', assistant_2_ville: '', delegue_id: '', delegue_ville: '', arbitre_4_id: '', arbitre_4_ville: '' },
    score: { h: 0, a: 0 },
    events: [],
    penalties: { enabled: false, h: [0, 0, 0, 0, 0], a: [0, 0, 0, 0, 0] }, // 0 vide, 1 marqué, 2 raté
    rapport_supp: '',
});

let uid = Date.now();
export const newEvent = (kind) => ({ uid: ++uid, id: null, kind, minute: '', side: 'h', numero: '', nom: '', licence: '', cause: '', out: '', in: '' });

const blank = (v) => v === '' || v == null;
const isMinute = (v) => /^\d{1,3}(\+\d{1,2})?$/.test(String(v).trim()) && parseInt(v, 10) >= 1 && parseInt(v, 10) <= 130;

/** Erreurs d'une étape (0 à 3) : { chemin: message }. */
export function validateStep(step, form) {
    const e = {};
    const need = 'هذه الخانة إجبارية';
    if (step === 0) {
        const m = form.match;
        ['club_id_1', 'club_id_2', 'date', 'temps', 'saison_id', 'competition_id', 'categorie_id', 'stade_id', 'ville_id']
            .forEach((k) => { if (blank(m[k])) e[`match.${k}`] = need; });
        if (!blank(m.club_id_1) && String(m.club_id_1) === String(m.club_id_2)) e['match.club_id_2'] = 'اختر فريقاً مختلفاً عن الفريق المستقبِل';
    }
    if (step === 1) {
        const o = form.officials;
        OFFICIALS.forEach(({ field, ville, required }) => {
            if (required && blank(o[field])) e[`officials.${field}`] = need;
            if ((required || !blank(o[field])) && blank(o[ville])) e[`officials.${ville}`] = 'حدد مدينة الحكم';
        });
        const picked = ['arbitre_c_id', 'arbitre_a1_id', 'arbitre_a2_id', 'arbitre_4_id'].map((k) => o[k]).filter((v) => !blank(v)).map(String);
        if (new Set(picked).size !== picked.length) e['officials.dup'] = 'لا يمكن اختيار نفس الحكم في مهمتين';
    }
    if (step === 2) {
        form.events.forEach((ev) => {
            const p = `events.${ev.uid}`;
            if (!isMinute(ev.minute)) e[`${p}.minute`] = 'دقيقة غير صحيحة';
            if (ev.kind === 'goal') {
                if (blank(ev.numero)) e[`${p}.numero`] = need;
                if (blank(ev.nom)) e[`${p}.nom`] = need;
            } else if (ev.kind === 'sub') {
                if (blank(ev.out)) e[`${p}.out`] = need;
                if (blank(ev.in)) e[`${p}.in`] = need;
            } else {
                // Carton : toutes les colonnes de la table avertissemets sont obligatoires
                ['numero', 'nom', 'licence', 'cause'].forEach((k) => { if (blank(String(ev[k]).trim())) e[`${p}.${k}`] = need; });
            }
        });
    }
    return e;
}

export const goalsBySide = (events) => ({
    h: events.filter((ev) => ev.kind === 'goal' && ev.side === 'h').length,
    a: events.filter((ev) => ev.kind === 'goal' && ev.side === 'a').length,
});

export const sortByMinute = (events) => [...events].sort((x, y) => (parseInt(x.minute, 10) || 999) - (parseInt(y.minute, 10) || 999));

const cleanId = (v) => (typeof v === 'string' && /^\d+$/.test(v) ? parseInt(v, 10) : v);

/** Données du match pour POST /matche. */
export function matchPayload(form) {
    const data = { ...form.match, ...form.officials };
    Object.keys(data).forEach((k) => { data[k] = cleanId(data[k]); });
    if (blank(data.arbitre_4_id)) { delete data.arbitre_4_id; delete data.arbitre_4_ville; }
    data.result_club_1 = String(form.score.h);
    data.result_club_2 = String(form.score.a);
    data.rapport_supp = form.rapport_supp.trim() || null;
    return data;
}

const hhmm = (t) => (t ? String(t).slice(0, 5) : '');
const idOrBlank = (v) => (v == null ? '' : v);

/** Formulaire rempli à partir d'un match enregistré et de ses événements (mode modification). */
export function formFromServer(m, { buts = [], averts = [], changements = [], penalties = [] }) {
    const side = (clubId) => (String(clubId) === String(m.club_id_1) ? 'h' : 'a');
    const base = (kind, x) => ({ ...newEvent(kind), id: x.id, minute: idOrBlank(x.minute), side: side(x.club_id) });
    const events = sortByMinute([
        ...buts.map((b) => ({ ...base('goal', b), numero: idOrBlank(b.joueur_numero), nom: b.joueur_nom || '' })),
        ...averts.map((a) => ({
            ...base(a.type === 'R' ? 'red' : 'yellow', a),
            numero: idOrBlank(a.joueur_numero), nom: a.nom || '', licence: a.joueur_numero_licence || '', cause: a.cause || '',
        })),
        ...changements.map((c) => ({ ...base('sub', c), out: idOrBlank(c.joueur_num_sort), in: idOrBlank(c.joueur_num_entr) })),
    ].map((ev) => ({ ...ev, minute: String(ev.minute), numero: String(ev.numero ?? ''), out: String(ev.out ?? ''), in: String(ev.in ?? '') })));
    const rounds = Math.max(5, ...penalties.map((p) => parseInt(p.opportunity, 10) || 0));
    const shots = { h: Array(rounds).fill(0), a: Array(rounds).fill(0) };
    penalties.forEach((p) => {
        const i = (parseInt(p.opportunity, 10) || 1) - 1;
        shots[side(p.club_id)][i] = parseInt(p.result, 10) === 1 ? 1 : 2;
    });
    const f = emptyForm();
    Object.keys(f.match).forEach((k) => { f.match[k] = idOrBlank(m[k]); });
    Object.keys(f.officials).forEach((k) => { f.officials[k] = idOrBlank(m[k]); });
    f.match.temps = hhmm(m.temps);
    f.match.date = m.date ? String(m.date).slice(0, 10) : '';
    f.score = { h: parseInt(m.result_club_1, 10) || 0, a: parseInt(m.result_club_2, 10) || 0 };
    f.events = events;
    f.penalties = { enabled: penalties.length > 0, ...shots };
    f.rapport_supp = m.rapport_supp || '';
    return f;
}

/**
 * Requêtes des événements, une fois l'id du match et des équipes connus.
 * sync = true (modification) : on envoie toujours les 4 listes, même vides, avec l'id des
 * événements existants ; le serveur supprime ceux qui ne sont plus dans la liste.
 */
export function eventPayloads(form, matcheId, clubIds, sync = false) {
    const club = (side) => (side === 'h' ? clubIds.h : clubIds.a);
    const base = (ev) => ({ ...(sync && ev.id ? { id: ev.id } : {}), matche_id: matcheId, club_id: club(ev.side), minute: String(ev.minute).trim() });
    const evs = sortByMinute(form.events);
    const buts = evs.filter((ev) => ev.kind === 'goal')
        .map((ev) => ({ ...base(ev), joueur_numero: parseInt(ev.numero, 10), joueur_nom: ev.nom.trim() }));
    const averts = evs.filter((ev) => ev.kind === 'yellow' || ev.kind === 'red')
        .map((ev) => ({
            ...base(ev), type: ev.kind === 'yellow' ? 'G' : 'R',
            joueur_numero: parseInt(ev.numero, 10), nom: ev.nom.trim(),
            joueur_numero_licence: ev.licence.trim(), cause: ev.cause.trim(),
        }));
    const changements = evs.filter((ev) => ev.kind === 'sub')
        .map((ev) => ({ ...base(ev), joueur_num_sort: String(ev.out), joueur_num_entr: String(ev.in) }));
    const penalties = [];
    if (form.penalties.enabled && form.score.h === form.score.a) {
        ['h', 'a'].forEach((side) => form.penalties[side].forEach((v, i) => {
            if (v) penalties.push({ matche_id: matcheId, club_id: club(side), opportunity: i + 1, result: v === 1 ? 1 : 0 });
        }));
    }
    return [['/but', buts], ['/avertissement', averts], ['/changement', changements], ['/penalty', penalties]]
        .filter(([, items]) => sync || items.length > 0);
}

export const penaltyScore = (shots) => shots.filter((v) => v === 1).length;
