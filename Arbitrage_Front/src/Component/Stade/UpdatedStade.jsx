import FlashRedirect from '../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function UpdatedStade() {
    return <FlashRedirect to="/dashboard/composants/stades" message="تم حفظ التعديلات بنجاح" />;
}
