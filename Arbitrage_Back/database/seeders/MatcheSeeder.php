<?php

namespace Database\Seeders;

use App\Models\Arbitre;
use App\Models\Avertissement;
use App\Models\But;
use App\Models\Category;
use App\Models\Changement;
use App\Models\Club;
use App\Models\Competition;
use App\Models\Delegue;
use App\Models\Joueur;
use App\Models\Matche;
use App\Models\Penalty;
use App\Models\Saison;
use App\Models\Stade;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Matchs de démonstration pour chaque utilisateur "user" (créés par UserSeeder).
 *
 * - Utilise les données de référence réelles (villes, stades, clubs, arbitres,
 *   catégories) chargées par VilleSeeder, StadeSeeder, ClubSeeder, ArbitreSeeder
 *   et CategorySeeder, plus des saisons et compétitions partagées.
 * - Par utilisateur : délégués, joueurs et matchs avec buts, changements,
 *   avertissements et penalties.
 *
 * Idempotent : un utilisateur qui a déjà des matchs est ignoré.
 * À lancer après UserSeeder et les seeders de référence (voir DatabaseSeeder).
 */
class MatcheSeeder extends Seeder
{
    private const MATCHS_PAR_USER = 4;

    /** Clubs réels utilisés pour les matchs de démo (ids de data/clubs.php). */
    private const CLUBS = [78, 84, 14, 56, 1, 35, 61, 42];

    public function run(): void
    {
        $users = User::where('role', 'user')->where('status', 'accepted')->get();

        if ($users->isEmpty()) {
            $this->command?->warn('Aucun utilisateur : lancez d\'abord UserSeeder.');
            return;
        }

        [$saisons, $competitions, $categories] = $this->seedReferences();

        $clubs = Club::whereNull('user_id')->whereIn('id', self::CLUBS)->get()->sortBy(
            fn ($c) => array_search($c->id, self::CLUBS)
        )->values();
        $centres = Arbitre::whereNull('user_id')->where('type', 'centre')->orderBy('id')->get();
        $assistants = Arbitre::whereNull('user_id')->where('type', 'assistant')->orderBy('id')->get();

        if ($clubs->count() < 4 || $centres->isEmpty() || $assistants->count() < 2 || $categories->isEmpty()) {
            $this->command?->warn('Données de référence absentes : lancez d\'abord VilleSeeder, StadeSeeder, ClubSeeder, ArbitreSeeder et CategorySeeder.');
            return;
        }

        foreach ($users->values() as $index => $user) {
            if (Matche::where('user_id', $user->id)->exists()) {
                $this->command?->line("- {$user->email} : a déjà des matchs, ignoré");
                continue;
            }

            // Décalage par utilisateur pour varier les arbitres d'un compte à l'autre
            $refs = [
                'clubs' => $clubs,
                'centres' => $centres->slice(($index * 3) % $centres->count())->concat($centres)->take(3)->values(),
                'assistants' => $assistants->slice(($index * 4) % $assistants->count())->concat($assistants)->take(4)->values(),
            ];

            DB::transaction(fn () => $this->seedForUser($user, $saisons, $competitions, $categories, $refs));
            $this->command?->info("- {$user->email} : " . self::MATCHS_PAR_USER . ' matchs créés');
        }
    }

    /**
     * Saisons, compétitions et catégories communes (sans propriétaire).
     */
    private function seedReferences(): array
    {
        $saisons = collect(['2024-2025', '2025-2026'])
            ->map(fn ($nom) => Saison::firstOrCreate(['nom' => $nom]));

        $competitions = collect(['Championnat', 'Coupe du Trône', 'Coupe régionale'])
            ->map(fn ($nom) => Competition::firstOrCreate(['nom' => $nom]));

        // Catégories réelles chargées par CategorySeeder
        $categories = Category::orderBy('id')->get();

        return [$saisons, $competitions, $categories];
    }

