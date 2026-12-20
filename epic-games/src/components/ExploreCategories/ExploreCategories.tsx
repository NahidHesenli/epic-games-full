import MediaImage from "../MediaImage/MediaImage";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Swords, Compass, Shield, Brain, Flag, Ghost, Gamepad2, ChevronRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useGetCategoriesQuery } from "../../features/games/gamesApi";
import type { Category as GameCategory } from "../../types/backend";
import { useLanguage } from "../../i18n/language";

const categoryIcons: Record<string, LucideIcon> = {
  action: Swords,
  adventure: Compass,
  rpg: Shield,
  strategy: Brain,
  racing: Flag,
  horror: Ghost
};

function CategoryCard({ category }: { category: GameCategory }) {
  const { t } = useLanguage();
  const name = t(category.name);
  const [imageError, setImageError] = useState(false);

  const Icon = categoryIcons[category.slug] ?? Gamepad2;

  return (
    <Link to={`/browse/genre/${encodeURIComponent(category.slug)}`} className="group flex min-w-0 flex-col items-center gap-4 overflow-hidden hover:bg-[#303034]">
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg">
        {imageError ? (
          <Icon size={48} strokeWidth={1.3} className="text-white/50 transition-all duration-300 group-hover:text-epic-blue" />
        ) : (
          <MediaImage src={category.image ?? ""} alt={name} loading="lazy" onError={() => setImageError(true)} className="h-full w-full rounded-lg object-cover group-hover:scale-105" />
        )}
      </div>
      <h3 className="text-base font-semibold sm:text-lg">{name}</h3>
    </Link>
  );
}

function ExploreCategories() {
  const { t } = useLanguage();
  const { data: categories = [], isLoading, isError, refetch } = useGetCategoriesQuery();

  return (
    <section className="flex flex-col gap-5">
      <Link to="/browse" className="group flex w-fit items-center gap-2">
        <h2 className="text-xl font-semibold tracking-tight md:text-2xl">{t("Explore Categories")}</h2>
        <ChevronRight size={21} className="transition-transform group-hover:translate-x-1" />
      </Link>
      {isLoading ? (
        <div className="grid animate-pulse grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[4/3] rounded-xl bg-white/5" />
          ))}
        </div>
      ) : isError ? (
        <button onClick={() => refetch()} className="rounded-xl bg-white/5 p-6 text-sm text-white/60 hover:bg-white/10">
          {t("Unable to load categories. Try Again")}
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {categories.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
      )}
    </section>
  );
}

export default ExploreCategories;
