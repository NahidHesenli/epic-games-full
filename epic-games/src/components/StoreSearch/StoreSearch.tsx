import { useEffect, useState, useRef, useId } from "react";
import type { KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, ArrowRight, SearchX } from "lucide-react";
import useDebounce from "../../hooks/useDebounce";
import { toFeaturedGame, useGetGamesQuery } from "../../features/games/gamesApi";
import SearchResult from "./SearchResult";
import { useLanguage } from "../../i18n/language";

const MAX_RESULTS = 4;

function StoreSearch() {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);

  const listId = useId();
  const formId = useId();

  const navigate = useNavigate();

  const keyword = search.trim();
  const debouncedSearch = useDebounce(keyword, 200);

  const { currentData, isFetching, isError } = useGetGamesQuery({ search: debouncedSearch, page: 1, pageSize: MAX_RESULTS, sort: "relevance" }, { skip: !debouncedSearch });
  const results = (currentData?.items ?? []).map(toFeaturedGame);
  const isSearching = keyword !== debouncedSearch || isFetching;

  const showDropdown = open && keyword.length > 0;

  useEffect(() => {
    if (mobileOpen) inputRef.current?.focus();
  }, [mobileOpen]);

  useEffect(() => {
    const handleOutsideClick = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setMobileOpen(false);
        setActiveIndex(-1);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, []);

  const closeSearch = () => {
    setOpen(false);
    setMobileOpen(false);
    setActiveIndex(-1);

    inputRef.current?.blur();
  };

  const handleSearch = () => {
    if (!keyword) return;

    navigate(`/browse?q=${encodeURIComponent(keyword)}`);

    closeSearch();
  };

  const selectGame = (slug: string) => {
    navigate(`/game/${slug}`);

    setSearch("");

    closeSearch();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      closeSearch();
      if (mobileOpen) mobileTriggerRef.current?.focus();

      return;
    }

    if (!showDropdown || isSearching) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();

      if (!results.length) return;

      setActiveIndex((previous) => (previous + 1) % results.length);
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      if (!results.length) return;

      setActiveIndex((previous) => (previous <= 0 ? results.length - 1 : previous - 1));
    }

    if (event.key === "Enter") {
      event.preventDefault();

      const selectedGame = results[activeIndex];

      if (selectedGame) {
        selectGame(selectedGame.slug);
      } else {
        handleSearch();
      }
    }
  };

  return (
    <div ref={containerRef} className="min-w-0 md:relative md:w-[180px] md:shrink-0 xl:w-[240px]">
      <button
        ref={mobileTriggerRef}
        type="button"
        aria-label={t("Search store")}
        aria-expanded={mobileOpen}
        aria-controls={formId}
        onClick={() => (mobileOpen ? closeSearch() : setMobileOpen(true))}
        className="grid size-11 place-items-center rounded-lg hover:bg-white/5 md:hidden"
      >
        <Search size={21} />
      </button>
      <div className={mobileOpen ? "max-md:absolute max-md:inset-x-0 max-md:top-full max-md:z-50 max-md:rounded-xl max-md:bg-[#202024] max-md:p-2" : "hidden md:block"}>
        <form
          id={formId}
          onSubmit={(event) => {
            event.preventDefault();
            handleSearch();
          }}
          className={`flex h-11 items-center gap-3 rounded-full px-4 transition-colors duration-200 ${open ? "bg-[#343437]" : "bg-[#202024] hover:bg-[#29292d]"}`}
        >
          <Search size={17} strokeWidth={1.7} className="shrink-0 text-white/50" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label={t("Search store")}
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-controls={showDropdown ? listId : undefined}
            aria-activedescendant={showDropdown && !isSearching && results[activeIndex] ? `${listId}-${activeIndex}` : undefined}
            autoComplete="off"
            spellCheck={false}
            placeholder={t("Search store")}
            value={search}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            onChange={(event) => {
              setSearch(event.target.value);
              setActiveIndex(-1);
              setOpen(true);
            }}
            className="w-full min-w-0 bg-transparent text-sm text-white outline-none placeholder:text-white/50"
          />
          {search && (
            <button
              type="button"
              aria-label={t("Clear search")}
              onClick={() => {
                setSearch("");
                setActiveIndex(-1);

                inputRef.current?.focus();
              }}
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-white/70 transition-colors hover:bg-white/25"
            >
              <X size={13} />
            </button>
          )}
        </form>
        {showDropdown && (
          <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-white/10 bg-[#202024] shadow-2xl animate-menu-in md:right-auto md:mt-3 md:w-[620px] md:max-w-[85vw]">
            <div className="p-4 sm:p-5">
              <h3 className="mb-3 px-2 text-xs font-bold tracking-wide text-white/50">{t("TOP RESULTS")}</h3>
              <div id={listId} role="listbox" aria-label={t("Search results")} className="flex flex-col gap-1">
                {isSearching ? (
                  Array.from({ length: MAX_RESULTS }).map((_, index) => (
                    <div key={index} className="flex animate-pulse items-center gap-4 p-2">
                      <div className="h-[72px] w-[54px] shrink-0 rounded-md bg-white/5" />
                      <div className="flex flex-1 flex-col gap-2">
                        <div className="h-3 w-20 rounded bg-white/5" />
                        <div className="h-4 w-2/3 rounded bg-white/10" />
                      </div>
                    </div>
                  ))
                ) : isError ? (
                  <p className="p-4 text-sm text-white/50">{t("Unable to load games.")}</p>
                ) : results.length > 0 ? (
                  results.map((game, index) => (
                    <SearchResult
                      key={game.slug}
                      id={`${listId}-${index}`}
                      game={game}
                      query={debouncedSearch}
                      active={activeIndex === index}
                      onHover={() => setActiveIndex(index)}
                      onSelect={() => selectGame(game.slug)}
                    />
                  ))
                ) : (
                  <div className="flex flex-col items-center gap-3 py-8">
                    <SearchX size={32} strokeWidth={1.3} className="text-white/30" />
                    <p className="text-sm text-white/50">{t("No matching games found.")}</p>
                  </div>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSearch}
              className="group flex w-full items-center gap-2 px-5 py-5 text-left text-base font-medium transition-colors hover:bg-white/5"
            >
              {t("View all results")}
              <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default StoreSearch;
