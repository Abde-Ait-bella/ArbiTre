<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Mail\SendMailreset;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class PasswordResetRequestController extends Controller
{
    /** Durée de validité d'un lien de réinitialisation */
    public const TOKEN_TTL_MINUTES = 60;

    /**
     * Envoie le lien de réinitialisation.
     * La réponse est la même que l'email existe ou non, pour ne pas révéler
     * quels emails sont inscrits.
     */
    public function sendEmail(Request $request)
    {
        $request->validate(['email' => 'required|email'], [
            'email.required' => 'ادخل البريد الالكتروني',
            'email.email' => 'البريد الالكتروني غير صحيح',
        ]);

        $email = trim($request->email);
        if (User::where('email', $email)->exists()) {
            try {
                Mail::to($email)->send(new SendMailreset($this->createToken($email), $email));
            } catch (\Throwable $e) {
                Log::error('Envoi du lien de réinitialisation impossible : ' . $e->getMessage());
                return response()->json([
                    'error' => 'تعذر إرسال البريد الإلكتروني حاليا، يرجى المحاولة لاحقا',
                ], Response::HTTP_SERVICE_UNAVAILABLE);
            }
        }

        return response()->json([
            'data' => 'إذا كان هذا البريد مسجلا لدينا، فستصلك رسالة تحتوي على رابط إعادة تعيين الرمز السري (صالح لمدة ساعة). تفحص بريدك',
        ], Response::HTTP_OK);
    }

    /**
     * Crée un nouveau jeton (les anciens sont supprimés). Seule son empreinte
     * SHA-256 est stockée : une fuite de la table ne donne pas de lien valide.
     */
    private function createToken(string $email): string
    {
        $token = Str::random(64);

        DB::table('password_reset_tokens')->where('email', $email)->delete();
        DB::table('password_reset_tokens')->insert([
            'email' => $email,
            'token' => hash('sha256', $token),
            'created_at' => Carbon::now(),
        ]);

        return $token;
    }
}
