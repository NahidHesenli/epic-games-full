import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";
import AuthLayout from "./layouts/AuthLayout";
import StoreLayout from "./layouts/StoreLayout";
import SupportLayout from "./layouts/SupportLayout";
import { useLanguage } from "./i18n/language";

const Discover = lazy(() => import("./pages/Discover/Discover"));
const Browse = lazy(() => import("./pages/Browse/Browse"));
const GameDetails = lazy(() => import("./pages/GameDetails/GameDetails"));
const GameAchievements = lazy(() => import("./pages/Achievements/GameAchievements"));
const Achievements = lazy(() => import("./pages/Achievements/Achievements"));
const Wishlist = lazy(() => import("./pages/Wishlist/Wishlist"));
const Gifts = lazy(() => import("./pages/Gifts/Gifts"));
const SendGift = lazy(() => import("./pages/Gifts/SendGift"));
const Cart = lazy(() => import("./pages/Cart/Cart"));
const Checkout = lazy(() => import("./pages/Checkout/Checkout"));
const OrderSuccess = lazy(() => import("./pages/OrderSuccess/OrderSuccess"));
const Library = lazy(() => import("./pages/Library/Library"));
const Login = lazy(() => import("./pages/Login/Login"));
const Register = lazy(() => import("./pages/Register/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword/ResetPassword"));
const ConfirmEmail = lazy(() => import("./pages/ConfirmEmail/ConfirmEmail"));
const Account = lazy(() => import("./pages/Account/Account"));
const OrderHistory = lazy(() => import("./pages/OrderHistory/OrderHistory"));
const News = lazy(() => import("./pages/News/News"));
const NewsDetails = lazy(() => import("./pages/NewsDetails/NewsDetails"));
const Support = lazy(() => import("./pages/Support/Support"));
const Distribute = lazy(() => import("./pages/Distribute/Distribute"));
const NotFound = lazy(() => import("./pages/NotFound/NotFound"));
const Admin = lazy(() => import("./pages/Admin/Admin"));

function App() {
  const { t } = useLanguage();
  return (
    <Suspense fallback={<div className="flex min-h-[50vh] items-center justify-center text-sm text-white/50">{t("Loading...")}</div>}>
      <Routes>
        <Route path="admin/*" element={<Admin />} />
        <Route element={<StoreLayout />}>
          <Route index element={<Discover />} />
          <Route path="browse" element={<Browse />} />
          <Route path="browse/genre/:genre" element={<Browse />} />
          <Route path="game/:slug" element={<GameDetails />} />
          <Route path="game/:slug/achievements" element={<GameAchievements />} />
          <Route path="news" element={<News />} />
          <Route path="news/:slug" element={<NewsDetails />} />
          <Route path="distribute" element={<Distribute />} />
          <Route element={<ProtectedRoute />}>
            <Route path="wishlist" element={<Wishlist />} />
            <Route path="gifts" element={<Gifts />} />
            <Route path="gifts/send" element={<SendGift />} />
            <Route path="cart" element={<Cart />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="order-success/:orderId" element={<OrderSuccess />} />
            <Route path="library" element={<Library />} />
            <Route path="achievements" element={<Achievements />} />
            <Route path="account" element={<Account />} />
            <Route path="orders" element={<OrderHistory />} />
          </Route>
        </Route>
        <Route element={<SupportLayout />}>
          <Route path="support" element={<Support />} />
          <Route path="support/*" element={<NotFound />} />
          <Route path="404" element={<NotFound />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route element={<AuthLayout />}>
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route path="confirm-email" element={<ConfirmEmail />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
