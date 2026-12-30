<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;

/**
 * Base des seeders de données de référence (villes, stades, clubs, arbitres, catégories).
 *
 * Les lignes viennent de database/seeders/data/{table}.php et gardent leurs ids
 * d'origine. L'insertion est idempotente (upsert sur l'id) : relancer le seeder
 * met à jour les lignes sans créer de doublons.
 *
 * Par sécurité, le seeder s'arrête si un id est déjà pris par une ligne
 * appartenant à un utilisateur (user_id non NULL) : dans ce cas, repartir
 * d'une base vide avec « php artisan migrate:fresh --seed ».
 */
abstract class ReferenceSeeder extends Seeder
{
    /** Nom de la table, qui est aussi le nom du fichier dans data/. */
    abstract protected function table(): string;

    public function run(): void
    {
        $table = $this->table();
        $rows = require __DIR__ . "/data/{$table}.php";
        $hasOwner = Schema::hasColumn($table, 'user_id');

        if ($hasOwner) {
            $conflicts = DB::table($table)
                ->whereIn('id', array_column($rows, 'id'))
                ->whereNotNull('user_id')
                ->pluck('id');

            if ($conflicts->isNotEmpty()) {
                throw new RuntimeException(
                    "{$table} : les ids {$conflicts->implode(', ')} appartiennent déjà à des utilisateurs. "
                    . 'Lancez « php artisan migrate:fresh --seed » sur une base vide.'
                );
            }
        }

        $now = now();
        $rows = array_map(fn (array $row) => $row
            + ($hasOwner ? ['user_id' => null] : [])
            + ['created_at' => $now, 'updated_at' => $now], $rows);

        $update = array_values(array_diff(array_keys($rows[0]), ['id', 'created_at']));

        foreach (array_chunk($rows, 200) as $chunk) {
            DB::table($table)->upsert($chunk, ['id'], $update);
        }

        $this->command?->info(sprintf('- %s : %d lignes de référence', $table, count($rows)));
    }
}
