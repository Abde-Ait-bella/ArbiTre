<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Stade;
use Illuminate\Http\Request;

class StadeController extends Controller
{
    public function index()
    {
        return $this->scopeOwned(Stade::with('ville'))->get();
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'nom' => 'required|string|max:255',
            'ville_id' => 'required|integer|exists:villes,id',
        ]);

        $stade = new Stade();
        $stade->nom = $request->nom;
        $stade->ville_id = $request->ville_id;
        $stade->user_id = $this->ownerId($request);
        $stade->save();

        return [
            "status" => true,
            "data" => $stade
        ];
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $stade = $this->findOwnedOrFail(Stade::class, $id);
        $stade->update($this->updatableData($request));
        return [
            "status" => true,
            "data" => $stade
        ];
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $this->findOwnedOrFail(Stade::class, $id)->delete();
        return ["status" => true];
    }
}
