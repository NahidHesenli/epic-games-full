import { Link } from "react-router-dom";
import { Globe, Code2, BarChart3, Gamepad2, Users, ShieldCheck, ArrowRight } from "lucide-react";
import { useLanguage } from "../../i18n/language";

const benefits = [
  {
    title: "Global Reach",
    description: "Connect your games with players around the world.",
    icon: Globe
  },
  {
    title: "Developer Tools",
    description: "Manage game information and digital content.",
    icon: Code2
  },
  {
    title: "Analytics",
    description: "Understand how players interact with your products.",
    icon: BarChart3
  },
  {
    title: "Game Management",
    description: "Organize game releases, editions and updates.",
    icon: Gamepad2
  },
  {
    title: "Community",
    description: "Build connections with your gaming audience.",
    icon: Users
  },
  {
    title: "Secure Platform",
    description: "A planned server-side system for managing digital products.",
    icon: ShieldCheck
  }
];

function Distribute() {
  const { t } = useLanguage();
  return (
    <div className="pb-20">
      <section className="relative isolate overflow-hidden rounded-2xl bg-[#18181c] px-7 py-20 sm:px-14 sm:py-28">
        <div className="pointer-events-none absolute -right-24 -top-24 -z-10 h-[450px] w-[450px] rounded-full bg-epic-blue/15 blur-[100px]" />
        <div className="max-w-[700px]">
          <span className="text-xs font-semibold tracking-[4px] text-epic-blue">{t("FOR GAME DEVELOPERS")}</span>
          <h1 className="mt-7 text-4xl font-black leading-tight tracking-tight sm:text-6xl xl:text-7xl">
            {t("Bring your game")}
            <span className="block text-epic-blue">{t("to the world.")}</span>
          </h1>
          <p className="mt-6 max-w-[550px] text-base leading-8 text-white/55">{t("Discover a digital marketplace concept designed to connect developers, publishers and players.")}</p>
          <Link to="/register" className="mt-9 inline-flex items-center gap-3 rounded-lg bg-epic-blue px-7 py-4 text-sm font-bold text-black hover:bg-[#72d4ff]">
            {t("GET STARTED")}
            <ArrowRight size={19} />
          </Link>
          <p className="mt-5 text-xs text-white/35">{t("Publishing access is not available yet.")}</p>
        </div>
      </section>
      <section className="mt-16">
        <h2 className="mb-8 text-2xl font-bold sm:text-3xl">{t("Everything you need to publish")}</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((item) => {
            const Icon = item.icon;

            return (
              <article key={item.title} className="group rounded-xl border border-white/5 bg-[#202024] p-7 transition-all duration-300 hover:-translate-y-1 hover:border-epic-blue/30">
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-epic-blue/10 text-epic-blue">
                  <Icon size={27} />
                </div>
                <h3 className="mb-3 text-xl font-semibold">{t(item.title)}</h3>
                <p className="text-sm leading-7 text-white/50">{t(item.description)}</p>
              </article>
            );
          })}
        </div>
      </section>
      <section className="mt-16 rounded-2xl bg-[#202024] p-10 text-center sm:p-16">
        <h2 className="text-3xl font-bold">{t("Ready to get started?")}</h2>
        <p className="mx-auto my-5 max-w-lg text-sm leading-7 text-white/50">{t("Create an account and explore the features of our game marketplace.")}</p>
        <Link to="/register" className="inline-block rounded-lg bg-epic-blue px-8 py-4 text-sm font-bold text-black">
          {t("CREATE ACCOUNT")}
        </Link>
      </section>
    </div>
  );
}

export default Distribute;
