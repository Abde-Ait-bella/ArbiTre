import FlashRedirect from '../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function DeletedDelegue() {
    return <FlashRedirect to="/dashboard/composants/delegue" message="تم الحذف بنجاح" />;
}
