<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ManagesMatchEvents;
use App\Http\Controllers\Controller;
use App\Models\Changement;
use Illuminate\Http\Request;

class ChangementController extends Controller
{
    use ManagesMatchEvents;

    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        return $this->eventsIndex(Changement::class);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        return [
            "status" => true,
            "data" => $this->eventsStore(Changement::class, $request->all()),
        ];
    }

    /**
     * Update the specified resource in storage.
     * $id = identifiant du match.
     */
    public function update(Request $request, string $id)
    {
        return [
            "status" => true,
            "data" => $this->eventsSync(Changement::class, $id, $request->all()),
        ];
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        return $this->eventsDestroy(Changement::class, $id);
    }
}
