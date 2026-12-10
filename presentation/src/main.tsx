import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { installEmbeddedData } from "./data/real/importer";

// Подключить актуальные CSV результатов исследования автоматически при старте.
installEmbeddedData();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
