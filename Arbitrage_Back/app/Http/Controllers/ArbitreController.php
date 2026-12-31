<?php

namespace App\Http\Controllers;

use App\Models\Arbitre;
use Illuminate\Http\Request;

class ArbitreController extends Controller
{
    public function index()
    {
        return $this->scopeOwned(Arbitre::with('ville'))->get();
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'nom' => 'required|string|max:255',
            'prenom' => 'required|string|max:255',
            'type' => 'required',
            'ville_id' => 'required|integer|exists:villes,id'
        ]);

        $userId = $this->ownerId($request);

        // Vérifier si l'arbitre existe déjà
        $existingArbitre = Arbitre::where('nom', strtoupper($request->nom))
            ->where('prenom', strtoupper($request->prenom))
            ->where('user_id', $userId)
            ->first();

        if ($existingArbitre) {
            return response()->json([
                'message' => 'Cet arbitre existe déjà'
            ], 409);
        }

        $arbitre = Arbitre::create([
            'nom' => strtoupper($request->nom),
            'prenom' => strtoupper($request->prenom),
            'type' => $request->type,
            'ville_id' => $request->ville_id,
            'user_id' => $userId
        ]);

        return response()->json($arbitre, 201);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $arbitre = $this->findOwnedOrFail(Arbitre::class, $id);
        $arbitre->update($this->updatableData($request));
        return [
            "status" => true,
            "data" => $arbitre
        ];
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $this->findOwnedOrFail(Arbitre::class, $id)->delete();
        return ["status" => true];
    }
}
