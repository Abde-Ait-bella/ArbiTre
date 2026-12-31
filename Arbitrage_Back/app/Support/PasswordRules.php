<?php

namespace App\Support;

use Illuminate\Validation\Rules\Password;

/**
 * Règle unique du mot de passe (inscription, réinitialisation, paramètres) :
 * 8 caractères, au moins une lettre et un chiffre. Le frontend applique la même
 * règle dans src/Component/Utils/passwordRule.js.
 */
class PasswordRules
{
    public static function rules(bool $confirmed = true): array
    {
        $rules = ['required', 'string', Password::min(8)->letters()->numbers()];
        if ($confirmed) {
            $rules[] = 'confirmed';
        }
        return $rules;
    }

    public static function messages(string $field = 'password'): array
    {
        return [
            "$field.required" => 'ادخل الرمز السري',
            "$field.confirmed" => 'تأكيد الرمز السري غير مطابق',
            "$field.min" => 'الرمز السري يجب أن يتكون من 8 أحرف على الأقل',
            "$field.letters" => 'الرمز السري يجب أن يحتوي على حرف واحد على الأقل',
            "$field.numbers" => 'الرمز السري يجب أن يحتوي على رقم واحد على الأقل',
        ];
    }
}
