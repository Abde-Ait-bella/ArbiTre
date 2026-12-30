<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     *
     * Ordre imposé par les clés étrangères :
     * villes -> stades -> clubs / arbitres, puis les matchs de démo.
     */
    public function run(): void
    {
        $this->call([
            // Données de référence réelles (arbitre.sql)
            VilleSeeder::class,
            StadeSeeder::class,
            ClubSeeder::class,
            ArbitreSeeder::class,
            CategorySeeder::class,

            // Comptes et données de démo
            UserSeeder::class,
            MatcheSeeder::class,
        ]);
    }
}
