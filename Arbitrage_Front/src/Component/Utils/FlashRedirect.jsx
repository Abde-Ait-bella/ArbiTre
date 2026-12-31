import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { toast } from 'react-toastify';

/**
 * Remplace les anciennes pages « تمت الاضافة بنجاح » : affiche une notification
 * puis renvoie tout de suite à la liste, sans clic supplémentaire.
 */
export default function FlashRedirect({ to, message }) {
    useEffect(() => {
        // toastId : une seule notification même si l'effet est rejoué (StrictMode)
        toast.success(message, { toastId: `flash-${message}`, autoClose: 3500 });
    }, [message]);
    return <Navigate to={to} replace />;
}
