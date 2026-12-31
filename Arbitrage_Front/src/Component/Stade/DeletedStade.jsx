import FlashRedirect from '../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function DeletedStade() {
    return <FlashRedirect to="/dashboard/composants/stades" message="تم الحذف بنجاح" />;
}
