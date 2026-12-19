import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff, Maximize, Play, X } from "lucide-react";
import { Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import "swiper/css";
import MediaImage from "../MediaImage/MediaImage";
import type { GameMedia } from "../../types/gameDetails";
import { useLanguage } from "../../i18n/language";

interface GalleryProps {
  media: GameMedia[];
  title: string;
}

function GalleryImage({ src, className = "" }: { src: string; className?: string }) {
  const [failed, setFailed] = useState(false);

  return failed ? (
    <div className={`flex h-full w-full items-center justify-center bg-[#252529] ${className}`}>
      <ImageOff size={32} strokeWidth={1} className="text-white/20" />
    </div>
  ) : (
    <MediaImage src={src} alt="" onError={() => setFailed(true)} className={`h-full w-full object-cover ${className}`} />
  );
}

function GalleryVideo({ src, poster, className, active = true }: { src: string; poster?: string; className: string; active?: boolean }) {
  const { t } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const embeddedTrailer = /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}$/.test(src);
  const streamed = /\.m3u8(?:[?#]|$)/i.test(src);
  const screenshotPreview = src.startsWith("/catalog-previews/");
  const previewLabel = src.startsWith("/catalog-previews/artwork/") ? "Artwork preview" : "Screenshot preview";

  useEffect(() => {
    const video = videoRef.current;
    if (!active || !video) return;

    return () => video.pause();
  }, [active]);

  useEffect(() => {
    const video = videoRef.current;
    if (!active || !streamed || !video) return;

    let attached = true;
    let destroy: (() => void) | undefined;
    const tryNativePlayback = () => {
      if (!video.canPlayType("application/vnd.apple.mpegurl")) {
        setFailed(true);
        return;
      }
      video.src = src;
      destroy = () => {
        video.removeAttribute("src");
        video.load();
      };
    };
    void import("hls.js").then(({ default: Hls }) => {
      if (!attached) return;
      if (!Hls.isSupported()) {
        tryNativePlayback();
        return;
      }
      const player = new Hls({ enableWorker: false });
      destroy = () => player.destroy();
      player.on(Hls.Events.ERROR, (_, error) => {
        if (error.fatal) setFailed(true);
      });
      player.attachMedia(video);
      player.loadSource(src);
    }).catch(() => {
      if (attached) tryNativePlayback();
    });
    return () => {
      attached = false;
      destroy?.();
    };
  }, [active, src, streamed]);

  if (embeddedTrailer) {
    return active ? (
      <iframe src={src} title={t("Game trailer")} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="h-full w-full border-0" />
    ) : (
      <GalleryImage src={poster ?? ""} />
    );
  }

  if (failed) {
    return <div className="grid h-full place-items-center px-6 text-center text-sm text-white/70">{t("This video could not be loaded.")}</div>;
  }

  return (
    <div className="relative h-full w-full">
      <video ref={videoRef} src={streamed ? undefined : src} poster={poster} controls preload={active ? "metadata" : "none"} inert={!active} playsInline onError={() => setFailed(true)} className={className} />
      {screenshotPreview && <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-black/80 px-2.5 py-1.5 text-xs font-medium text-white">{t(previewLabel)}</span>}
    </div>
  );
}

function GameGallery({ media, title }: GalleryProps) {
  const { t } = useLanguage();
  const mainSwiper = useRef<SwiperInstance | null>(null);
  const thumbnailSwiper = useRef<SwiperInstance | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const active = media[activeIndex] ?? media[0];
  const hasMultiple = media.length > 1;

  const showMedia = (index: number) => {
    if (!media.length) return;
    mainSwiper.current?.slideToLoop(index);
    thumbnailSwiper.current?.slideTo(index);
    setActiveIndex(index);
  };

  const move = (direction: number) => {
    if (direction > 0) mainSwiper.current?.slideNext();
    else mainSwiper.current?.slidePrev();
  };

  useEffect(() => {
    if (!fullscreen) return;

    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFullscreen(false);
      if (event.key === "ArrowRight") move(1);
      if (event.key === "ArrowLeft") move(-1);
    };

    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = oldOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [fullscreen]);

  if (!active) return null;

  return (
    <section className="min-w-0">
      <div className="group relative overflow-hidden rounded-xl bg-[#252529]">
        <Swiper
          modules={[Keyboard]}
          className="aspect-video"
          loop={hasMultiple}
          speed={550}
          keyboard={{ enabled: true }}
          grabCursor={hasMultiple}
          onSwiper={(instance) => {
            mainSwiper.current = instance;
          }}
          onRealIndexChange={(instance) => {
            setActiveIndex(instance.realIndex);
            thumbnailSwiper.current?.slideTo(instance.realIndex);
          }}>
          {media.map((item, index) => (
            <SwiperSlide key={item.id} className="bg-[#252529]">
              {item.type === "video" ? (
                <GalleryVideo src={item.src} poster={item.thumbnail} active={!fullscreen && index === activeIndex} className="h-full w-full object-cover" />
              ) : (
                <GalleryImage src={item.src} />
              )}
            </SwiperSlide>
          ))}
        </Swiper>

        {hasMultiple && (
          <>
            <button type="button" aria-label={t("Previous media")} onClick={() => move(-1)} className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/65 p-3 transition hover:bg-black">
              <ChevronLeft size={24} />
            </button>
            <button type="button" aria-label={t("Next media")} onClick={() => move(1)} className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/65 p-3 transition hover:bg-black">
              <ChevronRight size={24} />
            </button>
          </>
        )}

        {active.type === "image" && (
          <button type="button" aria-label={t("Open fullscreen gallery")} onClick={() => setFullscreen(true)} className="absolute bottom-4 right-4 z-10 rounded-lg bg-black/70 p-3 hover:bg-black">
            <Maximize size={19} />
          </button>
        )}
      </div>

      {hasMultiple && (
        <Swiper
          className="mt-3"
          slidesPerView={3.3}
          spaceBetween={10}
          watchSlidesProgress
          breakpoints={{
            520: { slidesPerView: 4.3 },
            768: { slidesPerView: 5.3 }
          }}
          onSwiper={(instance) => {
            thumbnailSwiper.current = instance;
          }}>
          {media.map((item, index) => (
            <SwiperSlide key={item.id}>
              <button
                type="button"
                aria-label={t("Show media {number}", { number: index + 1 })}
                aria-pressed={index === activeIndex}
                onClick={() => showMedia(index)}
                className={`relative aspect-video w-full overflow-hidden rounded-lg border-2 transition-all duration-200 ${index === activeIndex ? "border-white opacity-100" : "border-transparent opacity-50 hover:opacity-100"}`}>
                <GalleryImage src={item.thumbnail} />
                {item.type === "video" && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <Play size={22} fill="white" />
                  </span>
                )}
              </button>
            </SwiperSlide>
          ))}
        </Swiper>
      )}

      {fullscreen && (
        <div role="dialog" aria-modal="true" aria-label={t("{title} gallery", { title })} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-6" onClick={() => setFullscreen(false)}>
          <button type="button" autoFocus aria-label={t("Close gallery")} onClick={() => setFullscreen(false)} className="absolute right-5 top-5 z-20 rounded-full bg-white/10 p-3 hover:bg-white/20">
            <X size={26} />
          </button>
          {hasMultiple && (
            <button type="button" aria-label={t("Previous media")} onClick={(event) => { event.stopPropagation(); move(-1); }} className="absolute left-4 z-20 rounded-full bg-white/10 p-3 hover:bg-white/20">
              <ChevronLeft size={28} />
            </button>
          )}
          <div className="aspect-video w-full max-w-[1400px] overflow-hidden rounded-xl" onClick={(event) => event.stopPropagation()}>
            {active.type === "video" ? <GalleryVideo key={active.id} src={active.src} className="h-full w-full object-contain" /> : <GalleryImage key={active.src} src={active.src} className="object-contain" />}
          </div>
          {hasMultiple && (
            <button type="button" aria-label={t("Next media")} onClick={(event) => { event.stopPropagation(); move(1); }} className="absolute right-4 z-20 rounded-full bg-white/10 p-3 hover:bg-white/20">
              <ChevronRight size={28} />
            </button>
          )}
          <span className="absolute bottom-5 text-sm text-white/60">{activeIndex + 1} / {media.length}</span>
        </div>
      )}
    </section>
  );
}

export default GameGallery;
