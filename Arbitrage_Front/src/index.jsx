import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
// Styles globaux importés avant par App.jsx (chargé en premier) : ils restent
// globaux et dans le même ordre, maintenant que App est chargé à la demande.
import './css/style.css'
import './css/bootstrap.min.css'
import './index.css'
import "./style/App.scss";
const App = lazy(() => import('./App'));
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import "./style/style.scss"
// Styles des pages publiques, globaux comme avant le chargement à la demande
import "./style/ux.css";
import "./style/Home.scss";
const Login = lazy(() => import('./Login'));
const Register = lazy(() => import('./Register'));
const ForgotPassword = lazy(() => import('./forgotPassword'));
const ResetPassword = lazy(() => import('./ResetPassword'));
import { AuthProvider } from './AuthContext';
const Home = lazy(() => import('./Home'));
import './index.css';
// import './style/main.css'
import { setupArabicLocale } from './i18n/primeReactLocale';

// Configurer la locale arabe pour PrimeReact
setupArabicLocale();

// Importer les styles PrimeReact
import "primereact/resources/themes/lara-dark-indigo/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import "primeflex/primeflex.css";

// Écran affiché pendant le téléchargement de la page demandée
const FullPageLoader = () => (
    <div className="bg-dark d-flex align-items-center justify-content-center" style={{ minHeight: '100vh' }}>
        <div className="spinner-border text-primary" style={{ width: '3rem', height: '3rem' }} role="status"><span className="sr-only">Loading...</span></div>
    </div>
);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
    <AuthProvider>
        <BrowserRouter>
            <Suspense fallback={<FullPageLoader />}>
            <Routes>
                <Route path='/password-reset/:token/:email' element={<ResetPassword />} />
                <Route path='/forgot-password' element={<ForgotPassword />} />
                <Route path='/register' element={<Register />} />
                <Route path='/login' element={<Login />} />
                <Route path='/dashboard/*' element={<App />} />
                <Route path='/' element={<Home />} />
            </Routes>
            </Suspense>
        </BrowserRouter>
    </AuthProvider>
);
