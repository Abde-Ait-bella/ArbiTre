<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Joueur;
use Illuminate\Http\Request;

class JoueurController extends Controller
{
    public function index()
    {
        return $this->scopeOwned(Joueur::query())->get();
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'nom' => 'required|string|max:255',
        ]);

        $data = $request->all();
        $data['user_id'] = $this->ownerId($request);
        $joueur = Joueur::create($data);

        return [
            "status" => true,
            "data" => $joueur,
        ];
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $joueur = $this->findOwnedOrFail(Joueur::class, $id);
        $joueur->update($this->updatableData($request));
        return [
            "status" => true,
            "data" => $joueur
        ];
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $this->findOwnedOrFail(Joueur::class, $id)->delete();
        return ["status" => true];
    }
}
