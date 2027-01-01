<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;
use Tymon\JWTAuth\Facades\JWTAuth;

/**
 * Tests CRUD de l'API (create / read / update / delete) pour chaque ressource.
 */
class CrudApiTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected array $headers;

    protected function setUp(): void
    {
        parent::setUp();

        // Utilisateur standard (les contrôles de propriété s'appliquent)
        $this->user = User::factory()->create(['status' => 'accepted', 'role' => 'user']);
        $this->headers = $this->tokenFor($this->user);

        // Données de référence (pas de route POST pour ces tables)
        DB::table('saisons')->insert(['id' => 1, 'nom' => '2025-2026', 'user_id' => $this->user->id, 'created_at' => now(), 'updated_at' => now()]);
        DB::table('competitions')->insert(['id' => 1, 'nom' => 'Championnat', 'user_id' => $this->user->id, 'created_at' => now(), 'updated_at' => now()]);
        DB::table('categories')->insert(['id' => 1, 'nom' => 'Seniors', 'created_at' => now(), 'updated_at' => now()]);
    }

    protected function tokenFor(User $user): array
    {
        return ['Authorization' => 'Bearer ' . JWTAuth::fromUser($user)];
    }

    protected function api(string $method, string $uri, array $data = [], ?User $as = null)
    {
        return $this->json($method, '/api' . $uri, $data, $as ? $this->tokenFor($as) : $this->headers);
    }

    protected function admin(): User
    {
        return User::factory()->create(['status' => 'accepted', 'role' => 'super_admin']);
    }

    // ---------------------------------------------------------------- Auth

    public function test_routes_protegees_sans_token_retournent_401(): void
    {
        $this->getJson('/api/ville')->assertStatus(401);
    }

    public function test_utilisateur_pending_peut_consulter_en_mode_limite(): void
    {
        $pending = User::factory()->create(['status' => 'pending']);
        $this->api('GET', '/ville', [], $pending)->assertOk();
        $this->api('GET', '/matche', [], $pending)->assertOk();
    }

    public function test_utilisateur_pending_ne_peut_rien_enregistrer(): void
    {
        $pending = User::factory()->create(['status' => 'pending']);
        $this->api('POST', '/ville', ['nom' => 'Rabat', 'user_id' => $pending->id], $pending)
            ->assertStatus(403)
            ->assertJson(['user_status' => 'pending', 'read_only' => true]);
        $this->assertDatabaseMissing('villes', ['nom' => 'Rabat']);
    }

    public function test_utilisateur_pending_n_accede_pas_a_l_admin(): void
    {
        $pending = User::factory()->create(['status' => 'pending', 'role' => 'super_admin']);
        $this->api('POST', '/users', ['name' => 'x'], $pending)->assertStatus(403);
    }

    public function test_utilisateur_rejete_est_refuse_meme_en_lecture(): void
    {
        $rejected = User::factory()->create(['status' => 'rejected']);
        $this->api('GET', '/ville', [], $rejected)
            ->assertStatus(403)
            ->assertJson(['user_status' => 'rejected']);
    }

    public function test_register_exige_la_confirmation_et_la_regle_du_mot_de_passe(): void
    {
        $base = ['name' => 'Hakam', 'email' => 'hakam@arbitre.test'];

        $this->postJson('/api/register', $base + ['password' => 'abc12345', 'password_confirmation' => 'autre123'])
            ->assertStatus(422)->assertJsonValidationErrors('password');
        $this->postJson('/api/register', $base + ['password' => 'abcdefgh', 'password_confirmation' => 'abcdefgh'])
            ->assertStatus(422)->assertJsonValidationErrors('password');

        $this->postJson('/api/register', $base + ['password' => 'abc12345', 'password_confirmation' => 'abc12345'])
            ->assertOk()
            ->assertJsonPath('user.status', 'pending')
            ->assertJsonStructure(['authorisation' => ['token']]);
    }

    public function test_login(): void
    {
        $this->postJson('/api/login', ['email' => $this->user->email, 'password' => 'password'])
            ->assertOk()
            ->assertJsonStructure(['authorisation' => ['token']]);
    }

    // ---------------------------------------------------------------- Ville

    public function test_crud_ville(): void
    {
        $id = $this->api('POST', '/ville', ['nom' => 'Rabat', 'user_id' => $this->user->id])
            ->assertOk()->json('data.id');

        $this->api('GET', '/ville')->assertOk()->assertJsonFragment(['nom' => 'Rabat']);

        $this->api('PUT', "/ville/$id", ['nom' => 'Salé'])->assertOk();
        $this->assertDatabaseHas('villes', ['id' => $id, 'nom' => 'Salé']);

        $this->api('DELETE', "/ville/$id")->assertOk();
        $this->assertDatabaseMissing('villes', ['id' => $id]);
    }

    // ---------------------------------------------------------------- Stade

    public function test_crud_stade(): void
    {
        $ville = $this->api('POST', '/ville', ['nom' => 'Rabat', 'user_id' => $this->user->id])->json('data.id');

        $id = $this->api('POST', '/stade', ['nom' => 'Complexe', 'ville_id' => $ville, 'user_id' => $this->user->id])
            ->assertOk()->json('data.id');

        $this->api('GET', '/stade')->assertOk()->assertJsonFragment(['nom' => 'Complexe']);

        $this->api('PUT', "/stade/$id", ['nom' => 'Complexe 2'])->assertOk();
        $this->assertDatabaseHas('stades', ['id' => $id, 'nom' => 'Complexe 2']);

        $this->api('DELETE', "/stade/$id")->assertOk();
        $this->assertDatabaseMissing('stades', ['id' => $id]);
    }

    // ---------------------------------------------------------------- Club

    public function test_crud_club(): void
    {
        $ville = $this->api('POST', '/ville', ['nom' => 'Rabat', 'user_id' => $this->user->id])->json('data.id');
        $stade = $this->api('POST', '/stade', ['nom' => 'Complexe', 'ville_id' => $ville, 'user_id' => $this->user->id])->json('data.id');

        $id = $this->api('POST', '/club', ['nom' => 'FUS', 'abbr' => 'FUS', 'ville_id' => $ville, 'stade_id' => $stade, 'user_id' => $this->user->id])
            ->assertOk()->json('data.id');

        $this->api('GET', '/club')->assertOk()->assertJsonFragment(['nom' => 'FUS']);

        $this->api('PUT', "/club/$id", ['nom' => 'FUS Rabat'])->assertOk();
        $this->assertDatabaseHas('clubs', ['id' => $id, 'nom' => 'FUS Rabat']);

        $this->api('DELETE', "/club/$id")->assertOk();
        $this->assertDatabaseMissing('clubs', ['id' => $id]);
    }

    // ---------------------------------------------------------------- Arbitre

    public function test_crud_arbitre(): void
    {
        $ville = $this->api('POST', '/ville', ['nom' => 'Rabat', 'user_id' => $this->user->id])->json('data.id');

        $id = $this->api('POST', '/arbitre', ['nom' => 'alami', 'prenom' => 'ali', 'type' => 'centre', 'ville_id' => $ville, 'user_id' => $this->user->id])
            ->assertCreated()->json('id');

        // doublon → 409
        $this->api('POST', '/arbitre', ['nom' => 'alami', 'prenom' => 'ali', 'type' => 'centre', 'ville_id' => $ville, 'user_id' => $this->user->id])
            ->assertStatus(409);

        $this->api('GET', '/arbitre')->assertOk()->assertJsonFragment(['nom' => 'ALAMI']);

        $this->api('PUT', "/arbitre/$id", ['prenom' => 'AHMED'])->assertOk();
        $this->assertDatabaseHas('arbitres', ['id' => $id, 'prenom' => 'AHMED']);

        $this->api('DELETE', "/arbitre/$id")->assertOk();
        $this->assertDatabaseMissing('arbitres', ['id' => $id]);
    }

    // ---------------------------------------------------------------- Délégué

    public function test_crud_delegue(): void
    {
        $ville = $this->api('POST', '/ville', ['nom' => 'Rabat'])->json('data.id');
        $id = $this->api('POST', '/delegue', ['nom' => 'bennani', 'prenom' => 'omar', 'ville_id' => $ville])
            ->assertCreated()->json('id');

        $this->api('GET', '/delegue')->assertOk()->assertJsonFragment(['nom' => 'BENNANI']);

        $this->api('PUT', "/delegue/$id", ['prenom' => 'KARIM'])->assertOk();
        $this->assertDatabaseHas('delegues', ['id' => $id, 'prenom' => 'KARIM']);

        $this->api('DELETE', "/delegue/$id")->assertOk();
        $this->assertDatabaseMissing('delegues', ['id' => $id]);
    }

    // ---------------------------------------------------------------- Joueur

    public function test_crud_joueur(): void
    {
        $id = $this->api('POST', '/joueur', ['nom' => 'ZIYECH', 'joueur_numero' => 7, 'joueur_numero_licence' => 'L123', 'user_id' => $this->user->id])
            ->assertOk()->json('data.id');

        $this->api('GET', '/joueur')->assertOk()->assertJsonFragment(['nom' => 'ZIYECH']);

        $this->api('PUT', "/joueur/$id", ['joueur_numero' => 10])->assertOk();
        $this->assertDatabaseHas('joueurs', ['id' => $id, 'joueur_numero' => 10]);

        $this->api('DELETE', "/joueur/$id")->assertOk();
        $this->assertDatabaseMissing('joueurs', ['id' => $id]);
    }

    // ---------------------------------------------------------------- Users

    public function test_crud_users(): void
    {
        $admin = $this->admin();

        $id = $this->api('POST', '/users', ['name' => 'Test', 'email' => 'test@example.com', 'password' => 'secret123'], $admin)
            ->assertCreated()->json('data.id');

        $this->api('GET', "/users/$id", [], $admin)->assertOk()->assertJsonPath('data.email', 'test@example.com');
        $this->api('GET', '/users', [], $admin)->assertOk();

        $this->api('PUT', "/users/$id", ['name' => 'Test 2'], $admin)->assertOk();
        $this->assertDatabaseHas('users', ['id' => $id, 'name' => 'Test 2']);

        $this->api('DELETE', "/users/$id", [], $admin)->assertOk();
        $this->assertDatabaseMissing('users', ['id' => $id]);
    }

    public function test_gestion_users_reservee_au_super_admin(): void
    {
        $other = User::factory()->create(['status' => 'accepted']);

        $this->api('GET', '/users')->assertStatus(403);
        $this->api('DELETE', "/users/{$other->id}")->assertStatus(403);
        $this->api('POST', "/admin/users/{$other->id}/role", ['role' => 'super_admin'])->assertStatus(403);
        $this->api('GET', '/dashboard/admin/users/count')->assertStatus(403);
        $this->assertDatabaseHas('users', ['id' => $other->id]);
    }

    public function test_suppression_user_avec_matchs(): void
    {
        $owner = User::factory()->create(['status' => 'accepted']);
        $payload = array_merge($this->matchPayload(), ['user_id' => $owner->id]);
        $this->api('POST', '/matche', $payload, $owner)->assertCreated();

        $this->api('DELETE', "/users/{$owner->id}", [], $this->admin())->assertOk();
        $this->assertDatabaseMissing('users', ['id' => $owner->id]);
        $this->assertDatabaseMissing('matches', ['user_id' => $owner->id]);
        $this->assertDatabaseMissing('arbitres', ['user_id' => $owner->id]);
    }

    // ---------------------------------------------------------------- Isolation entre utilisateurs

    public function test_un_utilisateur_ne_voit_ni_ne_modifie_les_donnees_d_un_autre(): void
    {
        $other = User::factory()->create(['status' => 'accepted']);
        $villeAutre = DB::table('villes')->insertGetId(['nom' => 'SECRETE', 'user_id' => $other->id]);
        DB::table('villes')->insert(['nom' => 'DEFAUT', 'user_id' => null]);

        $this->api('GET', '/ville')->assertOk()
            ->assertJsonMissing(['nom' => 'SECRETE'])
            ->assertJsonFragment(['nom' => 'DEFAUT']);

        $this->api('PUT', "/ville/$villeAutre", ['nom' => 'PIRATE'])->assertStatus(403);
        $this->api('DELETE', "/ville/$villeAutre")->assertStatus(403);
        $this->assertDatabaseHas('villes', ['id' => $villeAutre, 'nom' => 'SECRETE']);

        // Matchs et événements d'un autre utilisateur
        $this->api('POST', '/matche', array_merge($this->matchPayload(), ['user_id' => $other->id]), $other)->assertCreated();
        $m = DB::table('matches')->where('user_id', $other->id)->value('id');

        $this->api('GET', '/matche')->assertOk()->assertJsonCount(0);
        $this->api('PUT', "/matche/$m", $this->matchPayload())->assertStatus(403);
        $this->api('DELETE', "/matche/$m")->assertStatus(403);
        $this->api('POST', '/but', [['matche_id' => $m, 'club_id' => 1, 'joueur_nom' => 'X', 'joueur_numero' => 1, 'minute' => '1']])->assertStatus(403);
        $this->api('PUT', "/but/$m", [])->assertStatus(403);
        $this->api('GET', "/rapport/$m")->assertStatus(403);
        $this->assertDatabaseHas('matches', ['id' => $m]);
    }

    public function test_user_id_force_cote_serveur(): void
    {
        $other = User::factory()->create(['status' => 'accepted']);
        $id = $this->api('POST', '/ville', ['nom' => 'Agadir', 'user_id' => $other->id])->assertOk()->json('data.id');
        $this->assertDatabaseHas('villes', ['id' => $id, 'user_id' => $this->user->id]);
    }

    // ---------------------------------------------------------------- Suppression protégée

    public function test_suppression_element_utilise_dans_un_match_retourne_409(): void
    {
        [$m, $data] = $this->createMatch();

        $this->api('DELETE', "/arbitre/{$data['arbitre_a1_id']}")->assertStatus(409);
        $this->api('DELETE', "/club/{$data['club_id_1']}")->assertStatus(409);
        $this->api('DELETE', "/ville/{$data['ville_id']}")->assertStatus(409);

        $this->assertDatabaseHas('matches', ['id' => $m]);
        $this->assertDatabaseHas('arbitres', ['id' => $data['arbitre_a1_id']]);
    }

    public function test_matche_avec_rapport_supp_vide(): void
    {
        $this->api('POST', '/matche', array_merge($this->matchPayload(), ['rapport_supp' => '']))->assertCreated();
    }

    // ---------------------------------------------------------------- Lecture seule

    public function test_listes_reference(): void
    {
        $this->api('GET', '/saison')->assertOk();
        $this->api('GET', '/competition')->assertOk();
        $this->api('GET', '/category')->assertOk();
    }

    // ---------------------------------------------------------------- Match + événements

    protected function matchPayload(): array
    {
        // Le front envoie des noms (string) que le back transforme en IDs
        return [
            'user_id' => $this->user->id,
            'saison_id' => 1,
            'competition_id' => 1,
            'categorie_id' => 1,
            'date' => '2026-01-10',
            'temps' => '15:00',
            'ville_id' => 'Rabat',
            'stade_id' => 'Complexe Moulay Abdellah',
            'club_id_1' => 'Fath Union Sport (FUS)',
            'club_id_2' => 'Wydad (WAC)',
            'result_club_1' => 2,
            'result_club_2' => 1,
            'arbitre_c_id' => 'ALAMI Ali',
            'centre_ville' => 'Rabat',
            'arbitre_a1_id' => 'IDRISSI Said',
            'assistant_1_ville' => 'Salé',
            'arbitre_a2_id' => 'TAZI Hamza',
            'assistant_2_ville' => 'Kénitra',
            'delegue_id' => 'BENNANI Omar',
            'delegue_ville' => 'Rabat',
            'rapport_supp' => 'RAS',
        ];
    }

    private function createMatch(): array
    {
        $res = $this->api('POST', '/matche', $this->matchPayload())->assertCreated();
        $id = DB::table('matches')->max('id');
        $this->assertNotNull($id, 'Le match n\'a pas été créé');
        return [$id, $res->json('data')];
    }

    public function test_crud_matche(): void
    {
        [$id, $data] = $this->createMatch();

        $this->assertIsNumeric($data['arbitre_c_id']);
        $this->assertIsNumeric($data['club_id_1']);
        $this->assertDatabaseHas('clubs', ['nom' => 'Fath Union Sport', 'abbr' => 'FUS']);

        $this->api('GET', '/matche')->assertOk()->assertJsonCount(1);

        $payload = array_merge($this->matchPayload(), ['result_club_1' => 3]);
        $this->api('PUT', "/matche/$id", $payload)->assertOk()->assertJsonPath('status', true);
        $this->assertDatabaseHas('matches', ['id' => $id, 'result_club_1' => 3]);

        $this->api('DELETE', "/matche/$id")->assertOk();
        $this->assertDatabaseMissing('matches', ['id' => $id]);
    }

    public function test_rapport_pdf(): void
    {
        [$m, $data] = $this->createMatch();
        $this->api('POST', '/but', [['matche_id' => $m, 'club_id' => $data['club_id_1'], 'joueur_nom' => 'ZIYECH', 'joueur_numero' => 7, 'minute' => '12']])
            ->assertOk();

        $res = $this->api('GET', "/rapport/$m")->assertOk()->assertHeader('Content-Type', 'application/pdf');
        $pdf = $res->getContent();
        $this->assertStringStartsWith('%PDF', $pdf);
        // Logos allégés : le rapport pesait ~590 Ko avec les PNG originaux
        $this->assertLessThan(250 * 1024, strlen($pdf));
    }

    public function test_crud_but(): void
    {
        [$m, $data] = $this->createMatch();
        $club = $data['club_id_1'];

        $this->api('POST', '/but', [['matche_id' => $m, 'club_id' => $club, 'joueur_nom' => 'ZIYECH', 'joueur_numero' => 7, 'minute' => '12']])
            ->assertOk();
        $this->assertDatabaseHas('buts', ['matche_id' => $m, 'joueur_nom' => 'ZIYECH']);
        $this->assertDatabaseHas('joueurs', ['nom' => 'ZIYECH']);

        $this->api('GET', '/but')->assertOk()->assertJsonCount(1);

        $butId = DB::table('buts')->value('id');
        $this->api('PUT', "/but/$m", [['id' => $butId, 'matche_id' => $m, 'club_id' => $club, 'joueur_nom' => 'ZIYECH', 'joueur_numero' => 7, 'minute' => '45']])
            ->assertOk();
        $this->assertDatabaseHas('buts', ['id' => $butId, 'minute' => '45']);

        $this->api('DELETE', "/but/$butId")->assertOk();
        $this->assertDatabaseMissing('buts', ['id' => $butId]);
    }

    public function test_crud_changement(): void
    {
        [$m, $data] = $this->createMatch();
        $club = $data['club_id_1'];

        $this->api('POST', '/changement', [['matche_id' => $m, 'club_id' => $club, 'joueur_num_sort' => 9, 'joueur_num_entr' => 14, 'minute' => '60']])
            ->assertOk();
        $this->assertDatabaseHas('changements', ['matche_id' => $m, 'joueur_num_entr' => 14]);

        $this->api('GET', '/changement')->assertOk()->assertJsonCount(1);

        $cid = DB::table('changements')->value('id');
        $this->api('PUT', "/changement/$m", [['id' => $cid, 'matche_id' => $m, 'club_id' => $club, 'joueur_num_sort' => 9, 'joueur_num_entr' => 14, 'minute' => '70']])
            ->assertOk();
        $this->assertDatabaseHas('changements', ['id' => $cid, 'minute' => '70']);

        $this->api('DELETE', "/changement/$cid")->assertOk();
        $this->assertDatabaseMissing('changements', ['id' => $cid]);
    }

    public function test_crud_avertissement(): void
    {
        [$m, $data] = $this->createMatch();
        $club = $data['club_id_1'];

        $avert = ['matche_id' => $m, 'club_id' => $club, 'type' => 'jaune', 'nom' => 'HAKIMI', 'joueur_numero_licence' => 'L2', 'joueur_numero' => 2, 'minute' => '30', 'cause' => 'Jeu dur'];
        $this->api('POST', '/avertissement', [$avert])->assertOk();
        $this->assertDatabaseHas('avertissemets', ['matche_id' => $m, 'nom' => 'HAKIMI']);

        $this->api('GET', '/avertissement')->assertOk()->assertJsonCount(1);

        $aid = DB::table('avertissemets')->value('id');
        $this->api('PUT', "/avertissement/$m", [array_merge($avert, ['id' => $aid, 'type' => 'rouge'])])->assertOk();
        $this->assertDatabaseHas('avertissemets', ['id' => $aid, 'type' => 'rouge']);

        $this->api('DELETE', "/avertissement/$aid")->assertOk();
        $this->assertDatabaseMissing('avertissemets', ['id' => $aid]);
    }

    public function test_crud_penalty(): void
    {
        [$m, $data] = $this->createMatch();
        $club = $data['club_id_1'];

        $this->api('POST', '/penalty', [['matche_id' => $m, 'club_id' => $club, 'result' => 1, 'opportunity' => 1]])->assertOk();
        $this->assertDatabaseHas('penalties', ['matche_id' => $m]);

        $this->api('GET', '/penalty')->assertOk()->assertJsonCount(1);

        $pid = DB::table('penalties')->value('id');
        $this->api('PUT', "/penalty/$m", [['id' => $pid, 'matche_id' => $m, 'club_id' => $club, 'result' => 0, 'opportunity' => 1]])->assertOk();
        $this->assertDatabaseHas('penalties', ['id' => $pid, 'result' => 0]);

        $this->api('DELETE', "/penalty/$pid")->assertOk();
        $this->assertDatabaseMissing('penalties', ['id' => $pid]);
    }

    // ---------------------------------------------------------------- Cas d'erreur

    public function test_update_ou_delete_id_inexistant_retourne_404(): void
    {
        foreach (['ville', 'stade', 'club', 'arbitre', 'delegue', 'joueur', 'but', 'changement', 'avertissement'] as $r) {
            $this->api('DELETE', "/$r/99999")->assertStatus(404);
        }
        foreach (['ville', 'stade', 'club', 'arbitre', 'delegue', 'joueur'] as $r) {
            $this->api('PUT', "/$r/99999", ['nom' => 'x'])->assertStatus(404);
        }
    }

    public function test_delete_matche_supprime_les_evenements(): void
    {
        [$m, $data] = $this->createMatch();
        $club = $data['club_id_1'];
        $this->api('POST', '/but', [['matche_id' => $m, 'club_id' => $club, 'joueur_nom' => 'X', 'joueur_numero' => 9, 'minute' => '1']])->assertOk();

        $this->api('DELETE', "/matche/$m")->assertOk();
        $this->assertDatabaseMissing('buts', ['matche_id' => $m]);
    }
}
