import FlashRedirect from '../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function DeletedMatche() {
    return <FlashRedirect to="/dashboard/rapport" message="تم الحذف بنجاح" />;
}
