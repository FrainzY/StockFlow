
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
    title: string;
    value: string | number;
    description: string;
    icon: LucideIcon;
    iconColor: string;
    iconBackground: string;
}

const StatCard = ({
    title,
    value,
    description,
    icon: Icon,
    iconColor,
    iconBackground,
}: StatCardProps) => {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                    {title}
                </p>

                <div className={`rounded-lg p-2 ${iconBackground}`}>
                    <Icon size={21} className={iconColor} />
                </div>
            </div>

            <h3 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
                {value}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
                {description}
            </p>
        </div>
    );
};

export default StatCard;
