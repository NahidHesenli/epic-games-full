import type { SystemSpecs } from "../../types/gameDetails";
import { useLanguage } from "../../i18n/language";

interface RequirementsProps {
  minimum: SystemSpecs;
  recommended: SystemSpecs;
  languages?: string[];
  sourceUrl?: string;
}

const fields: {
  key: keyof SystemSpecs;
  label: string;
}[] = [
  { key: "os", label: "OS" },
  { key: "processor", label: "Processor" },
  { key: "memory", label: "Memory" },
  { key: "graphics", label: "Graphics" },
  { key: "storage", label: "Storage" },
  { key: "directX", label: "DirectX" }
];

function SpecsColumn({ title, specs }: { title: string; specs: SystemSpecs }) {
  const { t } = useLanguage();
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <h3 className="font-semibold text-white/60">{title}</h3>
      {fields.map((field) => (
        <div key={field.key} className="flex flex-col gap-2">
          <span className="text-sm text-white/45">{t(field.label)}</span>
          <span className="text-sm leading-relaxed">{specs[field.key] ?? "—"}</span>
        </div>
      ))}
    </div>
  );
}

function SystemRequirements({ minimum, recommended, languages, sourceUrl }: RequirementsProps) {
  const { t } = useLanguage();
  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-2xl font-semibold">{t("Specifications")}</h2>
      <div className="rounded-xl bg-[#202024] p-5 sm:p-8">
        <div className="mb-8 border-b border-white/10">
          <span className="inline-block border-b-2 border-white pb-4 text-sm font-semibold">Windows</span>
        </div>
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2">
          <SpecsColumn title={t("Minimum")} specs={minimum} />
          <SpecsColumn title={t("Recommended")} specs={recommended} />
        </div>
        {!!languages?.length && (
          <div className="mt-10 border-t border-white/10 pt-6">
            <h3 className="mb-3 text-sm text-white/50">{t("Languages Supported")}</h3>
            <p className="text-sm leading-7">{languages.join(", ")}</p>
          </div>
        )}
        {sourceUrl && (
          <p className="mt-7 text-xs leading-5 text-white/50">
            {t("Publisher-listed PC requirements.")}{" "}
            <a className="underline" href={sourceUrl} target="_blank" rel="noopener noreferrer">
              {t("Official listing")}
            </a>
            {t(". Actual installation size and platform support may change.")}
          </p>
        )}
      </div>
    </section>
  );
}

export default SystemRequirements;
