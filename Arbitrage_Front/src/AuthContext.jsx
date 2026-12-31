import { createContext, useContext, useState, useEffect } from "react";
import { showErrorToast, showInfoToast, showSuccessToast, showAccessDeniedToast } from "./Component/Utils/ToastProvider";
import { axiosClinet } from "./Api/axios";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    
    const [user, setUser] = useState(
        () => {
            const savedUser = localStorage.getItem('user');
            return savedUser ? JSON.parse(savedUser) : null;
        }
    );
    
    // Vérifie le statut auprès du serveur et l'applique sans recharger la page.
    // Un compte « pending » reste dans le dashboard (lecture seule) ; seul un compte rejeté en sort.
    const checkUserStatus = async () => {
        if (!user || !localStorage.getItem('token')) return;
        try {
            const response = await axiosClinet.get('/user/status');
            const serverStatus = response.data?.user_status;
            if (!serverStatus || serverStatus === user.status) return;

            const updatedUser = { ...user, status: serverStatus };
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));

            if (serverStatus === 'accepted') {
                showSuccessToast("تم قبول حسابك! يمكنك الآن إضافة وحفظ مبارياتك.");
            }
        } catch (error) {
            // Les intercepteurs gèrent les erreurs 401 / 403
        }
    };

    // En attente : vérification toutes les 30 s pour débloquer le compte dès que l'admin accepte.
    // Sinon toutes les 5 min.
    useEffect(() => {
        if (!user) return;
        checkUserStatus();
        const delay = user.status === 'pending' ? 30 * 1000 : 5 * 60 * 1000;
        const statusCheckInterval = setInterval(checkUserStatus, delay);
        return () => clearInterval(statusCheckInterval);
    }, [user?.id, user?.status]);

    // Compte rejeté : pas d'accès au dashboard
    useEffect(() => {
        if (user?.status === 'rejected' && window.location.pathname.includes('/dashboard')) {
            localStorage.setItem('ACCESS_DENIED_STATUS', user.status);
            window.location.href = "/";
        }
    }, [user?.status]);

    const  [club_1, setClub_1] = useState(null);
    const  [club_2, setClub_2] = useState(null);
    const  [club_1_update, setClub_1_update] = useState(null);
    const  [club_2_update, setClub_2_update] = useState(null);

    const club_1_Option = (dataClub) => {
        setClub_1(dataClub)
    }

    const club_2_Option = (dataClub) => {
        setClub_2(dataClub)
    }

    const club_1_Option_update = (dataClub) => {
        setClub_1_update(dataClub)
    }

    const club_2_Option_update = (dataClub) => {
        setClub_2_update(dataClub)
    }

    const userDataLogin = (dataUser) => {
        setUser(dataUser)
        localStorage.setItem('user', JSON.stringify(dataUser));
    }

    const updateUserData = (updatedUserData) => {
        const updatedUser = { ...user, ...updatedUserData };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        return updatedUser;
    }

    const userDataLogout = () => {
        setUser(null)
        localStorage.removeItem('user');
        localStorage.removeItem('AUTHENTICATED');
        localStorage.removeItem('token');
        localStorage.removeItem('ACCESS_DENIED_STATUS');
        
        return true;
    }
    
    // Fonction pour gérer les erreurs 403 liées au statut utilisateur
    const handleStatusError = (error) => {
        if (error?.response?.status === 403 && error?.response?.data?.user_status) {
            // Utiliser notre notification personnalisée avec le bouton WhatsApp
            showAccessDeniedToast(error.response.data.user_status);
            return true;
        }
        return false;
    }

    return (
        <>
            <AuthContext.Provider value={{ 
                userDataLogin, 
                user, 
                userDataLogout, 
                updateUserData,
                club_1_Option, 
                club_2_Option, 
                club_1, 
                club_2, 
                club_1_Option_update, 
                club_2_Option_update, 
                club_1_update, 
                club_2_update,
                handleStatusError
            }}>
                {children}
            </AuthContext.Provider>
        </>
    )
}

export const AuthUser = () => {
    return useContext(AuthContext);
}