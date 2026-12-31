<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Club;
use Illuminate\Http\Request;

class ClubController extends Controller
{
    public function index()
    {
        return $this->scopeOwned(Club::with('stade', 'stade.Ville'))->get();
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
        $club = Club::create($data);

        return [
            "status" => true,
            "data" => $club
        ];
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $club = $this->findOwnedOrFail(Club::class, $id);
        $club->update($this->updatableData($request));
        return [
            "status" => true,
            "data" => $club
        ];
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $this->findOwnedOrFail(Club::class, $id)->delete();
        return ["status" => true];
    }
}
