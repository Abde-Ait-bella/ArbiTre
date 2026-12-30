import FlashRedirect from '../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function UpdatedArbitre() {
    return <FlashRedirect to="/dashboard/composants/arbitres" message="تم حفظ التعديلات بنجاح" />;
}
