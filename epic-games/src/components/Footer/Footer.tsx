import { Link } from "react-router-dom";
import { CircleArrowUp } from "lucide-react";
import { FaFacebookF, FaYoutube } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import { useLanguage } from "../../i18n/language";

const refundPolicyUrl = "https://legal.epicgames.com/store/refund-policy?lang=en-US";

const footerGroups = [
  {
    title: "Games",
    links: [
      { label: "Fortnite", url: "/game/fortnite" },
      { label: "Fall Guys", url: "/game/fall-guys" },
      { label: "Rocket League", url: "/game/rocket-league" },
      { label: "Unreal Tournament", url: "/game/unreal-tournament" },
      { label: "Infinity Blade", url: "/game/infinity-blade" },
      { label: "Shadow Complex", url: "/game/shadow-complex" },
      { label: "Robo Recall", url: "/game/robo-recall" }
    ]
  },
  {
    title: "Marketplaces",
    links: [
      { label: "Epic Games Store", url: "https://store.epicgames.com/" },
      { label: "Fab", url: "https://www.fab.com" },
      { label: "Quixel Megascans on Fab", url: "https://www.fab.com/sellers/Quixel%20Megascans" },
      { label: "Quixel Megaplants on Fab", url: "https://www.fab.com/sellers/Quixel%20Megaplants" },
      { label: "Store Refund Policy", url: refundPolicyUrl },
      { label: "Store EULA", url: "https://legal.epicgames.com/store/eula?lang=en-US" }
    ]
  },
  {
    title: "Tools",
    links: [
      { label: "Unreal Engine", url: "https://www.unrealengine.com" },
      { label: "UEFN", url: "https://www.fortnite.com/developer/tools" },
      { label: "MetaHuman", url: "https://www.metahuman.com/en-US" },
      { label: "Twinmotion", url: "https://www.twinmotion.com" },
      { label: "RealityScan", url: "https://www.realityscan.com" },
      { label: "RAD Game Tools", url: "https://www.radgametools.com" }
    ]
  },
  {
    title: "Online Services",
    links: [
      { label: "Epic Online Services", url: "https://onlineservices.epicgames.com/?lang=en-US" },
      { label: "Kids Web Services", url: "https://www.kidswebservices.com" },
      { label: "Services Agreement", url: "https://onlineservices.epicgames.com/services/terms/agreements?lang=en-US" },
      { label: "Acceptable Use Policy", url: "https://onlineservices.epicgames.com/services/terms/aup?lang=en-US" },
      { label: "Trust Statement", url: "https://onlineservices.epicgames.com/services/terms/trust-statement?lang=en-US" },
      { label: "Subprocessor List", url: "https://onlineservices.epicgames.com/services/terms/subprocessors?lang=en-US" }
    ]
  },
  {
    title: "Company",
    links: [
      { label: "About", url: "https://www.epicgames.com/site/about" },
      { label: "Newsroom", url: "https://www.epicgames.com/site/news" },
      { label: "Careers", url: "https://www.epicgames.com/site/careers" },
      { label: "Students", url: "https://www.epicgames.com/site/earlycareers" },
      { label: "UX Research", url: "https://www.epicgames.com/site/ux" }
    ]
  },
  {
    title: "Resources",
    links: [
      { label: "Dev Community", url: "https://dev.epicgames.com/community" },
      { label: "MegaGrants", url: "https://www.unrealengine.com/megagrants" },
      { label: "Support-A-Creator", url: "https://sac.epicgames.com/" },
      { label: "Creator Agreement", url: "https://legal.epicgames.com/fortnite/eula/sac?lang=en-US" },
      { label: "Distribute on Epic Games", url: "https://store.epicgames.com/distribution" },
      { label: "Unreal Engine Branding Guidelines", url: "https://www.unrealengine.com/branding-guidelines-and-trademark-usage" },
      { label: "Fan Art Policy", url: "https://legal.epicgames.com/epicgames/fan-art-policy?lang=en-US" },
      { label: "Community Rules", url: "https://legal.epicgames.com/epicgames/community-rules?lang=en-US" },
      { label: "EU Digital Services Act Inquiries", url: "https://safety.epicgames.com/transparency-reports/european-union" },
      { label: "Epic Pro Support", url: "https://www.epicgames.com/help/c-32735058/c-41306195/a17429611?lang=en-US" }
    ]
  }
];

