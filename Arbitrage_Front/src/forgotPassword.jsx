import { React, useEffect, useState } from "react";
import "./style/ux.css";
import { axiosClinet } from "./Api/axios";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Logo from "./Component/Utils/Logo";
import { email_pattern } from "./Component/Utils/passwordRule";

function ForgotPassword() {

    const [values, setValues] = useState({
        email: ''
    });
    const [searchParams] = useSearchParams();
    const [email, setEmail] = useState();
    const [responce, setResponce] = useState();

    useEffect(() => {
        if (window.localStorage.getItem('AUTHENTICATED')) {
            navigate('/dashboard/home')
        }
        setEmail(searchParams.get('email'))
    }, [])

    const [errors, setErrors] = useState();
    const [errorBack, setErrorBack] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    // Valide les valeurs passées, pas l'état précédent du formulaire
    const Validation = (values) => {
        const errors = {}
        if (!values.email.trim()) {
            errors.email = "ادخل البريد الالكتروني";
        } else if (!email_pattern.test(values.email.trim())) {
            errors.email = "البريد الالكتروني غير صحيح";
        }
        return errors;
    }

    const handelCHange = (e) => {
        const newValues = { ...values, [e.target.name]: e.target.value };
        setValues(newValues);
        if (errors?.email) setErrors(Validation(newValues));
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorBack('')
        setResponce('')

        const formErrors = Validation(values);
        setErrors(formErrors);
        if (Object.keys(formErrors).length === 0) {
            setLoading(true)
            await axiosClinet.post('/sendPasswordResetLink', { email: values.email.trim() }).then(
                (response) => {
                    setLoading(false);
                    setResponce(response.data.data)
                }
            ).catch(({ response }) => {
                setErrorBack(response?.status === 429
                    ? "محاولات كثيرة، يرجى الانتظار دقيقة ثم المحاولة مرة أخرى."
                    : response?.data?.errors?.email?.[0] || response?.data?.error || "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.")
                setLoading(false)
            })
        }
    }

    return (
        <>
            <div>

                {/* <!-- Sign In Start --> */}
                <form action="" onSubmit={handleSubmit} noValidate>
                    <div className="container-fluid">
                        <div className="row h-100 align-items-center justify-content-center" style={{ minHeight: '100vh' }}>
                            <div className="col-md-5">
                                <div className="p-4 mx-3 my-4 rounded bg-secondary p-sm-5">
                                    {responce && <div class="p-3 mb-4 bg-success text-white text-center rounded">{responce}</div>}
                                    {errorBack && <div dir="rtl" class="p-3 mb-4 bg-danger text-white text-center rounded">{errorBack}</div>}
                                    <div className="mb-4 d-flex align-items-center justify-content-center">
                                        <a href="/" className="">
                                            <Logo variant="red" size="large" className="text-primary" />
                                        </a>
                                    </div>
                                    <div className="mb-3 form-floating">
                                        <input type="email" dir="ltr" name="email" className="form-control" id="floatingInput" placeholder="name@example.com" value={values.email} autoComplete="email" autoFocus onChange={handelCHange} />
                                        <label for="floatingInput">البريد الالكتروني</label>
                                    </div>
                                    {errors?.email && <p className="text-danger me-3">{errors?.email}</p>}
                                    <button type="submit" className="py-3 mb-4 ux-btn-primary w-100" style={{ height: 52 }} disabled={loading}>إرســـــــــال
                                        {loading ? (
                                            <div className="spinner-border spinner-border-sm me-3 fs-2" role="status">
                                                <span className="sr-only">Loading...</span>
                                            </div>) : ''}
                                    </button>
                                    <p className="mb-0 text-center fw-bold" >العودة الى صفحة <a href="/login">تسجيل الدخول</a></p>
                                </div>
                            </div>
                        </div>
                    </div>
                </form>
                {/* <!-- Sign In End --> */}
            </div>
        </>
    )
}
export default ForgotPassword;