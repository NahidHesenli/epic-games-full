import { useNavigate } from "react-router-dom";
import { useAppSelector } from "../app/hooks";
import { useAddWishlistMutation, useWishlistExistsQuery, useRemoveWishlistMutation } from "../services/backendApi";

export default function useWishlistAction(gameId: number, returnPath: string) {
  const navigate = useNavigate();
  const authenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { currentData, isFetching, isError } = useWishlistExistsQuery(gameId, { skip: !authenticated || !gameId });
  const [add, addState] = useAddWishlistMutation();
  const [remove, removeState] = useRemoveWishlistMutation();
  const wished = currentData?.exists ?? false;
  const toggle = () => {
    if (!authenticated) {
      navigate("/login", { state: { from: { pathname: returnPath } } });
      return;
    }
    if (!currentData || isFetching || isError) return;
    void (wished ? remove(gameId) : add(gameId));
  };
  return { wished, toggle, isLoading: isFetching || isError || addState.isLoading || removeState.isLoading };
}
