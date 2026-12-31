<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<\App\Models\Ville>
 */
class VilleFactory extends Factory
{
    public function definition(): array
    {
        return [
            'nom' => fake()->unique()->city(),
            'user_id' => null,
        ];
    }

    /** Ville privée d'un utilisateur. */
    public function ownedBy($user): static
    {
        return $this->state(fn () => ['user_id' => is_object($user) ? $user->id : $user]);
    }
}
