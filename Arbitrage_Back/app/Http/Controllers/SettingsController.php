<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Support\PasswordRules;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class SettingsController extends Controller
{
    public function updatePassword(Request $request)
    {
        $request->validate([
            'old_password' => 'required|string',
            // Pas de champ de confirmation sur cette page
            'new_password' => array_merge(PasswordRules::rules(false), ['different:old_password']),
        ], PasswordRules::messages('new_password') + [
            'old_password.required' => 'ادخل الرمز السري الحالي',
            'new_password.different' => 'الرمز السري الجديد يجب أن يختلف عن الحالي',
        ]);

        $user = $request->user();
        if (!Hash::check($request->old_password, $user->password)) {
            return response()->json([
                "message" => 'الرمز السري الحالي غير صحيح',
            ], 400);
        }

        $user->password = Hash::make($request->new_password);
        $user->save();

        return response()->json([
            "message" => 'تم اعادة تعيين الرمز السري',
        ], 200);
    }

    public function updateName(Request $request)
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255', 'not_regex:/^\d+$/'],
        ], [
            'name.required' => 'ادخل الاسم',
            'name.max' => 'الاسم طويل جدا',
            'name.not_regex' => 'الاسم غير صحيح',
        ]);

        $user = $request->user();
        $user->name = trim($request->name);
        $user->save();

        return response()->json([
            "message" => 'تم تغيير الإسم',
        ], 200);
    }
}
