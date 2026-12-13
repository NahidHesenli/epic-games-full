import MediaImage from "../MediaImage/MediaImage";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ImageOff, ArrowRight } from "lucide-react";
import type { NewsArticle } from "../../types/news";
import { useLanguage } from "../../i18n/language";

interface NewsCardProps {
  article: NewsArticle;
  featured?: boolean;
}

function NewsCard({ article, featured = false }: NewsCardProps) {
  const { t } = useLanguage();
  const [failed, setFailed] = useState(false);

  const date = new Date(article.publishedAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric"
  });

  return (
    <article className={`group flex gap-5 ${featured ? "flex-col" : "flex-col border-b border-white/10 pb-7 sm:flex-row"}`}>
      <Link
        to={`/news/${article.slug}`}
        className={`relative flex aspect-video
                    shrink-0 items-center justify-center
                    overflow-hidden rounded-xl bg-[#252529] ${featured ? "w-full" : "w-full sm:w-[35%]"}`}>
        {failed ? <ImageOff size={35} strokeWidth={1} className="text-white/25" /> : <MediaImage src={article.image} alt={article.title} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
        <div className="absolute inset-0 transition-colors group-hover:bg-white/5" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-3">
        <div className="flex flex-wrap gap-2 text-xs text-white/45">
          <span>{article.category}</span>
          <span>·</span>
          <span>{date}</span>
        </div>
        <Link to={`/news/${article.slug}`} className={`font-semibold leading-tight transition-colors hover:text-epic-blue ${featured ? "text-2xl" : "text-xl"}`}>
          {article.title}
        </Link>
        <p className="text-sm leading-7 text-white/55">{article.description}</p>
        <Link to={`/news/${article.slug}`} className="mt-auto flex items-center gap-2 text-sm font-semibold hover:text-epic-blue">
          {t("Read more")}
          <ArrowRight size={16} />
        </Link>
      </div>
    </article>
  );
}

export default NewsCard;
