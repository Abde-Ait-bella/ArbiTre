import FlashRedirect from '../Utils/FlashRedirect';

// Notification puis retour direct à la liste (plus de page intermédiaire)
export default function DeletedVille() {
    return <FlashRedirect to="/dashboard/composants/villes" message="تم الحذف بنجاح" />;
}
