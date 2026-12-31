import { useDeleteItem } from '../Utils/hooks';
import DataTableTemplate from '../Utils/DataTableTemplate';
import { DropdownFilterComponent } from '../Utils/FilterComponents';
import UpdateButton from '../Utils/UpdateButton';
import DeleteButton from '../Utils/DeleteButton';
import { useMatchRows, matchColumns, MatchCard, MATCH_SEARCH_FIELDS, MATCH_DELETE_MESSAGE } from './matchRows';
import 'react-loading-skeleton/dist/skeleton.css';
import 'primereact/resources/themes/lara-dark-indigo/theme.css';
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';
import 'primeflex/primeflex.css';

function Matches() {
    const { rows, loading, competitions, categories, villes } = useMatchRows();
    const { handleDelete, loadingDelete, itemIdToDelete } = useDeleteItem('/matche', '/dashboard/DeletedMatche');

    const actions = (row) => (
        <>
            <UpdateButton itemId={row.id} updatePath="/dashboard/updateMatche" tooltip="تعديل المباراة" />
            <DeleteButton
                itemId={row.id}
                onDelete={handleDelete}
                loading={loadingDelete}
                loadingItemId={itemIdToDelete}
                loadingIcon="fa-solid fa-spinner fa-spin text-danger"
                tooltip="حذف المباراة"
                confirmMessage={<><b>{row.homeName} {row.score1} – {row.score2} {row.awayName}</b> ({row.dateText})<br />{MATCH_DELETE_MESSAGE}</>}
            />
        </>
    );

    const columns = [
        ...matchColumns({ competitions, categories }),
        {
            field: 'ville', header: 'المدينة', filterable: true,
            filterElement: (o) => <DropdownFilterComponent options={o} items={(villes || []).map((v) => ({ label: v.nom, value: v.nom }))} placeholder="المدينة" />,
            style: { minWidth: '110px', textAlign: 'right' },
        },
        {
            field: 'actions', header: 'الإجراءات',
            body: (r) => <div className="flex gap-1 justify-content-center">{actions(r)}</div>,
            style: { width: '110px', textAlign: 'center' },
        },
    ];

    return (
        <DataTableTemplate
            title="قائمة المباريات"
            data={rows}
            columns={columns}
            loading={loading}
            addButtonLabel="إضافة مباراة"
            addButtonPath="/dashboard/addMatche"
            globalSearchFields={MATCH_SEARCH_FIELDS}
            emptyMessage="لا توجد مباريات بعد"
            mobileCard={(r) => <MatchCard row={r} actions={actions(r)} />}
        />
    );
}

export default Matches;
