import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import "swiper/css";
import GameCard from "../GameCard/GameCard";
import type { FeaturedGame } from "../../types/game";
import { useLanguage } from "../../i18n/language";

interface GameCarouselProps {
  title: string;
  games: FeaturedGame[];
}

function GameCarousel({ title, games }: GameCarouselProps) {
  const { t } = useLanguage();
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const updateEdges = (instance: SwiperInstance) => {
    setAtStart(instance.isBeginning);
    setAtEnd(instance.isEnd);
  };

  return (
    <section className="min-w-0">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-xl font-semibold tracking-tight md:text-2xl">{t(title)}</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={t("Previous games")}
            disabled={atStart}
            onClick={() => swiper?.slidePrev()}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 transition-colors hover:bg-white/10 disabled:cursor-default disabled:opacity-30">
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            aria-label={t("Next games")}
            disabled={atEnd}
            onClick={() => swiper?.slideNext()}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/5 transition-colors hover:bg-white/10 disabled:cursor-default disabled:opacity-30">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <Swiper
        className="game-carousel-swiper"
        slidesPerView={1.45}
        spaceBetween={16}
        grabCursor
        watchOverflow
        breakpoints={{
          540: { slidesPerView: 2.2 },
          768: { slidesPerView: 3 },
          1024: { slidesPerView: 4 },
          1280: { slidesPerView: 5 }
        }}
        onSwiper={(instance) => {
          setSwiper(instance);
          updateEdges(instance);
        }}
        onSlideChange={updateEdges}
        onResize={updateEdges}
        onBreakpoint={updateEdges}>
        {games.map((game) => (
          <SwiperSlide key={game.id} className="h-auto">
            <GameCard game={game} />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}

export default GameCarousel;
