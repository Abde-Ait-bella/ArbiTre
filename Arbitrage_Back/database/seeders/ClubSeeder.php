<?php

namespace Database\Seeders;

/**
 * clubs réels issus de arbitre.sql (voir data/clubs.php).
 */
class ClubSeeder extends ReferenceSeeder
{
    protected function table(): string
    {
        return 'clubs';
    }
}
