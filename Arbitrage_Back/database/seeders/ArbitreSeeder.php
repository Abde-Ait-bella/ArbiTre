<?php

namespace Database\Seeders;

/**
 * arbitres réels issus de arbitre.sql (voir data/arbitres.php).
 */
class ArbitreSeeder extends ReferenceSeeder
{
    protected function table(): string
    {
        return 'arbitres';
    }
}
