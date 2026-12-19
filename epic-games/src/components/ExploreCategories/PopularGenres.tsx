import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Gamepad2 } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import "swiper/css";
import { useGetCategoriesQuery, useGetGamesQuery } from "../../features/games/gamesApi";
import { useLanguage } from "../../i18n/language";
import type { Category } from "../../types/backend";
import { backendMediaUrl } from "../../utils/backendMedia";
import MediaImage from "../MediaImage/MediaImage";

const featuredGenres = ["action", "adventure", "casual", "rpg"];
const coverLayers = [
  "left-1/2 top-0 z-10 h-full w-[46%] -translate-x-1/2 shadow-xl",
  "left-[4%] top-[9%] h-[85%] w-[38%] -rotate-3 brightness-75",
  "right-[4%] top-[9%] h-[85%] w-[38%] rotate-3 brightness-75",
];

function GenreCard({ category, artOffset }: { category: Category; artOffset: number }) {
  const { t } = useLanguage();
  const { currentData } = useGetGamesQuery({ category: category.slug, pageSize: 12, sort: "newest" });
  const [brokenImages, setBrokenImages] = useState<string[]>([]);
  const covers = currentData?.items.map((game) => game.cover || game.banner) ?? [];
  const usableCovers = [...new Set(covers)].filter((url): url is string => !!url && !brokenImages.includes(url));
  const start = Math.min(artOffset, Math.max(0, usableCovers.length - 3));
  const artwork = usableCovers.length ? usableCovers.slice(start, start + 3)
    : category.image && !brokenImages.includes(category.image) ? [category.image] : [];

  return (
    <Link to={`/browse/genre/${encodeURIComponent(category.slug)}`} className="group block w-full rounded-2xl border border-white/10 bg-[#202126] p-3 text-center transition-colors hover:bg-[#292a31] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white lg:p-5">
      <span aria-hidden="true" className="relative mx-auto flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-lg bg-gradient-to-b from-[#15171e] to-[#21242c]">
        {artwork.length ? artwork.map((url, index) => (
          <MediaImage key={url} src={backendMediaUrl(url)} alt="" loading="lazy" onError={() => setBrokenImages((previous) => [...previous, url])}
            className={`absolute rounded-md object-cover ${artwork.length === 1 ? "inset-0 h-full w-full" : coverLayers[index]}`} />
        )) : <Gamepad2 size={28} className="text-white/35" />}
      </span>
      <span className="mt-3 block truncate text-sm font-medium sm:text-base lg:mt-4">{t("{genre} Games", { genre: t(category.name) })}</span>
    </Link>
  );
}

export default function PopularGenres() {
  const { t } = useLanguage();
  const { data = [], isLoading } = useGetCategoriesQuery();
  const [carousel, setCarousel] = useState<SwiperInstance | null>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const availableGenres = data.filter((category) => category.gameCount > 0);
  const genres = [
    ...featuredGenres.flatMap((slug) => availableGenres.filter((category) => category.slug === slug)),
    ...availableGenres.filter((category) => !featuredGenres.includes(category.slug))
      .sort((a, b) => b.gameCount - a.gameCount || a.name.localeCompare(b.name))
  ].slice(0, 12);
  const updateEdges = (swiper: SwiperInstance) => setEdges({ start: swiper.isBeginning, end: swiper.isEnd });
  const button = "grid size-9 place-items-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30";

  if (!isLoading && !genres.length) return null;

  return (
    <section aria-labelledby="browse-popular-genres" className="mb-8 min-w-0 pt-3 lg:mb-12 lg:pt-6">
      <div className="mb-4 flex items-center justify-between gap-4 lg:mb-5">
        <h2 id="browse-popular-genres" className="text-2xl font-bold tracking-tight lg:text-4xl">{t("Popular Genres")}</h2>
        <div className="flex gap-2">
          <button type="button" aria-label={t("Previous genres")} disabled={edges.start} onClick={() => carousel?.slidePrev()} className={button}><ChevronLeft size={18} /></button>
          <button type="button" aria-label={t("Next genres")} disabled={edges.end} onClick={() => carousel?.slideNext()} className={button}><ChevronRight size={18} /></button>
        </div>
      </div>
      {isLoading ? <div className="h-32 animate-pulse rounded-xl bg-white/5" /> : (
        <Swiper slidesPerView={1.7} spaceBetween={10} watchOverflow breakpoints={{ 540: { slidesPerView: 2.6 }, 768: { slidesPerView: 3 }, 1024: { slidesPerView: 4, spaceBetween: 16 }, 1280: { slidesPerView: 4, spaceBetween: 20 } }}
          onSwiper={(swiper) => { setCarousel(swiper); updateEdges(swiper); }} onSlideChange={updateEdges} onResize={updateEdges}>
          {genres.map((category, index) => (
            <SwiperSlide key={category.id}><GenreCard category={category} artOffset={(index % 4) * 3} /></SwiperSlide>
          ))}
        </Swiper>
      )}
    </section>
  );
}
