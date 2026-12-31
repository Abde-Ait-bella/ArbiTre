<?php

namespace Database\Seeders;

/**
 * stades réels issus de arbitre.sql (voir data/stades.php).
 */
class StadeSeeder extends ReferenceSeeder
{
    protected function table(): string
    {
        return 'stades';
    }
}
