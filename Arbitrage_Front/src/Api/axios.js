import axios from "axios";
import { showReadOnlyToast } from "../Component/Utils/ToastProvider";

const axiosClinet = axios.create({
    baseURL: process.env.NODE_ENV === 'development' ? import.meta.env.VITE_BACKEND_URL_DEV : import.meta.env.VITE_BACKEND_URL,
})

axiosClinet.interceptors.request.use(
    config => {
        let token = localStorage.getItem('token');
        if (token)
            config.headers.Authorization = `Bearer ${token}`;
        return config;
    }
);

// Met à jour le statut stocké. Seul un compte rejeté est renvoyé hors du dashboard :
// un compte « pending » reste dedans en mode limité (lecture seule).
const syncStoredStatus = (status) => {
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    if (!currentUser.id) return;

    if (currentUser.status !== status) {
        localStorage.setItem('user', JSON.stringify({ ...currentUser, status }));
    }

    if (status === 'rejected' && window.location.pathname.includes('/dashboard')) {
        localStorage.setItem('ACCESS_DENIED_STATUS', status);
        window.location.href = "/";
    }
};

axiosClinet.interceptors.response.use(
    function (response) {
        const user = response.data?.user;
        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        if (user && currentUser.id === user.id && currentUser.status !== user.status) {
            syncStoredStatus(user.status);
        }
        return response;
    },

    function (error) {
        if (error.response) {
            if (error.response.status === 401) {
                localStorage.removeItem('user');
                localStorage.removeItem('AUTHENTICATED');
                localStorage.removeItem('token');
                window.location.href = "/login";
            }

            const userStatus = error.response.data?.user_status;
            if (error.response.status === 403 && userStatus) {
                if (userStatus === 'pending') {
                    showReadOnlyToast();
                }
                syncStoredStatus(userStatus);
            }
        }

        return Promise.reject(error);
    }
);

export { axiosClinet };
