import FlashRedirect from '../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function AddedClub() {
    return <FlashRedirect to="/dashboard/composants/clubs" message="تمت الإضافة بنجاح" />;
}
