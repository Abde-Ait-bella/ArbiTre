<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\Support\Providers\RouteServiceProvider as ServiceProvider;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;

class RouteServiceProvider extends ServiceProvider
{
    /**
     * The path to your application's "home" route.
     *
     * Typically, users are redirected here after authentication.
     *
     * @var string
     */
    public const HOME = '/dashboard';

    /**
     * Define your route model bindings, pattern filters, and other route configuration.
     */
    public function boot(): void
    {
        RateLimiter::for('api', function (Request $request) {
            // Une page du dashboard envoie jusqu'à ~15 requêtes (formulaire de match) :
            // à 60/min, naviguer vite suffisait à recevoir des 429 et à casser la page.
            return Limit::perMinute(300)->by($request->user()?->id ?: $request->ip());
        });

        // Login, inscription et réinitialisation : contre le brute force.
        // 5 essais/min pour un même email depuis une même IP, 20/min par IP au total.
        RateLimiter::for('auth', function (Request $request) {
            $email = strtolower(trim((string) $request->input('email')));
            return [
                Limit::perMinute(5)->by('auth:' . $request->ip() . '|' . $email),
                Limit::perMinute(20)->by('auth-ip:' . $request->ip()),
            ];
        });

        $this->routes(function () {
            Route::middleware('api')
                ->prefix('api')
                ->group(base_path('routes/api.php'));

            Route::middleware('web')
                ->group(base_path('routes/web.php'));
        });
    }
}
