<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ManagesMatchEvents;
use App\Http\Controllers\Controller;
use App\Models\But;
use App\Models\Joueur;
use Illuminate\Http\Request;

class ButsController extends Controller
{
    use ManagesMatchEvents;

    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        return $this->eventsIndex(But::class);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $buts = $this->eventsStore(But::class, $request->all(), fn ($but) => $this->saveJoueur($but, false));

        return [
            "status" => true,
            "data" => $buts,
        ];
    }

    /**
     * Update the specified resource in storage.
     * $id = identifiant du match.
     */
    public function update(Request $request, string $id)
    {
        $buts = $this->eventsSync(But::class, $id, $request->all(), fn ($but) => $this->saveJoueur($but, true));

        return [
            "status" => true,
            "data" => $buts
        ];
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        return $this->eventsDestroy(But::class, $id);
    }

    /**
     * Ajoute (ou met à jour) le joueur de l'utilisateur à partir de son nom.
     */
    private function saveJoueur(array $but, bool $updateExisting): void
    {
        if (!isset($but['joueur_nom']) || !is_string($but['joueur_nom'])) {
            return;
        }

        $userId = auth()->id();
        $joueur = Joueur::where('nom', $but['joueur_nom'])->where('user_id', $userId)->first();

        if ($joueur) {
            if ($updateExisting && isset($but['joueur_numero'])) {
                $joueur->joueur_numero = $but['joueur_numero'];
                $joueur->save();
            }
            return;
        }

        Joueur::create([
            'nom' => $but['joueur_nom'],
            'joueur_numero_licence' => null,
            'joueur_numero' => $but['joueur_numero'] ?? null,
            'user_id' => $userId,
        ]);
    }
}
