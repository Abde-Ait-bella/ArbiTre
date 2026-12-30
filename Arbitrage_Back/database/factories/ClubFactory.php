<?php

namespace Database\Factories;

use App\Models\Stade;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<\App\Models\Club>
 */
class ClubFactory extends Factory
{
    public function definition(): array
    {
        return [
            'nom' => fake()->randomElement(['Olympique', 'Union sportive', 'Raja', 'Wydad', 'Chabab']) . ' ' . fake()->unique()->city(),
            'abbr' => strtoupper(fake()->unique()->lexify('???')),
            'stade_id' => Stade::factory(),
            // Le club est dans la même ville que son stade.
            'ville_id' => fn (array $attrs) => Stade::find($attrs['stade_id'])?->ville_id,
            'user_id' => null,
        ];
    }

    public function ownedBy($user): static
    {
        return $this->state(fn () => ['user_id' => is_object($user) ? $user->id : $user]);
    }
}
