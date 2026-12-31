import FlashRedirect from '../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function AddedJoueur() {
    return <FlashRedirect to="/dashboard/composants/joueur" message="تمت الإضافة بنجاح" />;
}
