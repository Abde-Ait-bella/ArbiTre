import FlashRedirect from '../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function UpdatedDelegue() {
    return <FlashRedirect to="/dashboard/composants/delegue" message="تم حفظ التعديلات بنجاح" />;
}
