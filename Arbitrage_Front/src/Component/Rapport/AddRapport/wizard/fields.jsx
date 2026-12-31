import CreatableSelect from 'react-select/creatable';
import Select from 'react-select';

const selectStyles = (hasError) => ({
    control: (base, s) => ({
        ...base,
        minHeight: 46,
        background: '#14151d',
        borderRadius: 10,
        borderColor: hasError ? '#ff8b8e' : s.isFocused ? '#f5b301' : '#3a3f55',
        boxShadow: s.isFocused ? '0 0 0 3px rgba(245,179,1,.2)' : 'none',
        '&:hover': { borderColor: s.isFocused ? '#f5b301' : '#4a5070' },
    }),
    valueContainer: (base) => ({ ...base, padding: '0 10px' }),
    singleValue: (base) => ({ ...base, color: '#fff', fontSize: 16 }),
    input: (base) => ({ ...base, color: '#fff', fontSize: 16 }),
    placeholder: (base) => ({ ...base, color: '#8a90a6', fontSize: 15 }),
    menu: (base) => ({ ...base, background: '#1c1e2a', border: '1px solid #3a3f55', borderRadius: 10 }),
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    option: (base, s) => ({
        ...base,
        background: s.isSelected ? '#f5b301' : s.isFocused ? '#2c3042' : 'transparent',
        color: s.isSelected ? '#1a1406' : '#e8e9ef',
        textAlign: 'right',
        cursor: 'pointer',
    }),
    indicatorSeparator: () => ({ display: 'none' }),
    dropdownIndicator: (base) => ({ ...base, color: '#8a90a6' }),
    clearIndicator: (base) => ({ ...base, color: '#8a90a6' }),
    noOptionsMessage: (base) => ({ ...base, color: '#a3a8bd' }),
});

/** Champ avec libellé, astérisque, aide et message d'erreur. */
export function Field({ label, required, hint, hintOk, error, children, htmlFor }) {
    return (
        <div className="amw-field">
            <label className="amw-label" htmlFor={htmlFor}>
                {label} {required && <span className="amw-req">*</span>}
            </label>
            {children}
            {error ? <span className="amw-error" role="alert">{error}</span>
                : hint ? <span className={`amw-hint ${hintOk ? 'ok' : ''}`}>{hint}</span> : null}
        </div>
    );
}

/**
 * Liste déroulante avec recherche.
 * `value` est un id (nombre) d'une option existante, ou un texte libre pour une
 * nouvelle entrée : le serveur crée alors l'élément (équipe, arbitre, ville…).
 */
export function Picker({ inputId, options, value, onChange, creatable = true, placeholder, createLabel, error }) {
    const selected = value === '' || value == null
        ? null
        : options.find((o) => o.value === value) || { value, label: String(value) };
    const common = {
        inputId,
        options,
        value: selected,
        isClearable: true,
        placeholder: placeholder || 'ابحث…',
        onChange: (opt) => onChange(opt ? opt.value : ''),
        menuPortalTarget: document.body,
        styles: selectStyles(!!error),
        noOptionsMessage: () => 'لا توجد نتائج',
        'aria-invalid': !!error,
    };
    return creatable
        ? <CreatableSelect {...common}
            onCreateOption={(text) => onChange(text.trim())}
            formatCreateLabel={(text) => `${createLabel || 'إضافة'} : ${text}`} />
        : <Select {...common} />;
}

export const Icon = {
    check: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>,
    pin: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>,
    trash: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>,
    swap: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5fb7ff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 7h12l-3-3M17 17H5l3 3" /></svg>,
};
