<?php

namespace App\Http\Controllers;

use App\Models\Matche;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Validation\ValidatesRequests;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller as BaseController;

class Controller extends BaseController
{
    use AuthorizesRequests, ValidatesRequests;

    protected function isSuperAdmin(): bool
    {
        return auth()->user()?->role === 'super_admin';
    }

    /**
     * Restreint une requête aux enregistrements de l'utilisateur connecté
     * et aux enregistrements "par défaut" (user_id NULL). Le super_admin voit tout.
     */
    protected function scopeOwned(Builder $query, bool $includeDefaults = true): Builder
    {
        if ($this->isSuperAdmin()) {
            return $query;
        }

        return $query->where(function ($q) use ($includeDefaults) {
            $q->where('user_id', auth()->id());
            if ($includeDefaults) {
                $q->orWhereNull('user_id');
            }
        });
    }

    /**
     * Récupère un enregistrement modifiable par l'utilisateur connecté :
     * 404 s'il n'existe pas, 403 s'il appartient à quelqu'un d'autre (ou s'il
     * s'agit d'une donnée par défaut et que l'utilisateur n'est pas super_admin).
     */
    protected function findOwnedOrFail(string $modelClass, $id): Model
    {
        $model = $modelClass::findOrFail($id);

        if (!$this->isSuperAdmin() && (int) $model->user_id !== (int) auth()->id()) {
            abort(403, 'Action non autorisée sur cet élément');
        }

        return $model;
    }

    /**
     * Vérifie que le match appartient à l'utilisateur connecté.
     */
    protected function authorizeMatche($matcheId): Matche
    {
        return $this->findOwnedOrFail(Matche::class, $matcheId);
    }

    /**
     * user_id à enregistrer : toujours l'utilisateur connecté, sauf pour le
     * super_admin qui peut créer pour un autre utilisateur ou une donnée par défaut.
     */
    protected function ownerId(Request $request)
    {
        if ($this->isSuperAdmin() && $request->exists('user_id')) {
            return $request->input('user_id');
        }

        return auth()->id();
    }

    /**
     * Données de mise à jour sans le champ user_id (on ne change pas de propriétaire).
     */
    protected function updatableData(Request $request): array
    {
        $data = $request->all();
        if (!$this->isSuperAdmin()) {
            unset($data['user_id']);
        }

        return $data;
    }
}
