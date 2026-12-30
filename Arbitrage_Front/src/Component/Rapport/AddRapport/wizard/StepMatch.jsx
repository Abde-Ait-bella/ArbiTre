import { Field, Picker } from './fields';

export function StepMatch({ form, refs, errors, setMatch }) {
    const m = form.match;
    const err = (k) => errors[`match.${k}`];
    const home = refs.clubs.find((c) => c.value === m.club_id_1);
    const stade = refs.stades.find((s) => s.value === m.stade_id);
    const autoStade = home?.stadeId && home.stadeId === m.stade_id;
    const autoVille = stade?.villeId && stade.villeId === m.ville_id;

    // Choisir l'équipe qui reçoit remplit son stade et la ville de ce stade.
    const pickHome = (value) => {
        const club = refs.clubs.find((c) => c.value === value);
        const patch = { club_id_1: value };
        if (club?.stadeId) {
            patch.stade_id = club.stadeId;
            const s = refs.stades.find((x) => x.value === club.stadeId);
            if (s?.villeId) patch.ville_id = s.villeId;
        }
        setMatch(patch);
    };
    const pickStade = (value) => {
        const s = refs.stades.find((x) => x.value === value);
        setMatch(s?.villeId ? { stade_id: value, ville_id: s.villeId } : { stade_id: value });
    };

    return (
        <section className="amw-card" aria-labelledby="amw-s1">
            <div>
                <h2 id="amw-s1">معلومات المباراة</h2>
                <p className="amw-muted">الحقول المعلّمة بـ <span className="amw-req">*</span> إجبارية.</p>
            </div>

            <div>
                <div className="amw-vs">
                    <Field label="الفريق المستقبِل" required error={err('club_id_1')} htmlFor="amw-club1">
                        <Picker inputId="amw-club1" options={refs.clubs} value={m.club_id_1} onChange={pickHome}
                            placeholder="ابحث عن فريق أو اكتب اسماً جديداً" createLabel="إضافة فريق" error={err('club_id_1')} />
                    </Field>
                    <span className="amw-vs-sep" aria-hidden="true">ضد</span>
                    <Field label="الفريق الزائر" required error={err('club_id_2')} htmlFor="amw-club2">
                        <Picker inputId="amw-club2" options={refs.clubs.filter((c) => c.value !== m.club_id_1)} value={m.club_id_2}
                            onChange={(v) => setMatch({ club_id_2: v })}
                            placeholder="ابحث عن فريق أو اكتب اسماً جديداً" createLabel="إضافة فريق" error={err('club_id_2')} />
                    </Field>
                </div>
                <p className="amw-hint" style={{ marginTop: 10 }}>
                    إن لم يكن الفريق موجوداً، اكتب اسمه ثم اختر «إضافة فريق». الملعب والمدينة يُملآن من بطاقة الفريق المستقبِل.
                </p>
            </div>

            <div className="amw-g2">
                <Field label="التاريخ" required error={err('date')} htmlFor="amw-date">
                    <input id="amw-date" type="date" className={`amw-input ${err('date') ? 'is-err' : ''}`}
                        value={m.date} onChange={(e) => setMatch({ date: e.target.value })} />
                </Field>
                <Field label="التوقيت" required error={err('temps')} htmlFor="amw-time">
                    <input id="amw-time" type="time" className={`amw-input ${err('temps') ? 'is-err' : ''}`}
                        value={m.temps} onChange={(e) => setMatch({ temps: e.target.value })} />
                </Field>
            </div>

            <div className="amw-g3">
                <Field label="الموسم الرياضي" required error={err('saison_id')} htmlFor="amw-saison">
                    <Picker inputId="amw-saison" creatable={false} options={refs.saisons} value={m.saison_id}
                        onChange={(v) => setMatch({ saison_id: v })} placeholder="اختر الموسم" error={err('saison_id')} />
                </Field>
                <Field label="المنافسة" required error={err('competition_id')} htmlFor="amw-comp">
                    <Picker inputId="amw-comp" creatable={false} options={refs.competitions} value={m.competition_id}
                        onChange={(v) => setMatch({ competition_id: v })} placeholder="اختر المنافسة" error={err('competition_id')} />
                </Field>
                <Field label="الفئة" required error={err('categorie_id')} htmlFor="amw-cat">
                    <Picker inputId="amw-cat" creatable={false} options={refs.categories} value={m.categorie_id}
                        onChange={(v) => setMatch({ categorie_id: v })} placeholder="اختر الفئة" error={err('categorie_id')} />
                </Field>
            </div>

            <div className="amw-g2">
                <Field label="الملعب" required error={err('stade_id')} hint={autoStade ? 'مُلئ تلقائياً من الفريق المستقبِل' : ''} hintOk htmlFor="amw-stade">
                    <Picker inputId="amw-stade" options={refs.stades} value={m.stade_id} onChange={pickStade}
                        placeholder="اختر أو أضف ملعباً" createLabel="إضافة ملعب" error={err('stade_id')} />
                </Field>
                <Field label="المدينة" required error={err('ville_id')} hint={autoVille ? 'مُلئت تلقائياً من الملعب' : ''} hintOk htmlFor="amw-ville">
                    <Picker inputId="amw-ville" options={refs.villes} value={m.ville_id} onChange={(v) => setMatch({ ville_id: v })}
                        placeholder="اختر أو أضف مدينة" createLabel="إضافة مدينة" error={err('ville_id')} />
                </Field>
            </div>
        </section>
    );
}
