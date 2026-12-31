<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Comptes de développement : 1 super admin + 2 utilisateurs (statut accepted).
 * Idempotent : peut être relancé sans créer de doublons.
 * Mot de passe par défaut : "password" (modifiable via SEED_PASSWORD dans .env).
 */
class UserSeeder extends Seeder
{
    public function run(): void
    {
        $password = env('SEED_PASSWORD', 'password');

        $users = [
            ['name' => 'Admin', 'email' => 'admin@arbitre.test', 'role' => 'super_admin'],
            ['name' => 'Arbitre 1', 'email' => 'user1@arbitre.test', 'role' => 'user'],
            ['name' => 'Arbitre 2', 'email' => 'user2@arbitre.test', 'role' => 'user'],
        ];

        foreach ($users as $data) {
            User::updateOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['name'],
                    'password' => $password, // haché automatiquement (cast 'hashed')
                    'status' => 'accepted',
                    'role' => $data['role'],
                ]
            );
        }

        $this->command?->info('Comptes créés : ' . implode(', ', array_column($users, 'email')) . " (mot de passe : $password)");
    }
}
