import FlashRedirect from '../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function DeletedArbitre() {
    return <FlashRedirect to="/dashboard/composants/arbitres" message="تم الحذف بنجاح" />;
}
