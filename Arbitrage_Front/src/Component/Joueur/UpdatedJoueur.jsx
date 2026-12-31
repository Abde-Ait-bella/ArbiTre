import FlashRedirect from '../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function UpdatedJoueur() {
    return <FlashRedirect to="/dashboard/composants/joueur" message="تم حفظ التعديلات بنجاح" />;
}
