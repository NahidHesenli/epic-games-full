import { Link, useNavigate } from "react-router-dom";
import MediaImage from "../MediaImage/MediaImage";
import type { GameOffer } from "../../types/backend";
import { useAppSelector } from "../../app/hooks";
import { useAddOfferToCartMutation, useGetCartQuery, useOwnsOfferQuery } from "../../services/backendApi";
import { backendMediaUrl } from "../../utils/backendMedia";
import { formatPrice } from "../../utils/formatPrice";
import { useLanguage } from "../../i18n/language";

function GameOfferCard({ offer, gamePath, giftable }: { offer: GameOffer; gamePath: string; giftable: boolean }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const authenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { data: ownership } = useOwnsOfferQuery(offer.id, { skip: !authenticated });
  const { data: cart } = useGetCartQuery(undefined, { skip: !authenticated });
  const [addOffer, { isLoading }] = useAddOfferToCartMutation();
  const owned = ownership?.owned ?? false;
  const inCart = cart?.items.some((item) => item.offerId === offer.id) ?? false;
  const act = () => {
    if (!authenticated) return navigate("/login", { state: { from: { pathname: gamePath } } });
    if (owned) return navigate("/library");
    if (inCart) return navigate("/cart");
    void addOffer(offer.id);
  };
  return (
    <article className="overflow-hidden rounded-xl bg-[#202024]">
      {offer.imageUrl && <MediaImage src={backendMediaUrl(offer.imageUrl)} alt="" className="aspect-video w-full object-cover" />}
      <div className="p-5">
        <span className="text-xs uppercase text-white/45">{offer.type === "edition" ? t("Edition") : t("Add-On")}</span>
        <h3 className="mt-2 text-lg font-semibold">{offer.title}</h3>
        <p className="mt-3 text-sm leading-6 text-white/55">{offer.description}</p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <span>{formatPrice(offer.price)}</span>
          <div className="flex flex-wrap items-center gap-3">
            {offer.requiresBaseGame && <span className="text-xs text-white/40">{t("Requires base game")}</span>}
            <button disabled={isLoading} onClick={act} className="rounded-lg border border-white/30 px-4 py-2 text-xs font-semibold disabled:opacity-40">
              {owned ? t("IN LIBRARY") : inCart ? t("VIEW IN CART") : t("ADD TO CART")}
            </button>
            {giftable && offer.price > 0 && (
              <Link className="rounded-lg border border-white/30 px-4 py-2 text-xs font-semibold hover:bg-white/10" to={`/gifts/send?gameId=${offer.gameId}&offerId=${offer.id}`}>
                {t("Buy as a gift")}
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default GameOfferCard;
