import { useEffect, useMemo, useState } from "react";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, PointElement, LineElement, Filler, ArcElement } from 'chart.js';
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { Link } from "react-router-dom";
import Skeleton, { SkeletonTheme } from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { axiosClinet } from "../Api/axios";
import { AuthUser } from "../AuthContext";
import ImageYellow from "../../public/img/png/yellow-card.png";
import ImageRed from "../../public/img/png/red-card.png";
import ImageMatche from "../../public/img/png/matche.png";
import ImageBalance from "../../public/img/png/balance.png";
import Palestine from "../../public/img/png/palistaine.png";
import imgPdf from "../../public/img/png/pngdow.png";
import imgWord from "../../public/img/png/word.png";
import "../style/HomeDashboard.scss";
import "../style/ux.css";

ChartJS.register(ArcElement, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Filler, Legend);

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'];
const PALETTE = ['#f5b301', '#e5484d', '#5fb7ff', '#7fd8a4', '#c58af9', '#ff8f40', '#4dd4c6', '#d9e802'];
const FONT = { family: 'Cairo' };
const list = (r) => (Array.isArray(r.data) ? r.data : r.data?.data || []);

// Options communes : textes lisibles sur fond sombre, axes en entiers
const axisOptions = (title) => ({
    responsive: true,
    maintainAspectRatio: false,
    layout: { padding: { left: 16, right: 8 } },
    scales: {
        x: { reverse: true, ticks: { color: '#e8e9ef', font: FONT }, grid: { color: 'rgba(255,255,255,.05)' } }, // janvier à droite (lecture arabe)
        y: { beginAtZero: true, position: 'right', ticks: { color: '#a3a8bd', font: FONT, precision: 0 }, grid: { color: 'rgba(255,255,255,.07)' } },
    },
    plugins: {
        title: { display: true, text: title, color: '#fff', font: { ...FONT, size: 20, weight: 'bold' } },
        legend: { rtl: true, labels: { color: '#c9cddb', font: { ...FONT, size: 14 } } },
        tooltip: { rtl: true, titleFont: FONT, bodyFont: FONT },
    },
});
const roundOptions = (title) => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
        title: { display: true, text: title, color: '#fff', font: { ...FONT, size: 20, weight: 'bold' } },
        legend: { position: 'bottom', rtl: true, labels: { color: '#c9cddb', font: { ...FONT, size: 14 }, padding: 14 } },
        tooltip: { rtl: true, titleFont: FONT, bodyFont: FONT },
    },
});

function StatCard({ img, label, value, loading }) {
    return (
        <div className="mt-4 col-sm-6 col-xl-4">
            <div className="d-flex align-items-center justify-content-around bg-secondary p-4 rounded">
                <img src={img} style={{ height: '70px' }} alt="" />
                <div className="ms-lg-3 text-center">
                    <p className="mb-2 fw-bold fs-7">{label}</p>
                    {loading
                        ? <SkeletonTheme baseColor="#3a3f5c" highlightColor="#6C7293"><Skeleton height={30} width={40} /></SkeletonTheme>
                        : <h3 className="mb-0 text-white fw-bold">{value}</h3>}
                </div>
            </div>
        </div>
    );
}

function ChartCard({ loading, empty, height = 280, children }) {
    return (
        <div className="p-4 rounded bg-secondary" style={{ height: height + 48 }}>
            {loading ? (
                <SkeletonTheme baseColor="#3a3f5c" highlightColor="#6C7293"><Skeleton height={height} /></SkeletonTheme>
            ) : empty ? (
                <div className="ux-empty" style={{ height }}>
                    <i className="pi pi-chart-bar" aria-hidden="true" />
                    <b>لا توجد مباريات في هذه السنة</b>
                    <Link to="/dashboard/addMatche" className="ux-btn-primary"><i className="fa-solid fa-circle-plus" /> إضافة مباراة</Link>
                </div>
            ) : (
                <div style={{ height }}>{children}</div>
            )}
        </div>
    );
}

