import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./proto.css";
import { ThemeProvider } from "@/hooks/use-theme";
import { MotionProvider } from "@/motion/provider";
import { Gallery } from "./gallery";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider defaultMode="dark" defaultSkin="quiet" storageKey="hx-tpl-theme">
      <MotionProvider>
        <Gallery />
      </MotionProvider>
    </ThemeProvider>
  </StrictMode>,
);