const policyLinks = [
  { label: "Terms of service", url: "https://legal.epicgames.com/epicgames/tos?lang=en-US" },
  { label: "Privacy policy", url: "https://legal.epicgames.com/epicgames/privacy-policy?lang=en-US" },
  { label: "Safety & security", url: "https://safety.epicgames.com/en-US" },
  { label: "Store refund policy", url: refundPolicyUrl },
  { label: "Publisher Index", url: "https://store.epicgames.com/publisher-index" }
];

const socials = [
  {
    label: "Facebook",
    icon: FaFacebookF,
    url: "https://www.facebook.com/EpicGames"
  },
  {
    label: "X",
    icon: FaXTwitter,
    url: "https://x.com/EpicGames"
  },
  {
    label: "YouTube",
    icon: FaYoutube,
    url: "https://www.youtube.com/@EpicGamesStore"
  }
];

function FooterLink({ label, url, className, title }: { label: string; url: string; className: string; title?: string }) {
  return url.startsWith("/") ? (
    <Link to={url} className={className} title={title}>{label}</Link>
  ) : (
    <a href={url} className={className} title={title} target="_blank" rel="noopener noreferrer">{label}</a>
  );
}

function Footer() {
  const { t } = useLanguage();
  const linkClass = "rounded-sm leading-6 text-[#b0b0b2] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-white";

  return (
    <footer className="bg-[#18181b] text-white">
      <div className="mx-auto max-w-[1920px] px-5 pb-10 pt-4 sm:px-8 lg:pb-14 lg:pl-[clamp(40px,3.83vw,72px)] lg:pr-[clamp(40px,2.82vw,72px)]">
        <div className="flex items-center justify-between gap-4 border-b-2 border-white/15 pb-6 lg:pb-[42px]">
          <Link
            to="/"
            aria-label={t("Store home")}
            className="inline-flex min-h-11 items-center rounded-sm text-[29px] font-black leading-none tracking-tight transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-white"
          >
            <span className="origin-left scale-x-[.76]">{t("STORE")}</span>
          </Link>
          <ul aria-label={t("Social links")} className="flex gap-2 sm:gap-5">
            {socials.map(({ label, icon: Icon, url }) => (
              <li key={label}>
                <a href={url} aria-label={label} target="_blank" rel="noopener noreferrer" className="grid h-11 w-8 place-items-center rounded-sm text-[#aaa] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-white">
                  <Icon size={26} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label={t("Footer navigation")} className="grid grid-cols-2 gap-x-5 gap-y-9 border-b border-white/15 py-8 sm:grid-cols-3 sm:gap-x-8 sm:pt-10 xl:grid-cols-6 xl:gap-x-9 xl:pb-[52px]">
          {footerGroups.map((group) => (
            <section key={group.title} className="min-w-0">
              <h2 className="mb-4 text-xl font-bold tracking-tight xl:mb-5 xl:text-2xl">{t(group.title)}</h2>
              <ul className="space-y-3">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <FooterLink url={link.url} label={t(link.label)} title={t(link.label)} className={`${linkClass} block wrap-break-word text-sm xl:truncate xl:text-base`} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>

        <div className="flex flex-col items-start justify-between gap-5 pt-8 lg:flex-row lg:pt-11">
          <p className="max-w-[955px] text-sm leading-5 text-[#b0b0b2] lg:min-h-[116px]">
            © {new Date().getFullYear()}{" " + t("Epic Games Store Clone. This is an independent project and is not affiliated with Epic Games. Epic Games, Fortnite, Unreal Engine and their respective logos are trademarks of their respective owners.")}
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}
            className="inline-flex min-h-[54px] shrink-0 items-center gap-3 rounded-lg bg-[#3a3a3c] px-6 text-base font-medium transition-colors hover:bg-[#505053] focus-visible:outline-2 focus-visible:outline-white"
          >
            {t("Back to top")}
            <CircleArrowUp size={18} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label={t("Footer policies")} className="mt-8 lg:mt-11">
          <ul className="flex flex-wrap gap-x-7 gap-y-2">
            {policyLinks.map((link) => (
              <li key={link.label}>
                <FooterLink url={link.url} label={t(link.label)} className={`${linkClass} text-sm font-medium sm:text-base`} />
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}

export default Footer;
