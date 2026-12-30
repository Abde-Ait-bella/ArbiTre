<?php

namespace Database\Seeders;

/**
 * categories réels issus de arbitre.sql (voir data/categories.php).
 */
class CategorySeeder extends ReferenceSeeder
{
    protected function table(): string
    {
        return 'categories';
    }
}
