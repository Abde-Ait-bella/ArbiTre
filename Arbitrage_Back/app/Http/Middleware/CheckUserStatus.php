<?php

namespace App\Http\Middleware;

use Closure;

class CheckUserStatus
{
    /**
     * Méthodes HTTP en lecture seule : un compte « pending » peut les utiliser
     * (mode limité), mais il ne peut rien enregistrer, modifier ni supprimer.
     */
    private const READ_ONLY_METHODS = ['GET', 'HEAD', 'OPTIONS'];

    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure  $next
     * @param  string  $status  Statut requis (par défaut 'accepted')
     * @return mixed
     */
    public function handle($request, Closure $next, $status = 'accepted')
    {
        if (!auth()->check()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Utilisateur non authentifié'
            ], 401);
        }

        $user = auth()->user();

        if ($user->status === $status) {
            return $next($request);
        }

        // Mode limité : en attente de validation, l'utilisateur consulte mais n'écrit pas
        if ($status === 'accepted' && $user->status === 'pending' && in_array($request->method(), self::READ_ONLY_METHODS, true)) {
            return $next($request);
        }

        $messages = [
            'pending' => 'حسابك قيد المراجعة، لا يمكنك حفظ أي تغيير حتى يتم قبوله',
            'rejected' => 'تم رفض حسابك',
        ];

        return response()->json([
            'status' => 'error',
            'message' => $messages[$user->status] ?? 'Votre compte est ' . $user->status,
            'user_status' => $user->status,
            'required_status' => $status,
            'read_only' => $user->status === 'pending',
        ], 403);
    }
}
