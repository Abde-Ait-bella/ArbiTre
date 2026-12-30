<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Ces champs ont été retirés du formulaire et du $fillable de Matche,
 * mais étaient toujours NOT NULL : la création d'un match échouait.
 * rapport_supp devient aussi nullable (champ facultatif).
 *
 * SQL brut : doctrine/dbal ne gère pas bien les noms de colonnes accentués.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE matches
            MODIFY `temp_presence_delegue` TIME NULL,
            MODIFY `temp_presence_agents_sécurité` TIME NULL,
            MODIFY `nombre_agents_sécurité` VARCHAR(255) NULL,
            MODIFY `etat_stade` VARCHAR(255) NULL,
            MODIFY `etat_vestiaire` VARCHAR(255) NULL,
            MODIFY `rapport_supp` VARCHAR(255) NULL');
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE matches
            MODIFY `temp_presence_delegue` TIME NOT NULL,
            MODIFY `temp_presence_agents_sécurité` TIME NOT NULL,
            MODIFY `nombre_agents_sécurité` VARCHAR(255) NOT NULL,
            MODIFY `etat_stade` VARCHAR(255) NOT NULL,
            MODIFY `etat_vestiaire` VARCHAR(255) NOT NULL,
            MODIFY `rapport_supp` VARCHAR(255) NOT NULL');
    }
};
