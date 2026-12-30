import { useDeleteItem } from '../Utils/hooks';
import DataTableTemplate from '../Utils/DataTableTemplate';
import PdfPrintButton from '../Utils/PdfPrintButton';
import DetailsButton from '../Utils/DetailsButton';
import UpdateButton from '../Utils/UpdateButton';
import DeleteButton from '../Utils/DeleteButton';
import { useMatchRows, matchColumns, MatchCard, MATCH_SEARCH_FIELDS, MATCH_DELETE_MESSAGE } from '../Matche/matchRows';
import 'primereact/resources/themes/lara-dark-indigo/theme.css';
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';
import 'primeflex/primeflex.css';

function RapportListe() {
    const { rows, loading, competitions, categories } = useMatchRows();
    const { handleDelete, loadingDelete, itemIdToDelete } = useDeleteItem('/matche', '/dashboard/DeletedMatche');

    const actions = (row) => (
        <>
            <DetailsButton matchId={row.id} className="rounded p-button btn-warning p-button-sm" tooltip="عرض تفاصيل التقرير">
                التفاصيل
            </DetailsButton>
            <PdfPrintButton
                matchId={row.id}
                homeClubName={row.homeName}
                awayClubName={row.awayName}
                matchDate={row.date ? row.date.toISOString().split('T')[0] : 'no-date'}
                whence="rapportListe"
                className="rounded p-button-success p-button-sm"
                tooltip="طباعة التقرير"
            >
                طباعة
            </PdfPrintButton>
            <UpdateButton itemId={row.id} updatePath="/dashboard/updateMatche" tooltip="تعديل التقرير" />
            <DeleteButton
                itemId={row.id}
                onDelete={handleDelete}
                loading={loadingDelete}
                loadingItemId={itemIdToDelete}
                loadingIcon="fa-solid fa-spinner fa-spin text-danger"
                tooltip="حذف التقرير"
                confirmMessage={<><b>{row.homeName} {row.score1} – {row.score2} {row.awayName}</b> ({row.dateText})<br />{MATCH_DELETE_MESSAGE}</>}
            />
        </>
    );

    const columns = [
        ...matchColumns({ competitions, categories }),
        {
            field: 'actions', header: 'الإجراءات',
            body: (r) => <div className="flex gap-1 align-items-center justify-content-center flex-wrap">{actions(r)}</div>,
            style: { minWidth: '250px', textAlign: 'center' },
        },
    ];

    return (
        <DataTableTemplate
            title="قائمة التقارير"
            data={rows}
            columns={columns}
            loading={loading}
            addButtonLabel="إضافة تقرير"
            addButtonPath="/dashboard/addRapport"
            globalSearchFields={MATCH_SEARCH_FIELDS}
            emptyMessage="لا توجد تقارير بعد"
            mobileCard={(r) => <MatchCard row={r} actions={actions(r)} />}
        />
    );
}

export default RapportListe;
