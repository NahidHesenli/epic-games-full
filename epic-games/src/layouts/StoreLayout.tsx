import { Outlet } from "react-router-dom";
import Header from "../components/Header/Header";
import StoreNavbar from "../components/StoreNavbar/StoreNavbar";
import Footer from "../components/Footer/Footer";

function StoreLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-epic-bg">
      <Header />
      <StoreNavbar />
      <main className="mx-auto w-[90%] max-w-[1600px] min-w-0 flex-1 xl:w-[75%]">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default StoreLayout;
