import HeroSlider from "../../components/HeroSlider/HeroSlider";
import GameCarousel from "../../components/GameCarousel/GameCarousel";
import FreeGames from "../../components/FreeGames/FreeGames";
import ExploreCategories from "../../components/ExploreCategories/ExploreCategories";
import { toFeaturedGame, useGetHomepageQuery } from "../../features/games/gamesApi";
import { useLanguage } from "../../i18n/language";

function Discover() {
  const { t } = useLanguage();
  const { data, isLoading, isError, refetch } = useGetHomepageQuery();
  const sections = [...(data?.sections ?? [])].sort((a, b) => a.displayOrder - b.displayOrder);
  const firstFreeSectionIndex = sections.findIndex((section) => section.sectionType === 5 || section.sectionType === 6);

  return (
    <div className="flex flex-col gap-12 pb-16 lg:gap-16">
      <HeroSlider />
      {isLoading && <div className="h-72 animate-pulse rounded-xl bg-white/5" />}
      {isError && (
        <div className="rounded-xl bg-white/5 p-8 text-center">
          <p className="text-white/60">{t("Unable to load the store homepage.")}</p>
          <button onClick={() => refetch()} className="mt-4 rounded-lg bg-epic-blue px-5 py-2 text-black">
            {t("Try Again")}
          </button>
        </div>
      )}
      {sections.map((section, index) => {
        if (index === firstFreeSectionIndex) {
          return <FreeGames key={section.id} />;
        }
        if (section.sectionType === 5 || section.sectionType === 6 || section.games.length === 0) return null;
        return <GameCarousel key={section.id} title={section.title} games={section.games.map(toFeaturedGame)} />;
      })}
      <ExploreCategories />
    </div>
  );
}

export default Discover;
