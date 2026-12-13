import { Link } from "react-router-dom";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  actionLink?: string;
}

function EmptyState({ icon: Icon, title, description, actionLabel = "Browse Games", actionLink = "/browse" }: EmptyStateProps) {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center gap-5 px-5 text-center">
      <Icon size={70} strokeWidth={1} className="text-white/25" />
      <h2 className="text-2xl font-semibold">{title}</h2>
      {description && <p className="max-w-md text-sm leading-relaxed text-white/50">{description}</p>}
      <Link to={actionLink} className="mt-2 rounded-lg bg-epic-blue px-8 py-3.5 hover:bg-[#72d4ff]">
        {actionLabel}
      </Link>
    </div>
  );
}

export default EmptyState;
