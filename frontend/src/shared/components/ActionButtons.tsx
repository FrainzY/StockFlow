interface ActionButtonsProps {
    onEdit: () => void;
    onToggleStatus: () => void;
    isActive: boolean;
    isPending?: boolean;
}

const ActionButtons = ({
    onEdit,
    onToggleStatus,
    isActive,
    isPending = false,
}: ActionButtonsProps) => {
    return (
        <div className="flex items-center gap-2">
            <button
                type="button"
                onClick={onEdit}
                disabled={isPending}
                className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-600 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
                Edit
            </button>

            <button
                type="button"
                onClick={onToggleStatus}
                disabled={isPending}
                className={`rounded-lg px-3 py-2 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                    isActive
                        ? "bg-red-50 text-red-600 hover:bg-red-100"
                        : "bg-green-50 text-green-600 hover:bg-green-100"
                }`}
            >
                {isActive ? "Deactivate" : "Activate"}
            </button>
        </div>
    );
};

export default ActionButtons;
