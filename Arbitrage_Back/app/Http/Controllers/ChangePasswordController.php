<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdatePasswordRequest;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Symfony\Component\HttpFoundation\Response;

class ChangePasswordController extends Controller
{
    public function passwordResetProcess(UpdatePasswordRequest $request)
    {
        $row = DB::table('password_reset_tokens')->where('email', $request->email)->first();

        $valid = $row
            && hash_equals($row->token, hash('sha256', (string) $request->resetToken))
            && Carbon::parse($row->created_at)->addMinutes(PasswordResetRequestController::TOKEN_TTL_MINUTES)->isFuture();

        if (!$valid) {
            return response()->json([
                'error' => 'رابط إعادة التعيين غير صالح أو منتهي الصلاحية، اطلب رابطا جديدا',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $user = User::where('email', $request->email)->first();
        if ($user) {
            $user->update(['password' => Hash::make($request->password)]);
        }

        // Le lien ne sert qu'une fois
        DB::table('password_reset_tokens')->where('email', $request->email)->delete();

        return response()->json([
            'data' => 'تم تحديث كلمة المرور',
        ], Response::HTTP_CREATED);
    }
}
