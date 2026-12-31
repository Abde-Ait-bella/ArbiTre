<?php

namespace Database\Seeders;

/**
 * villes réels issus de arbitre.sql (voir data/villes.php).
 */
class VilleSeeder extends ReferenceSeeder
{
    protected function table(): string
    {
        return 'villes';
    }
}
