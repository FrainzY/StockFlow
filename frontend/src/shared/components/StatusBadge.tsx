
interface StatusBadgeProps {
    isActive: boolean;
}

const StatusBadge = ({ isActive }: StatusBadgeProps) => {
    return (
        <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isActive
                    ? "bg-green-50 text-green-600"
                    : "bg-slate-100 text-slate-600"
            }`}
        >
            {isActive ? "Active" : "Inactive"}
        </span>
    );
};

export default StatusBadge;
