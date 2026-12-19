import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, ChevronDown, ExternalLink, Gamepad2, UserRound, CreditCard, ShieldCheck, SearchX } from "lucide-react";
import "./support.css";
import { useLanguage } from "../../i18n/language";

const categories = [
  { title: "Accounts", icon: UserRound },
  { title: "Games", icon: Gamepad2 },
  { title: "Payments", icon: CreditCard },
  { title: "Security", icon: ShieldCheck }
];

const faqs = [
  {
    id: 1,
    category: "Accounts",
    question: "How do I create an account?",
    answer: "Open the Sign In page, select Sign Up, and complete the registration form."
  },
  {
    id: 2,
    category: "Accounts",
    question: "How do I reset my password?",
    answer: "Select Forgot Password on the login page and follow the instructions sent to your email."
  },
  {
    id: 3,
    category: "Games",
    question: "How do I claim a free game?",
    answer: "Select an available free game, add it to your cart, and complete checkout."
  },
  {
    id: 4,
    category: "Games",
    question: "Where are my purchased games?",
    answer: "Open your account menu and select My Library."
  },
  {
    id: 5,
    category: "Payments",
    question: "Which payment methods are supported?",
    answer: "This store uses its configured payment provider during checkout."
  },
  {
    id: 6,
    category: "Payments",
    question: "Where can I view my transactions?",
    answer: "Open your account menu and select Transactions."
  },
  {
    id: 7,
    category: "Security",
    question: "Is my password stored?",
    answer: "Passwords are handled by the account service and are never stored in the browser."
  },
  {
    id: 8,
    category: "Games",
    question: "Report a game",
    answer: "Copy the game page link and include it with a description of the issue when you contact the store administrator."
  }
];

function Support() {
  const { language, t } = useLanguage();
  const [params, setParams] = useSearchParams();

  const [search, setSearch] = useState(params.get("q") ?? "");
  const [opened, setOpened] = useState<number | null>(params.get("q") === t("Report a game") ? 8 : null);

  const category = params.get("category") ?? "All";

  const keyword = params.get("q") ?? "";
  const terms = keyword.toLocaleLowerCase(language).trim().split(/\s+/).filter(Boolean);
  const filtered = faqs.filter((faq) => {
    if (category !== "All" && faq.category !== category) return false;
    const content = `${t(faq.question)} ${t(faq.answer)}`.toLocaleLowerCase(language);
    return terms.every((term) => content.includes(term));
  });

  const scrollToTopics = () => {
    document.getElementById("topics")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  };

  const submitSearch = () => {
    if (!search.trim()) return;

    setParams({
      q: search.trim()
    });

    setOpened(null);

    scrollToTopics();
  };

  const selectCategory = (value: string) => {
    if (category === value) {
      setParams({});
    } else {
      setParams({
        category: value
      });
    }

    setSearch("");
    setOpened(null);
  };

  return (
    <>
      <section className="support-hero flex items-center justify-center px-5 pb-16 pt-24">
        <a href="https://status.epicgames.com" target="_blank" rel="noopener noreferrer" className="absolute right-5 top-6 flex items-center gap-2 sm:right-8">
          <span>{t("Server status:")}</span>
          <span className="font-semibold text-white/70">{t("View live status")}</span>
          <ExternalLink size={15} />
        </a>
        <div className="support-content-enter w-full max-w-[880px] text-center">
          <p className="mb-3 text-xl font-medium sm:text-2xl">{t("Epic Games Support")}</p>
          <h1 className="text-[36px] font-bold leading-[1.15] sm:text-[48px] lg:text-[56px]">{t("How can we help you?")}</h1>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submitSearch();
            }}
            className="mx-auto mt-10 flex max-w-[880px] sm:mt-12">
            <div className="support-search flex h-[54px] min-w-0 flex-1 items-center rounded-l-lg bg-white/5 px-5">
              <input type="text" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("Describe your issue here")} aria-label={t("Describe your issue")} className="w-full min-w-0 bg-transparent text-[15px] placeholder:text-white/55" />
            </div>
            <button type="submit" disabled={!search.trim()} aria-label={t("Search support")} className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-r-lg bg-white text-black disabled:bg-white/20 disabled:text-white/25">
              <ArrowRight size={21} />
            </button>
          </form>
          <p className="mt-5 text-xs leading-6 text-white/55 sm:text-[13px]">
            {t("By continuing, you agree to our")}{" "}
            <a href="https://www.epicgames.com/site/tos" target="_blank" rel="noopener noreferrer" className="text-white underline">
              {t("Terms")}
            </a>{" "}
            {t("and")}{" "}
            <a href="https://www.epicgames.com/site/privacypolicy" target="_blank" rel="noopener noreferrer" className="text-white underline">
              {t("Privacy Policy")}
            </a>
            .
          </p>
        </div>
      </section>
      <section id="topics" className="mx-auto w-[90%] max-w-[1200px] scroll-mt-10 pb-20 pt-10">
        <h2 className="mb-8 text-2xl font-semibold sm:text-3xl">{t("Browse Support Topics")}</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={t(item.title)}
                type="button"
                aria-pressed={category === item.title}
                onClick={() => selectCategory(item.title)}
                className={`flex flex-col
                                    items-center gap-4
                                    rounded-xl border p-8
                                    transition-colors ${category === item.title ? "border-epic-blue bg-epic-blue/10" : "border-white/5 bg-[#202024] hover:bg-[#29292e]"}`}>
                <Icon size={34} strokeWidth={1.5} className="text-epic-blue" />
                {t(item.title)}
              </button>
            );
          })}
        </div>
        <div className="mb-6 mt-14 flex items-center justify-between">
          <h2 className="text-xl font-semibold">{t("Frequently Asked Questions")}</h2>
          <button
            type="button"
            onClick={() => {
              setParams({});
              setSearch("");
              setOpened(null);
            }}
            className="text-sm text-white/50 hover:text-white">
            {t("Reset")}
          </button>
        </div>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-5 py-16 text-white/50">
            <SearchX size={45} />
            <p>{t("No matching articles found.")}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map((faq) => (
              <article key={faq.id} className="overflow-hidden rounded-xl bg-[#202024]">
                <button type="button" aria-expanded={opened === faq.id} onClick={() => setOpened((previous) => (previous === faq.id ? null : faq.id))} className="flex w-full items-center justify-between gap-5 px-6 py-5 text-left font-medium">
                  {t(faq.question)}
                  <ChevronDown
                    size={19}
                    className={`shrink-0
                                            transition-transform ${opened === faq.id ? "rotate-180" : ""}`}
                  />
                </button>
                <div
                  className={`grid
                                    transition-all duration-300 ${opened === faq.id ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <div className="overflow-hidden">
                    <p className="px-6 pb-6 text-sm leading-7 text-white/60">{t(faq.answer)}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        <div className="mt-12 text-center">
          <Link to="/account" className="inline-flex items-center gap-3 rounded-lg bg-epic-blue px-7 py-4 font-semibold text-black">
            {t("Account Settings")}
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}

export default Support;
