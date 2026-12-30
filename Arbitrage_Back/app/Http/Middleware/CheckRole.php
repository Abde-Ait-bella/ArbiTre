<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    /**
     * Autorise la requête seulement si l'utilisateur a l'un des rôles donnés.
     * Usage : ->middleware('role:super_admin')
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = auth()->user();

        if (!$user || !in_array($user->role, $roles, true)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Accès réservé aux administrateurs',
            ], 403);
        }

        return $next($request);
    }
}
