import { useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { useLanguage } from "../../i18n/language";

interface FilterOption {
  label: string;
  value: string;
}

interface FilterGroupProps {
  title: string;
  options: FilterOption[];
  selected: string[];
  onChange: (value: string) => void;
  defaultOpen?: boolean;
}

function FilterGroup({ title, options, selected, onChange, defaultOpen = false }: FilterGroupProps) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-t border-white/10">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-12 w-full items-center justify-between px-1 text-sm font-semibold">
        <span>{title}</span>
        <ChevronDown size={18} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mb-3 flex flex-col gap-1 animate-menu-in">
          {options.map((option) => {
            const active = selected.includes(option.value);

            return (
              <label
                key={option.value}
                className={`flex cursor-pointer
                                    items-center gap-3 rounded-lg
                                    px-3 py-2.5 text-sm
                                    transition-colors hover:bg-white/5 ${active ? "text-white" : "text-white/55"}`}>
                <input type="checkbox" checked={active} onChange={() => onChange(option.value)} className="peer sr-only" />
                <span
                  className={`flex h-[18px]
                                        w-[18px] shrink-0 items-center
                                        justify-center rounded
                                        border
                                        peer-focus-visible:ring-2
                                        peer-focus-visible:ring-epic-blue ${active ? "border-epic-blue bg-epic-blue" : "border-white/40"}`}>
                  {active && <Check size={14} strokeWidth={3} className="text-black" />}
                </span>
                {t(option.label)}
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default FilterGroup;