function DownloadCard({ href, download, img, title, hint }) {
    return (
        <div className="mt-4 col-sm-6 col-xl-4">
            <a href={href} download={download} className="text-decoration-none">
                <div className="d-flex align-items-center gap-3 bg-secondary p-3 rounded h-100">
                    <img src={img} style={{ height: '56px' }} alt="" />
                    <div className="flex-grow-1">
                        <p className="mb-0 fw-bold fs-5 text-white">{title}</p>
                        <small style={{ color: '#a3a8bd' }}>{hint}</small>
                    </div>
                    <i className="fa-solid fa-download fs-4" style={{ color: '#f5b301' }} aria-hidden="true" />
                </div>
            </a>
        </div>
    );
}

function Home() {
    const { user } = AuthUser();
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [season, setSeason] = useState(null);

    useEffect(() => {
        if (!user) return;
        Promise.all(['/matche', '/avertissement', '/competition', '/category'].map((u) => axiosClinet.get(u).then(list)))
            .then(([matches, averts, competitions, categories]) => {
                const mine = (uid) => user.role === 'super_admin' || parseInt(uid, 10) === parseInt(user.id, 10);
                setData({ matches: matches.filter((m) => mine(m.user_id)), averts, competitions, categories });
            })
            .catch((e) => setError(e.response?.status === 429 ? 'طلبات كثيرة في وقت قصير. انتظر دقيقة ثم أعد تحميل الصفحة.' : 'تعذر تحميل الإحصائيات. أعد تحميل الصفحة.'));
    }, [user]);

    // Années disponibles : celles qui ont des matchs, plus l'année en cours
    const years = useMemo(() => {
        const set = new Set([new Date().getFullYear()]);
        (data?.matches || []).forEach((m) => { const y = new Date(m.date).getFullYear(); if (!isNaN(y)) set.add(y); });
        return [...set].sort((a, b) => b - a);
    }, [data]);
    // Par défaut : l'année la plus récente qui contient des matchs
    const year = season ?? (data?.matches?.length ? Math.max(...data.matches.map((m) => new Date(m.date).getFullYear()).filter((y) => !isNaN(y))) : new Date().getFullYear());

    const stats = useMemo(() => {
        if (!data) return null;
        const matches = data.matches.filter((m) => new Date(m.date).getFullYear() === year);
        const ids = new Set(matches.map((m) => m.id));
        const monthOf = new Map(matches.map((m) => [m.id, new Date(m.date).getMonth()]));
        const cards = data.averts.filter((a) => ids.has(parseInt(a.matche_id, 10)));
        const perMonth = (rows) => MONTHS.map((_, i) => rows.filter((x) => x === i).length);
        const countBy = (refs, key) => {
            const known = refs.map((r) => ({ label: r.nom, n: matches.filter((m) => parseInt(m[key], 10) === r.id).length })).filter((x) => x.n > 0);
            return { labels: known.map((x) => x.label), values: known.map((x) => x.n) };
        };
        return {
            matches,
            yellow: cards.filter((a) => a.type === 'G').length,
            red: cards.filter((a) => a.type === 'R').length,
            matchesPerMonth: perMonth(matches.map((m) => new Date(m.date).getMonth())),
            yellowPerMonth: perMonth(cards.filter((a) => a.type === 'G').map((a) => monthOf.get(parseInt(a.matche_id, 10)))),
            redPerMonth: perMonth(cards.filter((a) => a.type === 'R').map((a) => monthOf.get(parseInt(a.matche_id, 10)))),
            competitions: countBy(data.competitions, 'competition_id'),
            categories: countBy(data.categories, 'categorie_id'),
        };
    }, [data, year]);

    const loading = !stats && !error;
    const empty = stats && stats.matches.length === 0;
    const round = (s) => ({ labels: s.labels, datasets: [{ label: 'عدد المباريات', data: s.values, backgroundColor: PALETTE, borderColor: '#191c24', borderWidth: 2 }] });

    return (
        <div className="px-4 pt-4 container-fluid">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                <h1 className="mb-0 text-white fw-bold" style={{ fontSize: 24 }}>إحصائيات سنة {year}</h1>
                <label className="d-flex align-items-center gap-2 mb-0" style={{ color: '#c9cddb' }}>
                    السنة
                    <select className="form-select" style={{ width: 130 }} value={year} onChange={(e) => setSeason(parseInt(e.target.value, 10))}>
                        {years.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                </label>
            </div>
            {error && <div className="mt-3 p-3 rounded" style={{ background: '#3a1d20', color: '#ff8b8e' }} role="alert">{error}</div>}

            <div className="row">
                <StatCard img={ImageMatche} label="عدد المباريات" value={stats?.matches.length} loading={loading} />
                <StatCard img={ImageYellow} label="عدد البطاقات الصفراء" value={stats?.yellow} loading={loading} />
                <StatCard img={ImageRed} label="عدد البطاقات الحمراء" value={stats?.red} loading={loading} />
            </div>

            <div className="row">
                <div className="mt-4 col-md-6">
                    <ChartCard loading={loading} empty={empty}>
                        {stats && <Line options={axisOptions('المباريات حسب الشهر')} data={{
                            labels: MONTHS,
                            datasets: [{ fill: true, label: 'عدد المباريات', data: stats.matchesPerMonth, borderColor: '#5fb7ff', backgroundColor: 'rgba(95,183,255,.25)', tension: 0.3 }],
                        }} />}
                    </ChartCard>
                </div>
                <div className="mt-4 col-md-6">
                    <ChartCard loading={loading} empty={empty}>
                        {stats && <Bar options={axisOptions('البطاقات حسب الشهر')} data={{
                            labels: MONTHS,
                            datasets: [
                                { label: 'البطاقات الصفراء', data: stats.yellowPerMonth, backgroundColor: '#f5b301', borderRadius: 3 },
                                { label: 'البطاقات الحمراء', data: stats.redPerMonth, backgroundColor: '#e5484d', borderRadius: 3 },
                            ],
                        }} />}
                    </ChartCard>
                </div>
                <div className="mt-4 col-md-6">
                    <ChartCard loading={loading} empty={empty} height={320}>
                        {stats && <Doughnut options={roundOptions('المنافسات')} data={round(stats.competitions)} />}
                    </ChartCard>
                </div>
                <div className="mt-4 col-md-6">
                    <ChartCard loading={loading} empty={empty} height={320}>
                        {stats && <Doughnut options={roundOptions('الفئات')} data={round(stats.categories)} />}
                    </ChartCard>
                </div>
            </div>

            <div className="d-flex align-items-center justify-content-around bg-secondary mt-4 p-4 rounded" style={{ fontFamily: 'Amiri Quran' }}>
                <img src={ImageBalance} style={{ height: '42px' }} alt="" />
                <p className="mb-0 text-white text-center fs-5">"وَإِذَا حَكَمْتُم بَيْنَ النَّاسِ أَن تَحْكُمُوا بِالْعَدْلِ"</p>
            </div>

            <h2 className="mt-4 mb-0 text-white fw-bold" style={{ fontSize: 19 }}>وثائق مفيدة</h2>
            <div className="row">
                <DownloadCard href="files/transport.pdf" download="المسافة بالكيلومتر بين المدن المنضوية تحت لواء عصبة سوس لكرة القدم 2016-2017"
                    img={imgPdf} title="تعويضات التنقل" hint="تحميل ملف PDF" />
                <DownloadCard href="files/Rapport.docx" download="rapport du match format exploitable"
                    img={imgWord} title="نموذج التقرير" hint="تحميل ملف Word قابل للتعديل" />
                <DownloadCard href="files/reçu.pdf" download="توصيل" img={imgPdf} title="نموذج التوصيل" hint="تحميل ملف PDF" />
            </div>

            <div className="d-flex align-items-center justify-content-around bg-white mt-4 p-2 rounded" style={{ fontFamily: 'El Messiri', color: 'red' }}>
                <img src={Palestine} style={{ height: '45px' }} alt="" />
                <p className="mb-0 text-center">" بلادهم عرضة للضّياع وأمّتهم عرضة للفنا "</p>
            </div>
        </div>
    );
}

export default Home;
