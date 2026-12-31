import React, { useState } from "react";
import { axiosClinet } from "../Api/axios";
import { AuthUser } from "../AuthContext";
import { PASSWORD_RULE, passwordError, backendFieldErrors } from "./Utils/passwordRule";
import "../style/ux.css";

const EMPTY_PASSWORD = { old_password: '', new_password: '' };

// Valident les valeurs passées, pas l'état précédent du formulaire
const validateName = (name) => {
    if (!name.trim()) return { name: "ادخل الاسم" };
    if (/^\d+$/.test(name.trim())) return { name: "الاسم غير صحيح" };
    return {};
};

const validatePassword = (values) => {
    const errors = {};
    // Mot de passe actuel : seulement non vide (il peut dater d'avant la règle actuelle)
    if (!values.old_password) errors.old_password = "ادخل الرمز السري الحالي";
    const error = passwordError(values.new_password);
    if (error) errors.new_password = error;
    else if (values.new_password === values.old_password) errors.new_password = "الرمز السري الجديد يجب أن يختلف عن الحالي";
    return errors;
};

const Settings = () => {
    const { user, updateUserData } = AuthUser();

    const [name, setName] = useState(user?.name || '');
    const [password, setPassword] = useState(EMPTY_PASSWORD);
    const [errors, setErrors] = useState({});
    const [success, setSuccess] = useState({});
    const [errorsBack, setErrorsBack] = useState({});
    const [loading, setLoading] = useState(false);
    const [visible, setVisible] = useState(false);

    const resetMessages = () => { setErrors({}); setSuccess({}); setErrorsBack({}); };

    const handelCHangeName = (e) => {
        setName(e.target.value);
        if (errors.name) setErrors(validateName(e.target.value));
    }

    const handelCHangePassword = (e) => {
        const newValues = { ...password, [e.target.name]: e.target.value };
        setPassword(newValues);
        // Une erreur affichée disparaît dès que le champ est corrigé
        if (errors.old_password || errors.new_password) {
            const next = validatePassword(newValues);
            setErrors((prev) => Object.fromEntries(Object.keys(prev).filter((k) => next[k]).map((k) => [k, next[k]])));
        }
    }

    const backError = (response, fallback) =>
        response?.status === 403 && response?.data?.read_only ? response.data.message : (response?.data?.message || fallback);

    const submitName = async (e) => {
        e.preventDefault();
        resetMessages();
        const formErrors = validateName(name);
        setErrors(formErrors);
        if (Object.keys(formErrors).length > 0) return;

        setLoading(true);
        try {
            const response = await axiosClinet.post('change_name', { name: name.trim() });
            setSuccess({ name: response?.data?.message });
            updateUserData({ name: name.trim() });
        } catch ({ response }) {
            if (response?.status === 422) setErrors(backendFieldErrors(response));
            else setErrorsBack({ name: backError(response, 'لم يتم تغيير الإسم، حدث خطأ ما') });
        } finally {
            setLoading(false);
        }
    }

    const submitPassword = async (e) => {
        e.preventDefault();
        resetMessages();
        const formErrors = validatePassword(password);
        setErrors(formErrors);
        if (Object.keys(formErrors).length > 0) return;

        setLoading(true);
        try {
            const response = await axiosClinet.post('change_password', password);
            setSuccess({ password: response?.data?.message });
            setPassword(EMPTY_PASSWORD);
        } catch ({ response }) {
            if (response?.status === 422) setErrors(backendFieldErrors(response));
            else setErrorsBack({ password: backError(response, 'لم يتم تغيير الرمز السري، حدث خطأ ما') });
        } finally {
            setLoading(false);
        }
    }

    const inputType = visible ? "text" : "password"
    const iconType = visible ? "fa-regular fa-eye" : "fa-regular fa-eye-slash"

    const spinner = loading && (
        <div className="spinner-border spinner-border-sm me-3" role="status">
            <span className="sr-only">Loading...</span>
        </div>
    );

  return (
    <div className='p-4 mx-4 mt-4 rounded bg-secondary'>
        <ul className="mb-3 nav nav-pills" id="pills-tab" role="tablist">
            <li className="nav-item" role="presentation">
                <button className="nav-link active btn-link" id="home-tab" data-bs-toggle="tab" data-bs-target="#name" type="button"
                role="tab" aria-controls="home" aria-selected="true" onClick={resetMessages}>تغيير الإسم</button>
            </li>
            <li className="nav-item" role="presentation">
                <button className="nav-link btn-link" id="contact-tab" data-bs-toggle="tab" data-bs-target="#password" type="button"
                role="tab" aria-controls="profile" aria-selected="false" onClick={resetMessages}>تغيير الرمز السري</button>
            </li>
        </ul>
            <div className="tab-content" id="pills-tabContent">
                <div className="tab-pane fade show active" id="name" role="tabpanel" aria-labelledby="pills-name-tab">
                <div className="my-4 d-flex justify-content-center">
                        <div className="text-center col-md-6">
                            <div className="p-4 pt-5 rounded bg-secondary h-100">
                            {success.name && <div className="p-3 mb-4 text-white text-center rounded bg-success">{success.name}</div>}
                            {errorsBack.name && <div className="p-3 mb-4 text-white text-center rounded bg-danger">{errorsBack.name}</div>}
                                <p className="mb-4 text-white fs-2 fw-bold">تغيير الإسم</p>
                                <form onSubmit={submitName} noValidate>
                                    <div className="mt-4 mb-4 row mt-lg-5">
                                        <div className="col-12">
                                            <input type="text" value={name} name="name" className={`form-control ${errors.name ? 'is-invalid' : ''}`} id="settingsName"
                                                autoComplete="name" onChange={handelCHangeName} placeholder="الإسم" aria-label="الإسم" />
                                        </div>
                                    </div>
                                    {errors.name && <p className="mb-0 text-center text-danger">{errors.name}</p>}
                                    <div className="mt-5">
                                        <button type="submit" className="px-5 ux-btn-primary" disabled={loading}>تعديــل{spinner}</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="tab-pane fade" id="password" role="tabpanel" aria-labelledby="pills-password-tab">
                    <div className="my-4 d-flex justify-content-center">
                        <div className="text-center col-md-6">
                            <div className="p-4 pt-5 rounded bg-secondary h-100">
                                {success.password && <div className="p-3 mb-4 text-white text-center rounded bg-success">{success.password}</div>}
                                {errorsBack.password && <div className="p-3 mb-4 text-white text-center rounded bg-danger">{errorsBack.password}</div>}
                                <p className="mb-4 text-white fs-2 fw-bold">تغيير الرمز السري</p>
                                <form onSubmit={submitPassword} noValidate>
                                    {/* Champ caché pour que le gestionnaire de mots de passe associe le compte */}
                                    <input type="email" name="username" value={user?.email || ''} autoComplete="username" readOnly hidden />
                                    <div className="mt-4 mb-4 row mt-lg-5 d-flex align-items-center justify-content-between">
                                        <div className="col-lg-11 col-10">
                                            <input type={inputType} dir="ltr" name="old_password" value={password.old_password} onChange={handelCHangePassword}
                                                className={`form-control ${errors.old_password ? 'is-invalid' : ''}`} id="settingsOldPassword"
                                                autoComplete="current-password" placeholder="الرمز السري الحالي" aria-label="الرمز السري الحالي" />
                                        </div>
                                        <div className="col-lg-1 pe-lg-0 col-2">
                                            <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'إخفاء الرمز السري' : 'إظهار الرمز السري'}
                                                style={{ background: 'none', border: 0, color: '#a3a8bd', padding: 8 }}>
                                                <i className={iconType} aria-hidden="true"></i>
                                            </button>
                                        </div>
                                    </div>
                                    {errors.old_password && <p className="text-center text-danger me-3">{errors.old_password}</p>}
                                    <div className="mb-3 row d-flex justify-content-center">
                                        <div className="col-md-12">
                                            <input type={inputType} dir="ltr" name="new_password" value={password.new_password} onChange={handelCHangePassword}
                                                className={`form-control ${errors.new_password ? 'is-invalid' : ''}`} id="settingsNewPassword"
                                                autoComplete="new-password" placeholder="الرمز السري الجديد" aria-label="الرمز السري الجديد" />
                                        </div>
                                    </div>
                                    {errors.new_password
                                        ? <p className="text-center text-danger me-3">{errors.new_password}</p>
                                        : <p className="text-center ux-auth-hint">{PASSWORD_RULE}</p>}
                                    <div className="mt-5">
                                        <button type="submit" className="px-5 ux-btn-primary" disabled={loading}>تعديــل{spinner}</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
    </div>
  )
}

export default Settings
