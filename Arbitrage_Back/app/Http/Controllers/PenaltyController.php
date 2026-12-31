<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ManagesMatchEvents;
use App\Http\Controllers\Controller;
use App\Models\Penalty;
use Illuminate\Http\Request;

class PenaltyController extends Controller
{
    use ManagesMatchEvents;

    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        return $this->eventsIndex(Penalty::class);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        return response()->json([
            "status" => true,
            "data" => $this->eventsStore(Penalty::class, $request->all()),
            "user" => auth()->id(),
        ]);
    }

    /**
     * Update the specified resource in storage.
     * $id = identifiant du match.
     */
    public function update(Request $request, string $id)
    {
        return response()->json([
            "status" => true,
            "data" => $this->eventsSync(Penalty::class, $id, $request->all()),
            "user" => auth()->id(),
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        return $this->eventsDestroy(Penalty::class, $id);
    }
}
