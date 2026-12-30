import FlashRedirect from '../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function UpdatedClub() {
    return <FlashRedirect to="/dashboard/composants/clubs" message="تم حفظ التعديلات بنجاح" />;
}