    private function seedForUser(User $user, $saisons, $competitions, $categories, array $refs): void
    {
        $uid = $user->id;
        $clubs = $refs['clubs'];
        $centres = $refs['centres'];
        $assistants = $refs['assistants'];
        $villeIds = $clubs->pluck('ville_id')->unique()->values();

        // Délégués
        $delegues = collect([['BENNANI', 'MOHAMED'], ['SEBTI', 'RACHID']])
            ->map(fn ($n, $i) => Delegue::create([
                'nom' => $n[0], 'prenom' => $n[1],
                'ville_id' => $villeIds[$i % $villeIds->count()], 'user_id' => $uid,
            ]));

        // Joueurs (réutilisés dans les événements)
        $joueurs = collect(range(1, 12))->map(fn ($n) => Joueur::create([
            'nom' => 'JOUEUR ' . $n,
            'joueur_numero_licence' => sprintf('LIC%04d', $uid * 100 + $n),
            'joueur_numero' => $n,
            'user_id' => $uid,
        ]));

        // Matchs
        for ($k = 0; $k < self::MATCHS_PAR_USER; $k++) {
            $home = $clubs[($k * 2) % $clubs->count()];
            $away = $clubs[($k * 2 + 3) % $clubs->count()];
            $villeId = Stade::find($home->stade_id)?->ville_id ?? $home->ville_id;
            $centre = $centres[$k % $centres->count()];
            $a1 = $assistants[$k % $assistants->count()];
            $a2 = $assistants[($k + 1) % $assistants->count()];
            $delegue = $delegues[$k % $delegues->count()];
            $scoreHome = [2, 1, 0, 3][$k];
            $scoreAway = [1, 1, 2, 0][$k];

            // Insertion directe : certains champs du rapport ne sont pas dans $fillable
            $matcheId = DB::table('matches')->insertGetId([
                'user_id' => $uid,
                'saison_id' => $saisons->last()->id,
                'competition_id' => $competitions[$k % $competitions->count()]->id,
                'categorie_id' => $categories[$k % $categories->count()]->id,
                'date' => now()->subWeeks(self::MATCHS_PAR_USER - $k)->toDateString(),
                'temps' => ['15:00', '16:30', '18:00', '20:00'][$k],
                'ville_id' => $villeId,
                'stade_id' => $home->stade_id,
                'club_id_1' => $home->id,
                'club_id_2' => $away->id,
                'result_club_1' => $scoreHome,
                'result_club_2' => $scoreAway,
                'arbitre_c_id' => $centre->id,
                'centre_ville' => $centre->ville_id,
                'arbitre_a1_id' => $a1->id,
                'assistant_1_ville' => $a1->ville_id,
                'arbitre_a2_id' => $a2->id,
                'assistant_2_ville' => $a2->ville_id,
                'arbitre_4_id' => null,
                'arbitre_4_ville' => null,
                'delegue_id' => $delegue->id,
                'delegue_ville' => $delegue->ville_id,
                'temp_presence_delegue' => '13:30:00',
                'temp_presence_agents_sécurité' => '13:00:00',
                'nombre_agents_sécurité' => '20',
                'etat_stade' => 'Bon',
                'etat_vestiaire' => 'Bon',
                'rapport_supp' => 'RAS',
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $this->seedEvents($matcheId, $home, $away, $scoreHome, $scoreAway, $joueurs, $k);
        }
    }

    private function seedEvents(int $matcheId, Club $home, Club $away, int $scoreHome, int $scoreAway, $joueurs, int $k): void
    {
        // Buts (cohérents avec le score)
        $minute = 10;
        foreach ([[$home, $scoreHome], [$away, $scoreAway]] as [$club, $score]) {
            for ($g = 0; $g < $score; $g++) {
                $j = $joueurs->random();
                But::create([
                    'matche_id' => $matcheId,
                    'club_id' => $club->id,
                    'joueur_nom' => $j->nom,
                    'joueur_numero' => $j->joueur_numero,
                    'minute' => (string) ($minute += 11),
                ]);
            }
        }

        // Changements
        foreach ([$home, $away] as $i => $club) {
            Changement::create([
                'matche_id' => $matcheId,
                'club_id' => $club->id,
                'joueur_num_sort' => 9 + $i,
                'joueur_num_entr' => 14 + $i,
                'minute' => (string) (60 + $i * 10),
            ]);
        }

        // Avertissements
        $causes = ['Jeu dangereux', 'Contestation', 'Anti-jeu'];
        foreach ([$home, $away] as $i => $club) {
            $j = $joueurs[($k + $i * 5) % $joueurs->count()];
            Avertissement::create([
                'matche_id' => $matcheId,
                'club_id' => $club->id,
                'type' => $i === 1 && $k === 2 ? 'R' : 'G',
                'nom' => $j->nom,
                'joueur_numero_licence' => $j->joueur_numero_licence,
                'joueur_numero' => $j->joueur_numero,
                'minute' => (string) (30 + $i * 25),
                'cause' => $causes[($k + $i) % count($causes)],
            ]);
        }

        // Penalties (match nul : séance de tirs au but)
        if ($scoreHome === $scoreAway) {
            foreach ([$home, $away] as $club) {
                for ($t = 1; $t <= 3; $t++) {
                    Penalty::create([
                        'matche_id' => $matcheId,
                        'club_id' => $club->id,
                        'opportunity' => $t,
                        'result' => ($t + $club->id) % 3 === 0 ? 0 : 1,
                    ]);
                }
            }
        }
    }
}
