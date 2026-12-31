<?php

namespace Tests\Feature;

use App\Mail\SendMailreset;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;
use Tymon\JWTAuth\Facades\JWTAuth;

/**
 * Sécurité de l'authentification : réinitialisation du mot de passe,
 * paramètres du compte, limitation des tentatives et CORS.
 */
class AuthSecurityTest extends TestCase
{
    use RefreshDatabase;

    private function headers(User $user): array
    {
        return ['Authorization' => 'Bearer ' . JWTAuth::fromUser($user)];
    }

    /** Demande un lien et renvoie le jeton en clair envoyé par email */
    private function requestToken(User $user): string
    {
        Mail::fake();
        $this->postJson('/api/sendPasswordResetLink', ['email' => $user->email])->assertOk();

        $token = null;
        Mail::assertSent(SendMailreset::class, function ($mail) use (&$token) {
            $token = $mail->token;
            return true;
        });
        return $token;
    }

    // ------------------------------------------------ Réinitialisation

    public function test_reponse_identique_si_email_inconnu(): void
    {
        Mail::fake();
        $known = User::factory()->create();

        $a = $this->postJson('/api/sendPasswordResetLink', ['email' => $known->email])->assertOk()->json('data');
        $b = $this->postJson('/api/sendPasswordResetLink', ['email' => 'inconnu@arbitre.test'])->assertOk()->json('data');

        $this->assertSame($a, $b);
        Mail::assertSent(SendMailreset::class, 1);
    }

    public function test_jeton_stocke_sous_forme_d_empreinte(): void
    {
        $user = User::factory()->create();
        $token = $this->requestToken($user);

        $stored = DB::table('password_reset_tokens')->where('email', $user->email)->value('token');
        $this->assertNotSame($token, $stored);
        $this->assertSame(hash('sha256', $token), $stored);
    }

    public function test_reinitialisation_valide_une_seule_fois(): void
    {
        $user = User::factory()->create();
        $token = $this->requestToken($user);
        $data = ['email' => $user->email, 'resetToken' => $token, 'password' => 'nouveau123', 'password_confirmation' => 'nouveau123'];

        $this->postJson('/api/resetPassword', $data)->assertCreated();
        $this->assertTrue(Hash::check('nouveau123', $user->fresh()->password));

        $this->postJson('/api/resetPassword', $data)->assertStatus(422);
    }

    public function test_jeton_expire_apres_une_heure(): void
    {
        $user = User::factory()->create();
        $token = $this->requestToken($user);
        DB::table('password_reset_tokens')->where('email', $user->email)->update(['created_at' => now()->subMinutes(61)]);

        $this->postJson('/api/resetPassword', [
            'email' => $user->email, 'resetToken' => $token, 'password' => 'nouveau123', 'password_confirmation' => 'nouveau123',
        ])->assertStatus(422);
    }

    public function test_nouveau_lien_annule_l_ancien(): void
    {
        $user = User::factory()->create();
        $old = $this->requestToken($user);
        $this->requestToken($user);

        $this->postJson('/api/resetPassword', [
            'email' => $user->email, 'resetToken' => $old, 'password' => 'nouveau123', 'password_confirmation' => 'nouveau123',
        ])->assertStatus(422);
    }

    public function test_reinitialisation_applique_la_regle_du_mot_de_passe(): void
    {
        $user = User::factory()->create();
        $token = $this->requestToken($user);

        $this->postJson('/api/resetPassword', [
            'email' => $user->email, 'resetToken' => $token, 'password' => 'abcdefgh', 'password_confirmation' => 'abcdefgh',
        ])->assertStatus(422)->assertJsonValidationErrors('password');
    }

    // ------------------------------------------------ Paramètres

    public function test_changement_de_mot_de_passe_valide(): void
    {
        $user = User::factory()->create(['status' => 'accepted']);
        $h = $this->headers($user);

        $this->postJson('/api/change_password', ['old_password' => 'password', 'new_password' => ''], $h)
            ->assertStatus(422)->assertJsonValidationErrors('new_password');
        $this->postJson('/api/change_password', ['old_password' => 'password', 'new_password' => 'court1'], $h)
            ->assertStatus(422);
        $this->postJson('/api/change_password', ['old_password' => 'faux', 'new_password' => 'nouveau123'], $h)
            ->assertStatus(400);

        $this->postJson('/api/change_password', ['old_password' => 'password', 'new_password' => 'nouveau123'], $h)->assertOk();
        $this->assertTrue(Hash::check('nouveau123', $user->fresh()->password));
    }

    public function test_changement_de_nom_valide(): void
    {
        $user = User::factory()->create(['status' => 'accepted']);
        $h = $this->headers($user);

        $this->postJson('/api/change_name', ['name' => ''], $h)->assertStatus(422);
        $this->postJson('/api/change_name', ['name' => '12345'], $h)->assertStatus(422);
        $this->postJson('/api/change_name', ['name' => '  حكم جديد '], $h)->assertOk();
        $this->assertSame('حكم جديد', $user->fresh()->name);
    }

    // ------------------------------------------------ Brute force et CORS

    public function test_login_limite_a_5_essais_par_minute(): void
    {
        $user = User::factory()->create();
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', ['email' => $user->email, 'password' => 'faux'])->assertStatus(403);
        }
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->assertStatus(429);
    }

    public function test_cors_refuse_une_origine_inconnue(): void
    {
        $this->call('OPTIONS', '/api/login', [], [], [], [
            'HTTP_ORIGIN' => 'https://evil.example', 'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        ])->assertHeaderMissing('Access-Control-Allow-Origin');

        $this->call('OPTIONS', '/api/login', [], [], [], [
            'HTTP_ORIGIN' => 'https://arbitre.ma', 'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
        ])->assertHeader('Access-Control-Allow-Origin', 'https://arbitre.ma');
    }
}
