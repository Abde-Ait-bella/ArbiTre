import React from 'react';
import { Link } from 'react-router-dom';
import '../../style/ux.css';

// Mode limité d'un compte « pending » : il consulte le dashboard, mais n'enregistre rien
// tant que l'admin n'a pas accepté le compte. AuthContext vérifie le statut toutes les 30 s
// et débloque l'interface dès l'acceptation, sans rechargement.

const ADMIN_WHATSAPP = '+212681783861';
const whatsappLink = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
  'السلام عليكم، أنا حكم وسجلت في منصة ArbiTre وحسابي قيد المراجعة. المرجو تفعيله.'
)}`;

// Pages de saisie (addMatche, updateClub/3, change_password…). Les pages « added… » et
// « updated… » ne sont que des confirmations, d'où la majuscule exigée après add/update.
export const isWritePage = (pathname) =>
  /\/(add|update)[A-Z]/.test(pathname) || pathname.includes('/change_password');

export const PendingBanner = () => (
  <div className="ux-pending-banner" role="status">
    <i className="fa-solid fa-hourglass-half" aria-hidden="true"></i>
    <div>
      <b>حسابك قيد المراجعة</b>
      <span>يمكنك تصفح المنصة الآن. الإضافة والتعديل ستُفتح تلقائياً بمجرد قبول المشرف لحسابك.</span>
    </div>
    <a href={whatsappLink} target="_blank" rel="noreferrer" className="ux-pending-contact">
      <i className="fa-brands fa-whatsapp" aria-hidden="true"></i> تسريع القبول
    </a>
  </div>
);

export const PendingWriteNotice = () => (
  <div className="ux-empty">
    <i className="fa-solid fa-lock" aria-hidden="true"></i>
    <b>هذه الصفحة غير متاحة بعد</b>
    <span>لا يمكنك إضافة أو تعديل البيانات حتى يتم قبول حسابك. ستُفتح هذه الصفحة تلقائياً بعد القبول.</span>
    <Link to="/dashboard/home" className="px-4 py-2 ux-btn-primary">العودة إلى الرئيسية</Link>
  </div>
);
