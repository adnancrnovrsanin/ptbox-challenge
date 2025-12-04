import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";
import { Toaster } from "react-hot-toast";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: "#1e293b",
            color: "#f1f5f9",
            border: "1px solid #334155",
          },
          success: {
            iconTheme: {
              primary: "#00ff88",
              secondary: "#0a0f1a",
            },
          },
          error: {
            iconTheme: {
              primary: "#ff3366",
              secondary: "#0a0f1a",
            },
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
