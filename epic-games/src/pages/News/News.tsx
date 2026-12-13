import { useState } from "react";
import { Newspaper, Search, SearchX, X } from "lucide-react";
import EmptyState from "../../components/EmptyState/EmptyState";
import NewsCard from "../../components/NewsCard/NewsCard";
import Pagination from "../../components/Pagination/Pagination";
import { useGetNewsQuery } from "../../features/news/newsApi";
import { toNewsArticle } from "../../utils/newsAdapters";
import { useLanguage } from "../../i18n/language";

function News() {
  const { t } = useLanguage();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch } = useGetNewsQuery({ search: search || undefined, page, pageSize: 8 });
  const articles = (data?.items ?? []).map(toNewsArticle);
  return (
    <div className="pb-20">
      <h1 className="mb-9 text-3xl font-bold tracking-tight sm:text-4xl xl:text-5xl">{t("Epic Games Store News")}</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(searchInput.trim());
          setPage(1);
        }}
        className="mb-10 flex max-w-[420px] items-center gap-3 rounded-lg bg-[#202024] px-4 py-3">
        <Search size={18} className="text-white/50" />
        <input value={searchInput} placeholder={t("Search news")} onChange={(event) => setSearchInput(event.target.value)} className="w-full bg-transparent text-sm outline-none" />
        {searchInput && (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              setSearch("");
              setPage(1);
            }}>
            <X size={17} />
          </button>
        )}
      </form>
      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-video animate-pulse rounded-xl bg-white/5" />
          ))}
        </div>
      ) : isError ? (
        <div className="py-20 text-center">
          <Newspaper size={45} className="mx-auto mb-5 text-white/30" />
          <p>{t("Unable to load news.")}</p>
          <button onClick={() => refetch()} className="mt-5 rounded-lg bg-epic-blue px-6 py-3 text-black">
            {t("Try Again")}
          </button>
        </div>
      ) : articles.length === 0 ? (
        search ? (
          <EmptyState icon={SearchX} title={t("No articles found")} description={t("Try searching for a different keyword.")} />
        ) : (
          <EmptyState icon={Newspaper} title={t("No news published yet")} />
        )
      ) : (
        <>
          <section className="grid gap-7 sm:grid-cols-2">
            {articles.map((article) => (
              <NewsCard key={article.id} article={article} featured />
            ))}
          </section>
          <Pagination page={data?.page ?? page} totalPages={Math.max(1, data?.totalPages ?? 1)} onChange={setPage} />
        </>
      )}
    </div>
  );
}

export default News;
