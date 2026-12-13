import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "../../i18n/language";

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

function Pagination({ page, totalPages, onChange }: PaginationProps) {
  const { t } = useLanguage();
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter((number) => number === 1 || number === totalPages || Math.abs(number - page) <= 2);

  return (
    <nav aria-label={t("Pagination")} className="mt-10 flex flex-wrap items-center justify-center gap-2">
      <button type="button" aria-label={t("Previous page")} disabled={page <= 1} onClick={() => onChange(page - 1)} className="rounded-lg p-2.5 hover:bg-white/10 disabled:opacity-25">
        <ChevronLeft size={21} />
      </button>
      {pages.map((number, index) => (
        <div key={number} className="flex items-center gap-2">
          {index > 0 && number - pages[index - 1] > 1 && <span className="text-white/40">...</span>}
          <button
            type="button"
            aria-current={page === number ? "page" : undefined}
            onClick={() => onChange(number)}
            className={`h-10 min-w-10
                            rounded-lg text-sm transition-colors ${page === number ? "bg-white text-black font-semibold" : "text-white/50 hover:bg-white/10 hover:text-white"}`}>
            {number}
          </button>
        </div>
      ))}
      <button type="button" aria-label={t("Next page")} disabled={page >= totalPages} onClick={() => onChange(page + 1)} className="rounded-lg p-2.5 hover:bg-white/10 disabled:opacity-25">
        <ChevronRight size={21} />
      </button>
    </nav>
  );
}

export default Pagination;
