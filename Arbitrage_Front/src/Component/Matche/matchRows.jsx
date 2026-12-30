import { useMemo } from 'react';
import { useDataFetching } from '../Utils/hooks';
import { AuthUser } from '../../AuthContext';
import { TextFilterComponent, DateFilterComponent, DropdownFilterComponent } from '../Utils/FilterComponents';

// Données communes aux listes « المباريات » et « التقارير ».

export const formatDate = (d) => (d instanceof Date
    ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
    : '');

/** Charge les matchs et les listes de référence, et prépare une ligne lisible par match. */
export function useMatchRows() {
    const { user } = AuthUser();
    const { data: allMatches, loading: l1 } = useDataFetching('/matche');
    const { data: clubs, loading: l2 } = useDataFetching('/club');
    const { data: villes, loading: l3 } = useDataFetching('/ville');
    const { data: competitions, loading: l4 } = useDataFetching('/competition');
    const { data: categories, loading: l5 } = useDataFetching('/category');

    const rows = useMemo(() => {
        const byId = (list, id) => (list || []).find((x) => x.id === parseInt(id, 10));
        return (allMatches || [])
            // L'API ne renvoie déjà à un utilisateur que ses matchs ; le super_admin les voit tous
            .filter((m) => user?.role === 'super_admin' || parseInt(m.user_id, 10) === parseInt(user?.id, 10))
            .map((m) => {
                const home = byId(clubs, m.club_id_1);
                const away = byId(clubs, m.club_id_2);
                const date = m.date ? new Date(m.date) : null;
                const homeName = home?.nom || '—';
                const awayName = away?.nom || '—';
                return {
                    id: m.id,
                    date: date && !isNaN(date.getTime()) ? date : null,
                    dateText: formatDate(date),
                    homeName, awayName,
                    homeAbbr: home?.abbr || homeName,
                    awayAbbr: away?.abbr || awayName,
                    score1: m.result_club_1 ?? '',
                    score2: m.result_club_2 ?? '',
                    match: `${homeName} ${m.result_club_1}-${m.result_club_2} ${awayName}`,
                    competition: byId(competitions, m.competition_id)?.nom || '',
                    category: byId(categories, m.categorie_id)?.nom || '',
                    ville: byId(villes, m.ville_id)?.nom || '',
                    originalData: m,
                };
            })
            .sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0)); // plus récent d'abord
    }, [allMatches, clubs, villes, competitions, categories, user]);

    return { rows, loading: l1 || l2 || l3 || l4 || l5, competitions, categories, villes };
}

/** « Domicile  1 – 0  Extérieur » : lisible en un coup d'œil, dans le sens de lecture arabe. */
export function MatchCell({ row }) {
    return (
        <div className="ux-match">
            <span className="t right">{row.homeName}<small>{row.homeAbbr}</small></span>
            <span className="ux-score" aria-label={`النتيجة ${row.score1} مقابل ${row.score2}`}>{row.score2} – {row.score1}</span>
            <span className="t left">{row.awayName}<small>{row.awayAbbr}</small></span>
        </div>
    );
}

/** Colonnes partagées : date, match (équipes + score), compétition, catégorie. */
export function matchColumns({ competitions, categories }) {
    return [
        {
            field: 'date', header: 'التاريخ', sortable: true, filterable: true,
            filterElement: (o) => <DateFilterComponent options={o} placeholder="بحث بالتاريخ" />,
            body: (r) => r.dateText, style: { width: '120px', textAlign: 'right' },
        },
        {
            field: 'match', header: 'المباراة', filterable: true,
            filterElement: (o) => <TextFilterComponent options={o} placeholder="اسم فريق" />,
            body: (r) => <MatchCell row={r} />, style: { minWidth: '260px', textAlign: 'center' },
        },
        {
            field: 'competition', header: 'المنافسة', filterable: true,
            filterElement: (o) => <DropdownFilterComponent options={o} items={(competitions || []).map((c) => ({ label: c.nom, value: c.nom }))} placeholder="المنافسة" />,
            style: { minWidth: '130px', textAlign: 'right' },
        },
        {
            field: 'category', header: 'الفئة', filterable: true,
            filterElement: (o) => <DropdownFilterComponent options={o} items={(categories || []).map((c) => ({ label: c.nom, value: c.nom }))} placeholder="الفئة" />,
            style: { minWidth: '100px', textAlign: 'right' },
        },
    ];
}

export const MATCH_SEARCH_FIELDS = ['dateText', 'homeName', 'awayName', 'homeAbbr', 'awayAbbr', 'competition', 'category', 'ville'];

/** Carte d'un match sur téléphone. */
export function MatchCard({ row, actions }) {
    return (
        <>
            <MatchCell row={row} />
            <div className="ux-card-meta">
                <span><i className="pi pi-calendar" /> {row.dateText}</span>
                {row.competition && <span>{row.competition}</span>}
                {row.category && <span>{row.category}</span>}
                {row.ville && <span><i className="pi pi-map-marker" /> {row.ville}</span>}
            </div>
            <div className="ux-card-actions">{actions}</div>
        </>
    );
}

export const MATCH_DELETE_MESSAGE = 'هل تريد حذف هذه المباراة نهائياً؟ سيتم أيضاً حذف كل أحداثها (الأهداف، البطاقات، التبديلات وضربات الترجيح). لا يمكن التراجع عن هذه العملية.';
