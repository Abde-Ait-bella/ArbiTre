<?php

namespace App\Http\Controllers;

use App\Models\Delegue;
use Illuminate\Http\Request;

class DelegueController extends Controller
{
    public function index()
    {
        return $this->scopeOwned(Delegue::with('Ville'))->get();
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'nom' => 'required|string|max:255',
            'prenom' => 'required|string|max:255',
            'ville_id' => 'required|integer|exists:villes,id',
        ]);

        $userId = $this->ownerId($request);

        // Vérifier si le délégué existe déjà
        $existingDelegue = Delegue::where('nom', strtoupper($request->nom))
            ->where('prenom', strtoupper($request->prenom))
            ->where('user_id', $userId)
            ->first();

        if ($existingDelegue) {
            return response()->json([
                'message' => 'Ce délégué existe déjà'
            ], 409);
        }

        $delegue = Delegue::create([
            'nom' => strtoupper($request->nom),
            'prenom' => strtoupper($request->prenom),
            'ville_id' => $request->ville_id,
            'user_id' => $userId
        ]);

        return response()->json($delegue, 201);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $delegue = $this->findOwnedOrFail(Delegue::class, $id);
        $delegue->update($this->updatableData($request));
        return [
            "status" => true,
            "data" => $delegue
        ];
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $this->findOwnedOrFail(Delegue::class, $id)->delete();
        return ["status" => true];
    }
}
