// Règle unique du mot de passe, identique au backend (App\Support\PasswordRules) :
// 8 caractères, au moins une lettre et un chiffre (lettres et chiffres arabes acceptés).
export const PASSWORD_RULE = "8 أحرف على الأقل، تحتوي على حرف ورقم";

export const email_pattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Renvoie le message d'erreur, ou null si le mot de passe respecte la règle
export const passwordError = (password) => {
    if (!password) return "ادخل الرمز السري";
    if (password.length < 8) return "الرمز السري يجب أن يتكون من 8 أحرف على الأقل";
    if (!/\p{L}/u.test(password)) return "الرمز السري يجب أن يحتوي على حرف واحد على الأقل";
    if (!/\p{N}/u.test(password)) return "الرمز السري يجب أن يحتوي على رقم واحد على الأقل";
    return null;
};

export const confirmationError = (password, confirmation) => {
    if (!confirmation) return "أعد كتابة الرمز السري";
    if (confirmation !== password) return "تأكيد الرمز السري غير مطابق";
    return null;
};

// Erreurs 422 de Laravel -> { champ: premier message }
export const backendFieldErrors = (response) => {
    const errors = {};
    for (const field in response?.data?.errors || {}) {
        errors[field] = response.data.errors[field][0];
    }
    return errors;
};
