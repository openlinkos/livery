import "./ledger/style.css";
import "./components/components.css";
import { CSPProvider } from "@base-ui/react/csp-provider";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { keepFocus } from "./app/focus";
import { startRouter } from "./app/router";
import { Toasts } from "./ledger/components/toast";
import { restoreMode } from "./ledger/lib/mode";

restoreMode();
startRouter();
keepFocus();

const root = document.getElementById("root");
if (!root) throw new Error("The page has no place for the application");
createRoot(root).render(
  <StrictMode>
    <CSPProvider disableStyleElements>
      <Toasts closeLabel="Close">
        <App />
      </Toasts>
    </CSPProvider>
  </StrictMode>,
);
