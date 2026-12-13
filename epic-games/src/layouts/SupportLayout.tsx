import { Outlet } from "react-router-dom";
import SupportHeader from "../components/SupportHeader/SupportHeader";
import Footer from "../components/Footer/Footer";

function SupportLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-epic-bg text-white">
      <SupportHeader />
      <main className="w-full min-w-0 flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default SupportLayout;
