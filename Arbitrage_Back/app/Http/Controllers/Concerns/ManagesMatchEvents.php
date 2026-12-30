<?php

namespace App\Http\Controllers\Concerns;

use Illuminate\Support\Facades\DB;

/**
 * Logique commune aux événements d'un match (buts, changements, avertissements, penalties).
 * À utiliser dans un contrôleur qui hérite de App\Http\Controllers\Controller.
 */
trait ManagesMatchEvents
{
    /**
     * Liste des événements, limitée aux matchs de l'utilisateur (sauf super_admin).
     */
    protected function eventsIndex(string $modelClass, array $with = [])
    {
        $query = $modelClass::with($with);

        if (!$this->isSuperAdmin()) {
            $query->whereHas('matche', fn ($q) => $q->where('user_id', auth()->id()));
        }

        return $query->get();
    }

    /**
     * Crée une liste d'événements après avoir vérifié que chaque match appartient à l'utilisateur.
     * $afterEach est appelé pour chaque élément créé (ex : enregistrer le joueur).
     */
    protected function eventsStore(string $modelClass, array $items, ?callable $afterEach = null): array
    {
        $authorized = [];
        foreach ($items as $item) {
            $matcheId = $item['matche_id'] ?? null;
            abort_if(!$matcheId, 422, 'matche_id est obligatoire');
            if (!isset($authorized[$matcheId])) {
                $this->authorizeMatche($matcheId);
                $authorized[$matcheId] = true;
            }
        }

        DB::transaction(function () use ($modelClass, $items, $afterEach) {
            foreach ($items as $item) {
                $modelClass::create($item);
                if ($afterEach) {
                    $afterEach($item);
                }
            }
        });

        return $items;
    }

    /**
     * Synchronise les événements d'un match : supprime ceux absents de la liste,
     * met à jour ceux qui ont un id (uniquement dans ce match) et crée les autres.
     */
    protected function eventsSync(string $modelClass, $matcheId, array $items, ?callable $afterEach = null): array
    {
        $this->authorizeMatche($matcheId);

        $ids = collect($items)->pluck('id')->filter()->values();

        DB::transaction(function () use ($modelClass, $matcheId, $items, $ids, $afterEach) {
            $modelClass::where('matche_id', $matcheId)->whereNotIn('id', $ids)->delete();

            foreach ($items as $item) {
                $item['matche_id'] = $matcheId;

                $existing = isset($item['id'])
                    ? $modelClass::where('matche_id', $matcheId)->find($item['id'])
                    : null;

                if ($existing) {
                    $existing->update($item);
                } else {
                    unset($item['id']);
                    $modelClass::create($item);
                }

                if ($afterEach) {
                    $afterEach($item);
                }
            }
        });

        return $items;
    }

    /**
     * Supprime un événement si son match appartient à l'utilisateur.
     */
    protected function eventsDestroy(string $modelClass, $id): array
    {
        $event = $modelClass::findOrFail($id);
        $this->authorizeMatche($event->matche_id);
        $event->delete();

        return ["status" => true];
    }
}
