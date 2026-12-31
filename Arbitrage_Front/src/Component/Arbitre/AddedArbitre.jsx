import FlashRedirect from '../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function AddedArbitre() {
    return <FlashRedirect to="/dashboard/composants/arbitres" message="تمت الإضافة بنجاح" />;
}
