import { useState } from 'react';
import { Field, Picker, Icon } from './fields';
import { OFFICIALS } from './model';

export function StepOfficials({ form, refs, errors, setOfficials }) {
    const o = form.officials;
    // Rôles dont l'utilisateur a demandé à changer la ville à la main
    const [editVille, setEditVille] = useState({});

    const pick = (role, value) => {
        const person = refs[role.list].find((p) => p.value === value);
        // Personne existante : sa ville vient de sa fiche. Nouvelle personne : la ville reste à choisir.
        setOfficials({ [role.field]: value, [role.ville]: person?.villeId || (value ? o[role.ville] : '') });
        if (value && !person) setEditVille((s) => ({ ...s, [role.field]: true }));
    };

    return (
        <section className="amw-card" aria-labelledby="amw-s2">
            <div>
                <h2 id="amw-s2">الطاقم التحكيمي</h2>
                <p className="amw-muted">مدينة كل حكم تُملأ تلقائياً من ملفه. غيّرها فقط عند الحاجة.</p>
            </div>
            {errors['officials.dup'] && <p className="amw-error" role="alert">{errors['officials.dup']}</p>}
            <div className="amw-g2">
                {OFFICIALS.map((role) => {
                    const err = errors[`officials.${role.field}`];
                    const villeErr = errors[`officials.${role.ville}`];
                    const villeName = refs.villes.find((v) => v.value === o[role.ville])?.label || o[role.ville];
                    const showVillePicker = editVille[role.field] || villeErr || (o[role.field] && !o[role.ville]);
                    return (
                        <div key={role.field} className={`amw-sub ${err || villeErr ? 'has-err' : ''}`}>
                            <div className="amw-row">
                                <b style={{ fontSize: 15 }}>{role.label}</b>
                                <span className={`amw-pill ${role.required ? '' : 'opt'}`}>{role.required ? 'إجباري' : 'اختياري'}</span>
                            </div>
                            <Field label="الاسم الكامل" error={err} htmlFor={`amw-${role.field}`}>
                                <Picker inputId={`amw-${role.field}`} options={refs[role.list]} value={o[role.field]}
                                    onChange={(v) => pick(role, v)} placeholder="ابحث أو أضف اسماً جديداً"
                                    createLabel={role.field === 'delegue_id' ? 'إضافة مراقب' : 'إضافة حكم'} error={err} />
                            </Field>
                            {showVillePicker ? (
                                <Field label="المدينة" error={villeErr} htmlFor={`amw-${role.ville}`}>
                                    <Picker inputId={`amw-${role.ville}`} options={refs.villes} value={o[role.ville]}
                                        onChange={(v) => setOfficials({ [role.ville]: v })} placeholder="اختر أو أضف مدينة"
                                        createLabel="إضافة مدينة" error={villeErr} />
                                </Field>
                            ) : (
                                <div className="amw-ville">
                                    {Icon.pin}<span>{villeName || '—'}</span>
                                    {o[role.field] && (
                                        <button type="button" className="amw-link" style={{ color: '#f5b301', textDecoration: 'none', fontWeight: 600 }}
                                            onClick={() => setEditVille((s) => ({ ...s, [role.field]: true }))}>تغيير</button>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
