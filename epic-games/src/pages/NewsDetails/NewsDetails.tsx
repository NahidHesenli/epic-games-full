import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, ImageOff, Link2, Newspaper } from "lucide-react";
import EmptyState from "../../components/EmptyState/EmptyState";
import MediaImage from "../../components/MediaImage/MediaImage";
import NewsCard from "../../components/NewsCard/NewsCard";
import { useGetNewsDetailsQuery, useGetNewsQuery } from "../../features/news/newsApi";
import { backendMediaUrl } from "../../utils/backendMedia";
import { toNewsArticle } from "../../utils/newsAdapters";
import { useLanguage } from "../../i18n/language";

function NewsDetails() {
  const { t } = useLanguage();
  const { slug = "" } = useParams<{ slug: string }>();
  const { data: article, isLoading, isError, refetch } = useGetNewsDetailsQuery(slug, { skip: !slug });
  const { data: relatedPage } = useGetNewsQuery({ page: 1, pageSize: 3 });
  const [imageFailed, setImageFailed] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  useEffect(() => {
    if (!article) return;
    const previous = document.title;
    document.title = `${article.title} | Store News`;
    return () => {
      document.title = previous;
    };
  }, [article]);
  if (isLoading) return <div className="mx-auto h-[600px] max-w-[950px] animate-pulse rounded-xl bg-white/5" />;
  if (isError)
    return (
      <div className="py-20 text-center">
        <p>{t("Unable to load article.")}</p>
        <button onClick={() => refetch()} className="mt-5 rounded-lg bg-epic-blue px-6 py-3 text-black">
          {t("Try Again")}
        </button>
      </div>
    );
  if (!article) return <EmptyState icon={Newspaper} title={t("Article not found")} actionLabel={t("Back to News")} actionLink="/news" />;
  const image = backendMediaUrl(article.coverImage);
  const related = (relatedPage?.items ?? [])
    .filter((item) => item.id !== article.id)
    .slice(0, 2)
    .map(toNewsArticle);
  return (
    <article className="mx-auto max-w-[950px] pb-20">
      <Link to="/news" className="mb-8 flex w-fit items-center gap-2 text-sm text-white/50">
        <ArrowLeft size={18} />
        {t("Back to News")}
      </Link>
      <h1 className="mb-5 text-3xl font-bold leading-tight sm:text-5xl">{article.title}</h1>
      <p className="mb-8 text-sm text-white/50">
        {article.publishedAt ? new Date(article.publishedAt).toLocaleDateString() : ""} · {article.author}
      </p>
      {image && (
        <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-[#252529]">
          {imageFailed ? <ImageOff size={50} className="text-white/20" /> : <MediaImage src={image} alt={article.title} onError={() => setImageFailed(true)} className="h-full w-full object-cover" />}
        </div>
      )}
      <div className="my-7 flex justify-end border-b border-white/10 pb-6">
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(window.location.href);
              setCopyStatus("Link copied");
            } catch {
              setCopyStatus("Unable to copy");
            }
          }}
          className="flex items-center gap-2 text-sm text-white/60">
          {copyStatus === "Link copied" ? <Check size={18} /> : <Link2 size={18} />}
          {copyStatus || t("Copy Link")}
        </button>
      </div>
      <div className="flex flex-col gap-7 text-base leading-8 text-white/75">
        {article.content
          .split(/\r?\n\r?\n/)
          .filter(Boolean)
          .map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
      </div>
      {related.length > 0 && (
        <section className="mt-16 border-t border-white/10 pt-10">
          <h2 className="mb-7 text-2xl font-semibold">{t("Related News")}</h2>
          <div className="grid gap-6 sm:grid-cols-2">
            {related.map((item) => (
              <NewsCard key={item.id} article={item} featured />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

export default NewsDetails;
