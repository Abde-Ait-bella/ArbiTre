<?php

namespace App\Http\Requests;

use App\Support\PasswordRules;
use Illuminate\Foundation\Http\FormRequest;

class UpdatePasswordRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     *
     * @return bool
     */
    public function authorize()
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array
     */
    public function rules()
    {
        return [
            'email' => 'required|email',
            'resetToken' => 'required|string',
            'password' => PasswordRules::rules(),
        ];
    }

    public function messages()
    {
        return PasswordRules::messages() + [
            'resetToken.required' => 'رابط إعادة التعيين غير صالح',
        ];
    }
}
