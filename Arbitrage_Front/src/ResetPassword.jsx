import React, { useState } from "react"
import { Link, useParams } from "react-router-dom";
import "./style/ux.css";
import { axiosClinet } from "./Api/axios";
import Logo from "./Component/Utils/Logo";
import { PASSWORD_RULE, passwordError, confirmationError, backendFieldErrors } from "./Component/Utils/passwordRule";

// Valide les valeurs passées, pas l'état précédent du formulaire
const validate = (values) => {
    const errors = {};
    const password = passwordError(values.password);
    if (password) errors.password = password;
    const confirmation = confirmationError(values.password, values.password_confirmation);
    if (confirmation) errors.password_confirmation = confirmation;
    return errors;
};

function ResetPassword() {
    const [values, setValues] = useState({ password: '', password_confirmation: '' });
    const [visible, setVisible] = useState(false);
    const [errors, setErrors] = useState({});
    const [errorBack, setErrorBack] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');
    const { token, email } = useParams();

    const handelCHange = (e) => {
        const newValues = { ...values, [e.target.name]: e.target.value };
        setValues(newValues);
        // Une erreur affichée disparaît dès que le champ est corrigé
        if (Object.keys(errors).length > 0) {
            const next = validate(newValues);
            setErrors((prev) => Object.fromEntries(Object.keys(prev).filter((k) => next[k]).map((k) => [k, next[k]])));
        }
    }

    const inputType = visible ? "text" : "password"
    const iconType = visible ? "fa-regular fa-eye" : "fa-regular fa-eye-slash"

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus('');
        setErrorBack('');

        const formErrors = validate(values);
        setErrors(formErrors);
        if (Object.keys(formErrors).length > 0) return;

        setLoading(true);
        try {
            const response = await axiosClinet.post('/resetPassword', { ...values, email, resetToken: token });
            setStatus(response?.data?.data);
        } catch ({ response }) {
            if (response?.status === 422 && response.data?.errors) {
                setErrors(backendFieldErrors(response));
            } else if (response?.status === 429) {
                setErrorBack("محاولات كثيرة، يرجى الانتظار دقيقة ثم المحاولة مرة أخرى.");
            } else {
                // Lien invalide ou expiré
                setErrorBack(response?.data?.error || "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.");
            }
        } finally {
            setLoading(false);
        }
    }

    const fieldError = (name) => errors[name] && (
        <p className="ux-auth-error"><i className="fas fa-exclamation-circle ms-1" aria-hidden="true"></i>{errors[name]}</p>
    );

    return (
        <>
            <div className="p-0 container-fluid position-relative d-flex">
                <div className="container-fluid">
                    <div className="row h-100 align-items-center justify-content-center" style={{ minHeight: "100vh" }}>
                        <div className="col-12 col-sm-8 col-md-6 col-lg-5 col-xl-4">
                            <form className="p-4 mx-3 my-4 rounded bg-secondary p-sm-5" onSubmit={handleSubmit} noValidate>
                                {status && <div className="p-3 mb-4 text-white text-center rounded bg-success">{status}
                                    <p className="mb-0"> الان قم <Link className="text-warning" to="/login">بتسجيل الدخول</Link></p>
                                </div>}
                                {errorBack && <div dir="rtl" className="p-3 mb-4 text-white text-center rounded bg-danger">{errorBack}
                                    <p className="mb-0"><Link className="text-warning" to="/forgot-password">اطلب رابطا جديدا</Link></p>
                                </div>}
                                <div className="d-flex align-items-center justify-content-center mb-lg-4">
                                    <Link to="/">
                                        <Logo variant="red" size="large" className="text-primary" />
                                    </Link>
                                </div>

                                <div className="mb-3 form-floating position-relative">
                                    <input type={inputType} name="password" className={`form-control ${errors.password ? 'is-invalid' : ''}`} dir="ltr" id="resetPassword" placeholder="password"
                                        value={values.password} autoComplete="new-password" autoFocus onChange={handelCHange} style={{ paddingLeft: '3rem' }} />
                                    <label style={{ right: "0" }} htmlFor="resetPassword">الرمز السري الجديد</label>
                                    <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'إخفاء الرمز السري' : 'إظهار الرمز السري'}
                                        style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 0, color: '#a3a8bd', padding: 8, zIndex: 5 }}>
                                        <i className={iconType} aria-hidden="true"></i>
                                    </button>
                                </div>
                                {errors.password ? fieldError('password') : <p className="ux-auth-hint">{PASSWORD_RULE}</p>}

                                <div className="mb-3 form-floating">
                                    <input type={inputType} name="password_confirmation" className={`form-control ${errors.password_confirmation ? 'is-invalid' : ''}`} dir="ltr" id="resetPasswordConfirmation" placeholder="password"
                                        value={values.password_confirmation} autoComplete="new-password" onChange={handelCHange} />
                                    <label style={{ right: "0" }} htmlFor="resetPasswordConfirmation">تأكيد الرمز السري</label>
                                </div>
                                {fieldError('password_confirmation')}

                                <button type="submit" className="py-3 mt-2 mb-4 ux-btn-primary w-100" style={{ height: 52 }} disabled={loading}>
                                    {loading ? 'جاري الحفظ...' : 'حفظ الرمز السري'}
                                    {loading && (
                                        <div className="spinner-border spinner-border-sm me-3" role="status">
                                            <span className="sr-only">Loading...</span>
                                        </div>
                                    )}
                                </button>
                                <p className="mb-0 text-center fw-bold"><Link to="/login">تسجيل الدخول</Link></p>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}

export default ResetPassword;
