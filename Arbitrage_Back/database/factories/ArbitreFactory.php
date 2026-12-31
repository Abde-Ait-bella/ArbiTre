<?php

namespace Database\Factories;

use App\Models\Ville;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<\App\Models\Arbitre>
 */
class ArbitreFactory extends Factory
{
    public function definition(): array
    {
        return [
            'nom' => strtoupper(fake()->lastName()),
            'prenom' => strtoupper(fake()->firstName()),
            'type' => fake()->randomElement(['centre', 'assistant']),
            'ville_id' => Ville::factory(),
            'user_id' => null,
        ];
    }

    public function centre(): static
    {
        return $this->state(fn () => ['type' => 'centre']);
    }

    public function assistant(): static
    {
        return $this->state(fn () => ['type' => 'assistant']);
    }

    public function ownedBy($user): static
    {
        return $this->state(fn () => ['user_id' => is_object($user) ? $user->id : $user]);
    }
}
