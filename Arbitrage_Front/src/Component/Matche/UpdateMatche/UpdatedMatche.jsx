import FlashRedirect from '../../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function UpdatedMatche() {
    return <FlashRedirect to="/dashboard/rapport" message="تم حفظ التعديلات بنجاح" />;
}
