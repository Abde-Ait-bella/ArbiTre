import { useParams } from 'react-router-dom';
import AddMatchWizard from '../../Rapport/AddRapport/wizard/AddMatchWizard';

// Modification d'un match : même assistant en 4 étapes que l'ajout, rempli depuis le serveur.
function UpdateMatche() {
    const { id } = useParams();
    // key : repartir d'un état propre si on passe d'un match à un autre
    return <AddMatchWizard key={id} matchId={id} />;
}

export default UpdateMatche;
