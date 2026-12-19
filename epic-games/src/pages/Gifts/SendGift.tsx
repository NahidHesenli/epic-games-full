import { useNavigate, useSearchParams } from "react-router-dom";
import GiftCheckout from "../../components/GiftCheckout/GiftCheckout";

export default function SendGift() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const gameId = Number(params.get("gameId"));
  const offerId = params.has("offerId") ? Number(params.get("offerId")) : undefined;
  return <GiftCheckout key={`${gameId}:${offerId}`} gameId={gameId} offerId={offerId} onCancel={() => navigate("/gifts")} />;
}
