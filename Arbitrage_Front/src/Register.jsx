import React, { useState } from "react"
import { Link, useNavigate } from "react-router-dom";
import "./style/ux.css";
import { axiosClinet } from "./Api/axios";
import { AuthUser } from "./AuthContext";
import Logo from "./Component/Utils/Logo";
import { showInfoToast } from "./Component/Utils/ToastProvider";

import { PASSWORD_RULE, email_pattern, passwordError, confirmationError, backendFieldErrors } from "./Component/Utils/passwordRule";

// Valide les valeurs passées, pas l'état précédent du formulaire
const validate = (values) => {
    const errors = {};

    if (!values.name.trim()) {
        errors.name = "ادخل الاسم";
    } else if (/^\d+$/.test(values.name.trim())) {
        errors.name = "الاسم غير صحيح";
    }

    if (!values.email.trim()) {
        errors.email = "ادخل البريد الالكتروني";
    } else if (!email_pattern.test(values.email.trim())) {
        errors.email = "البريد الالكتروني غير صحيح";
    }

    const password = passwordError(values.password);
    if (password) errors.password = password;

    const confirmation = confirmationError(values.password, values.password_confirmation);
    if (confirmation) errors.password_confirmation = confirmation;

    return errors;
};

function Register() {
    const [values, setValues] = useState({
        name: '',
        email: '',
        password: '',
        password_confirmation: ''
    });

    const [visible, setVisible] = useState(false);
    const [errors, setErrors] = useState({});
    const [errorBack, setErrorBack] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { userDataLogin } = AuthUser();

    const handelCHange = (e) => {
        const newValues = { ...values, [e.target.name]: e.target.value };
        setValues(newValues);
        // Une erreur déjà affichée est recalculée dès que l'utilisateur corrige
        if (Object.keys(errors).length > 0) {
            const next = validate(newValues);
            setErrors((prev) => Object.fromEntries(Object.keys(prev).filter((k) => next[k]).map((k) => [k, next[k]])));
        }
    }

    const togglePassword = () => {
        setVisible((visible) => !visible)
    }
    const inputType = visible ? "text" : "password"
    const iconType = visible ? "fa-regular fa-eye" : "fa-regular fa-eye-slash"

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorBack("");

        const formErrors = validate(values);
        setErrors(formErrors);
        if (Object.keys(formErrors).length > 0) return;

        setLoading(true);
        try {
            const { status, data } = await axiosClinet.post('/register', {
                ...values,
                name: values.name.trim(),
                email: values.email.trim(),
            });

            if (status === 200) {
                localStorage.setItem('token', data.authorisation.token);
                localStorage.setItem('AUTHENTICATED', true);
                userDataLogin(data.user);

                // Le compte est « pending » : il entre dans le dashboard en mode limité
                showInfoToast("تم إنشاء حسابك! يمكنك تصفح المنصة الآن، وستُفتح الإضافة بعد قبول المشرف لحسابك.");
                navigate('/dashboard/home');
            }
        } catch (error) {
            const response = error.response;
            if (response?.status === 422 && response.data?.errors) {
                // Erreurs du backend affichées sous chaque champ
                setErrors(backendFieldErrors(response));
            } else if (response?.status === 429) {
                setErrorBack("محاولات كثيرة، يرجى الانتظار دقيقة ثم المحاولة مرة أخرى.");
            } else if (error.message === "Network Error") {
                setErrorBack("تعذر الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت الخاص بك.");
            } else {
                setErrorBack("حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.");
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
                        <div className="col-md-5">
                            <form className="px-5 py-4 mx-3 my-4 rounded bg-secondary" onSubmit={handleSubmit} noValidate>
                                {errorBack && <div dir="rtl" className="p-3 mb-4 text-white text-center rounded bg-danger">{errorBack}</div>}
                                <div className="mb-4 d-flex align-items-center justify-content-between">
                                    <p className="pt-2 m-0 fs-3 fw-bold">إنشاء حساب</p>
                                    <Link to="/">
                                        <Logo variant="red" size="medium" className="text-primary" />
                                    </Link>
                                </div>

                                <div className="mb-3 form-floating">
                                    <input type="text" className={`form-control ${errors.name ? 'is-invalid' : ''}`} id="registerName" placeholder="jhondoe" name="name"
                                        value={values.name} autoComplete="name" autoFocus onChange={handelCHange} />
                                    <label style={{ right: "0" }} htmlFor="registerName">الاسم الشخصي</label>
                                </div>
                                {fieldError('name')}

                                <div className="mb-3 form-floating">
                                    <input type="email" className={`form-control ${errors.email ? 'is-invalid' : ''}`} dir="ltr" id="registerEmail" placeholder="name@example.com" name="email"
                                        value={values.email} autoComplete="email" onChange={handelCHange} />
                                    <label style={{ right: "0" }} htmlFor="registerEmail">البريد الالكتروني</label>
                                </div>
                                {fieldError('email')}

                                <div className="mb-3 form-floating position-relative">
                                    <input type={inputType} name="password" dir="ltr" className={`form-control ${errors.password ? 'is-invalid' : ''}`} id="registerPassword" placeholder="password"
                                        value={values.password} autoComplete="new-password" onChange={handelCHange} style={{ paddingLeft: '3rem' }} />
                                    <label style={{ right: "0" }} htmlFor="registerPassword">الرمز السري</label>
                                    <button type="button" onClick={togglePassword} aria-label={visible ? 'إخفاء الرمز السري' : 'إظهار الرمز السري'}
                                        style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 0, color: '#a3a8bd', padding: 8, zIndex: 5 }}>
                                        <i className={iconType} aria-hidden="true"></i>
                                    </button>
                                </div>
                                {errors.password ? fieldError('password') : <p className="ux-auth-hint">{PASSWORD_RULE}</p>}

                                <div className="mb-3 form-floating">
                                    <input type={inputType} dir="ltr" name="password_confirmation" className={`form-control ${errors.password_confirmation ? 'is-invalid' : ''}`} id="registerPasswordConfirmation" placeholder="password"
                                        value={values.password_confirmation} autoComplete="new-password" onChange={handelCHange} />
                                    <label style={{ right: "0" }} htmlFor="registerPasswordConfirmation">تأكيد الرمز السري</label>
                                </div>
                                {fieldError('password_confirmation')}

                                <button type="submit" className="py-3 mt-2 mb-4 ux-btn-primary w-100" style={{ height: 52 }} disabled={loading}>
                                    {loading ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب'}
                                    {loading && (
                                        <div className="spinner-border spinner-border-sm me-3" role="status">
                                            <span className="sr-only">Loading...</span>
                                        </div>
                                    )}
                                </button>
                                <p className="mb-0 text-center fw-bold">لديك حساب ؟ <a href="/login">تسجيل الدخول</a></p>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}

export default Register;
