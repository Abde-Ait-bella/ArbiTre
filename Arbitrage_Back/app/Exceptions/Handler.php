<?php

namespace App\Exceptions;

use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Illuminate\Database\QueryException;
use Throwable;

class Handler extends ExceptionHandler
{
    /**
     * The list of the inputs that are never flashed to the session on validation exceptions.
     *
     * @var array<int, string>
     */
    protected $dontFlash = [
        'current_password',
        'password',
        'password_confirmation',
    ];

    /**
     * Register the exception handling callbacks for the application.
     */
    public function register(): void
    {
        $this->reportable(function (Throwable $e) {
            //
        });

        // Suppression refusée car l'élément est encore utilisé (clé étrangère RESTRICT)
        $this->renderable(function (QueryException $e, $request) {
            if (($e->errorInfo[1] ?? null) === 1451) {
                return response()->json([
                    'status' => false,
                    'message' => 'Impossible de supprimer cet élément : il est utilisé dans un ou plusieurs matchs.',
                ], 409);
            }
        });
    }
}
