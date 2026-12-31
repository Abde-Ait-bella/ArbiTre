<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ManagesMatchEvents;
use App\Http\Controllers\Controller;
use App\Models\Avertissement;
use App\Models\Joueur;
use Illuminate\Http\Request;

class AvertissementCotroller extends Controller
{
    use ManagesMatchEvents;

    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        return $this->eventsIndex(Avertissement::class, ['matche']);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $avertissements = $this->eventsStore(Avertissement::class, $request->all(), fn ($a) => $this->saveJoueur($a, false));

        return response()->json([
            "status" => true,
            "data" => $avertissements,
            "user" => auth()->id(),
        ]);
    }

    /**
     * Update the specified resource in storage.
     * $id = identifiant du match.
     */
    public function update(Request $request, string $id)
    {
        $avertissements = $this->eventsSync(Avertissement::class, $id, $request->all(), fn ($a) => $this->saveJoueur($a, true));

        return response()->json([
            "status" => true,
            "data" => $avertissements,
            "user" => auth()->id(),
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        return $this->eventsDestroy(Avertissement::class, $id);
    }

    /**
     * Ajoute (ou met à jour) le joueur de l'utilisateur à partir de sa licence.
     */
    private function saveJoueur(array $avert, bool $updateExisting): void
    {
        if (empty($avert['joueur_numero_licence'])) {
            return;
        }

        $userId = auth()->id();
        $joueur = Joueur::where('joueur_numero_licence', $avert['joueur_numero_licence'])
            ->where('user_id', $userId)
            ->first();

        if ($joueur) {
            if ($updateExisting) {
                $joueur->nom = $avert['nom'] ?? $joueur->nom;
                $joueur->joueur_numero = $avert['joueur_numero'] ?? $joueur->joueur_numero;
                $joueur->save();
            }
            return;
        }

        Joueur::create([
            'nom' => $avert['nom'] ?? null,
            'joueur_numero_licence' => $avert['joueur_numero_licence'],
            'joueur_numero' => $avert['joueur_numero'] ?? null,
            'user_id' => $userId,
        ]);
    }
}
