import { useState } from 'react';
import { Button } from 'primereact/button';
import { ConfirmDialog } from 'primereact/confirmdialog';
import '../../style/ux.css';

/**
 * Bouton de suppression : demande toujours une confirmation avant d'appeler onDelete.
 * confirmMessage permet de préciser ce qui sera supprimé (ex. un match et ses événements).
 */
const DeleteButton = ({
    itemId,
    onDelete,
    loading = false,
    loadingItemId = null,
    className = "p-button-danger p-button-text p-button-rounded",
    icon = "pi pi-trash",
    loadingIcon = "pi pi-spin pi-spinner",
    tooltip = "حذف",
    disabled = false,
    confirmMessage = 'هل تريد حذف هذا العنصر نهائياً؟ لا يمكن التراجع عن هذه العملية.',
}) => {
    const [open, setOpen] = useState(false);
    const isCurrentItemLoading = loading && loadingItemId === itemId;

    return (
        <>
            <Button
                icon={isCurrentItemLoading ? loadingIcon : icon}
                className={className}
                onClick={() => setOpen(true)}
                tooltip={tooltip}
                tooltipOptions={{ position: 'top', className: 'roboto-tooltip' }}
                disabled={disabled || isCurrentItemLoading}
                aria-label={tooltip}
            />
            <ConfirmDialog
                visible={open}
                onHide={() => setOpen(false)}
                header="تأكيد الحذف"
                message={confirmMessage}
                icon="pi pi-exclamation-triangle"
                acceptLabel="حذف"
                rejectLabel="إلغاء"
                acceptClassName="ux-btn-danger"
                rejectClassName="ux-btn-ghost"
                className="ux-confirm"
                defaultFocus="reject"
                accept={() => onDelete(itemId)}
            />
        </>
    );
};

export default DeleteButton;
