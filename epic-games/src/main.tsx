import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/inter";
import { store } from "./app/store";
import App from "./App";
import RouteScroll from "./components/RouteScroll";
import AuthBootstrap from "./components/AuthBootstrap/AuthBootstrap";
import LanguageProvider from "./i18n/LanguageProvider";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <LanguageProvider>
          <AuthBootstrap>
            <RouteScroll />
            <App />
          </AuthBootstrap>
        </LanguageProvider>
      </BrowserRouter>
    </Provider>
  </StrictMode>
);
