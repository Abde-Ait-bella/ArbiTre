<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Ville;
use Illuminate\Http\Request;

class VilleController extends Controller
{
    public function index()
    {
        return $this->scopeOwned(Ville::query())->get();
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'nom' => 'required|string|max:255',
        ]);

        $ville = new Ville;
        $ville->nom = $request->nom;
        $ville->user_id = $this->ownerId($request);
        $ville->save();

        return [
            "status" => true,
            "data" => $ville,
        ];
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $ville = $this->findOwnedOrFail(Ville::class, $id);
        $ville->update($this->updatableData($request));
        return [
            "status" => true,
            "data" => $ville
        ];
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $this->findOwnedOrFail(Ville::class, $id)->delete();
        return ["status" => true];
    }
}
