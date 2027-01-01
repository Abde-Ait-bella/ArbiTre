<?php

namespace App\Http\Controllers;


use Illuminate\Http\Request;

use App\Models\Matche;
use App\Models\Arbitre;
use App\Models\Club;
use App\Models\Category;
use App\Models\Avertissement;
use App\Models\Changement;
use App\Models\But;
use App\Models\Penalty;
use PDF; // Using TCPDF facade
use App\Libraries\CustomTcpdf;

class ReportController extends Controller
{
    /**
     * Generate detailed PDF report for a match
     * 
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function generatePDF($id)
    {

        // Fetch match data
        $rapport = $this->authorizeMatche($id);

        // Événements du match (filtrés en base, pas après un ::all())
        $avertissements = Avertissement::where('matche_id', $id)->get();
        $changements = Changement::where('matche_id', $id)->get();
        $buts = But::where('matche_id', $id)->get();
        $penalties = Penalty::where('matche_id', $id)->get();

        // Seules les références utilisées par ce match : la vue cherche dans ces
        // collections, et charger toutes les tables ralentissait le rapport à
        // mesure que la base grandit (les données de tous les utilisateurs).
        $arbitres = Arbitre::whereIn('id', array_filter([
            $rapport->arbitre_c_id, $rapport->arbitre_a1_id, $rapport->arbitre_a2_id, $rapport->arbitre_4_id,
        ]))->get();
        $clubs = Club::whereIn('id', collect([$rapport->club_id_1, $rapport->club_id_2])
            ->merge($avertissements->pluck('club_id'))
            ->merge($changements->pluck('club_id'))
            ->merge($buts->pluck('club_id'))
            ->merge($penalties->pluck('club_id'))
            ->filter()->unique()->values())->get();
        $categories = Category::where('id', $rapport->categorie_id)->get();

        // Process data as before
        $avertissementsG = $avertissements->where('type', 'G');
        $avertissementsR = $avertissements->where('type', 'R');
        $changementsClub1 = $changements->where('club_id', $rapport->club_id_1);
        $changementsClub2 = $changements->where('club_id', $rapport->club_id_2);
        $butsClub1 = $buts->where('club_id', $rapport->club_id_1);
        $butsClub2 = $buts->where('club_id', $rapport->club_id_2);

        // Calculate balancing values
        $restCH = $changementsClub1->count() - $changementsClub2->count();
        $restBUT = $butsClub1->count() - $butsClub2->count();
        $restCH1 = 0;
        $restCH2 = 0;
        $restBUT1 = 0;
        $restBUT2 = 0;


        if ($changementsClub1->count() > $changementsClub2->count()) {
            $restCH2 = abs($restCH);
        } elseif ($changementsClub1->count() < $changementsClub2->count()) {
            $restCH1 = abs($restCH);
        }

        if ($butsClub1->count() > $butsClub2->count()) {
            $restBUT2 = abs($restBUT);
        } elseif ($butsClub1->count() < $butsClub2->count()) {
            $restBUT1 = abs($restBUT);
        }

        $skipSignature = $butsClub1->count() >= 5 || $butsClub2->count() >= 5 || $changementsClub1->count() >= 5 || $changementsClub2->count() >= 5;
        $skipPinalties = $avertissements->count() >= 12;

        $b1 = $butsClub1->count();
        $b2 = $butsClub2->count();
        $c1 = $changementsClub1->count();
        $c2 = $changementsClub2->count();

        $skipButs = ($b1 + $c1 > 15) || ($b2 + $c2 > 15) || ($b1 + $c2 > 15) || ($b2 + $c1 > 15);

        // Prepare view data
        $data = [
            'rapport' => $rapport,
            'arbitres' => $arbitres,
            'clubs' => $clubs,
            'categories' => $categories,
            'avertissementsG' => $avertissementsG,
            'avertissementsR' => $avertissementsR,
            'changementsClub1' => $changementsClub1,
            'changementsClub2' => $changementsClub2,
            'butsClub1' => $butsClub1,
            'butsClub2' => $butsClub2,
            'penalties' => $penalties,
            'restCH1' => $restCH1,
            'restCH2' => $restCH2,
            'restBUT1' => $restBUT1,
            'restBUT2' => $restBUT2,
            'skipSignature' => $skipSignature,
            'skipPinalties' => $skipPinalties,
            'skipButs' => $skipButs,
            'butsCount' => $buts->count(),
        ];

        // ===== ENHANCED TCPDF CONFIGURATION =====

        // Use custom TCPDF class for header
        $pdf = new CustomTcpdf('L', 'mm', 'LEGAL', true, 'UTF-8', false);
        // Récupérer les noms des clubs
        $club1Name = $clubs->where('id', $rapport->club_id_1)->first()->nom ?? 'Club 1';
        $club2Name = $clubs->where('id', $rapport->club_id_2)->first()->nom ?? 'Club 2';

        // Modifier le titre pour inclure les noms des clubs
        $pdf->SetTitle("تقرير الحكم - {$club1Name} ضد {$club2Name}");
        $pdf->SetAuthor('ArbiTre System');
        $pdf->SetSubject('Match Report');
        $pdf->setRTL(true);
        $pdf->SetFontSubsetting(true);
        $pdf->setPrintHeader(true); // Enable custom header
        $pdf->setPrintFooter(false);
        $pdf->SetMargins(5, CustomTcpdf::CONTENT_TOP, 5);
        // Marge basse de 5 mm : la ligne de signature tient sur la page 1 quand il reste la place
        $pdf->SetAutoPageBreak(true, 5);

        $fontPath = public_path('fonts/tcpdf/Amiri-Regular.ttf');
        if (!file_exists($fontPath)) {
            abort(500, "Police du rapport introuvable : $fontPath");
        }
        $fontname = \TCPDF_FONTS::addTTFfont(
            $fontPath,
            'TrueTypeUnicode',
            '',
            96,
        );
        $pdf->SetFont($fontname, '', 12);
        $pdf->setCellHeightRatio(1.25);
        $pdf->setImageScale(1.53);
        $pdf->setJPEGQuality(100);
        $pdf->SetCellPadding(1);
        $pdf->AddPage('L', 'LEGAL');
        $data['fontname'] = $fontname;
        $html = view('Rapport.Rapport', $data)->render();
        $pdf->writeHTML($html, true, false, true, false, '');
        // Récupérer les abréviations des clubs
        $club1Abbr = $clubs->where('id', $rapport->club_id_1)->first()->abbr ?? 'C1';
        $club2Abbr = $clubs->where('id', $rapport->club_id_2)->first()->abbr ?? 'C2';

        // Créer le nom de fichier avec les abréviations des clubs
        $filename = "rapport_arbitre_{$club1Abbr}_vs_{$club2Abbr}_{$rapport->date}.pdf";

        // CHANGEMENT: Utiliser '' au lieu de $filename dans Output() avec 'S'
        $pdfContent = $pdf->Output('', 'S'); // Récupérer le contenu PDF

        // Utiliser le $filename dans les headers de la response
        return response($pdfContent)
            ->header('Content-Type', 'application/pdf')
            ->header('Content-Disposition', 'inline; filename="' . $filename . '"')
            ->header('Cache-Control', 'no-cache, no-store, must-revalidate')
            ->header('Pragma', 'no-cache')
            ->header('Expires', '0');
    }
}