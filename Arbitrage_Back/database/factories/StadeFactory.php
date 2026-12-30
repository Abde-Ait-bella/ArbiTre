<?php

namespace Database\Factories;

use App\Models\Ville;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<\App\Models\Stade>
 */
class StadeFactory extends Factory
{
    public function definition(): array
    {
        return [
            'nom' => 'Stade ' . fake()->unique()->lastName(),
            'ville_id' => Ville::factory(),
            'user_id' => null,
        ];
    }

    public function ownedBy($user): static
    {
        return $this->state(fn () => ['user_id' => is_object($user) ? $user->id : $user]);
    }
}
