import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import MerchApp from "./MerchApp";
import "./merch.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MerchApp />
  </StrictMode>,
);
