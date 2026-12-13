import MediaImage from "../MediaImage/MediaImage";
import { useState } from "react";
import { ImageOff } from "lucide-react";
import type { FeaturedGame } from "../../types/game";
import HighlightedText from "./HighlightedText";
import { useLanguage } from "../../i18n/language";

interface SearchResultProps {
  game: FeaturedGame;
  query: string;
  active: boolean;
  onSelect: () => void;
  onHover: () => void;
  id: string;
}

function SearchResult({ game, query, active, onSelect, onHover, id }: SearchResultProps) {
  const { t } = useLanguage();
  const [imageError, setImageError] = useState(false);

  return (
    <div
      id={id}
      role="option"
      aria-selected={active}
      onClick={onSelect}
      onMouseEnter={onHover}
      onMouseDown={(event) => event.preventDefault()}
      className={`flex w-full cursor-pointer
                items-center gap-4 rounded-lg p-2
                text-left transition-colors duration-150 ${active ? "bg-white/10" : "hover:bg-white/5"}`}>
      <div className="flex h-[72px] w-[54px] shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#303034]">
        {imageError ? <ImageOff size={22} strokeWidth={1} className="text-white/25" /> : <MediaImage src={game.cover} alt="" onError={() => setImageError(true)} className="h-full w-full object-cover" />}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-sm font-medium text-white/50">{t(game.type ?? "Base Game")}</span>
        <span className="text-base font-medium leading-snug text-white">
          <HighlightedText text={game.title} query={query} />
        </span>
      </div>
    </div>
  );
}

export default SearchResult;
