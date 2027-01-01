import { useState } from 'react';
import { axiosClinet } from '../../Api/axios';
import { toast } from 'react-toastify';

// Nom du fichier avec les clubs et la date, en arabe
const createPdfFileName = (homeClubName, awayClubName, matchDate) => {
    const homeClub = homeClubName || 'النادي الأول';
    const awayClub = awayClubName || 'النادي الثاني';
    const date = matchDate || 'no-date';

    return `تقرير الحكم - ${homeClub} ضد ${awayClub} - ${date}`;
};

// Télécharge le PDF. Le type octet-stream est voulu : avec application/pdf,
// Safari sur iPhone ouvre son lecteur PDF au lieu de télécharger le fichier
// et ignore l'attribut download.
const downloadBlob = (data, fileName) => {
    const blob = new Blob([data], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Laisser au navigateur le temps de lire le blob avant de libérer l'URL
    setTimeout(() => URL.revokeObjectURL(url), 60000);
};

export const usePdfPrinter = () => {
    const [isPdfLoading, setIsPdfLoading] = useState(false);

    const printPdf = async (matchId, homeClubName, awayClubName, matchDate) => {
        setIsPdfLoading(true);

        try {
            const response = await axiosClinet.get(`rapport/${matchId}`, {
                responseType: 'blob',
                headers: {
                    'Accept': 'application/pdf'
                }
            });

            if (response.data.size === 0) {
                console.error("Le PDF reçu est vide");
                toast.error("فشل في إنشاء تقرير PDF. حاول مرة أخرى.");
                return;
            }

            downloadBlob(response.data, createPdfFileName(homeClubName, awayClubName, matchDate));
        } catch (error) {
            console.error("Erreur lors de la récupération du PDF:", error);
            toast.error("فشل في إنشاء تقرير PDF. حاول مرة أخرى.");
        } finally {
            setIsPdfLoading(false);
        }
    };

    return { printPdf, isPdfLoading };
};
