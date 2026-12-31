<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Avant : ON DELETE CASCADE partout. Supprimer un arbitre, une ville, un club,
 * un stade, etc. effaçait silencieusement tous les matchs (et rapports) liés.
 *
 * Après :
 *  - matches -> arbitres/clubs/stades/villes/délégués/compétitions/saisons/catégories : RESTRICT
 *    (la suppression est refusée avec un 409 tant que l'élément est utilisé) ;
 *  - stades/arbitres/délégués -> villes : RESTRICT ;
 *  - clubs -> stades/villes (colonnes nullable) : SET NULL.
 * Les cascades match -> événements et user -> données sont conservées.
 */
return new class extends Migration
{
    private array $restrict = [
        'matches' => [
            'arbitre_c_id' => 'arbitres',
            'arbitre_a1_id' => 'arbitres',
            'arbitre_a2_id' => 'arbitres',
            'arbitre_4_id' => 'arbitres',
            'arbitre_4_ville' => 'villes',
            'ville_id' => 'villes',
            'club_id_1' => 'clubs',
            'club_id_2' => 'clubs',
            'stade_id' => 'stades',
            'delegue_id' => 'delegues',
            'competition_id' => 'competitions',
            'saison_id' => 'saisons',
            'categorie_id' => 'categories',
        ],
        'stades' => ['ville_id' => 'villes'],
        'arbitres' => ['ville_id' => 'villes'],
        'delegues' => ['ville_id' => 'villes'],
    ];

    private array $setNull = [
        'clubs' => ['stade_id' => 'stades', 'ville_id' => 'villes'],
    ];

    public function up(): void
    {
        $this->rebuild($this->restrict, 'restrict');
        $this->rebuild($this->setNull, 'set null');
    }

    public function down(): void
    {
        $this->rebuild($this->restrict, 'cascade');
        $this->rebuild($this->setNull, 'cascade');
    }

    private function rebuild(array $definitions, string $onDelete): void
    {
        foreach ($definitions as $table => $columns) {
            Schema::table($table, function (Blueprint $t) use ($columns, $onDelete) {
                foreach ($columns as $column => $references) {
                    $t->dropForeign([$column]);
                    $t->foreign($column)->references('id')->on($references)->onDelete($onDelete);
                }
            });
        }
    }
};
