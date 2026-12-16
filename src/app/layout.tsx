import type { Metadata, Viewport } from "next";
import "@fontsource/mukta/400.css";
import "@fontsource/mukta/500.css";
import "@fontsource/mukta/600.css";
import "@fontsource/mukta/700.css";
import "@fontsource/fraunces/600.css";
import "@fontsource/fraunces/700.css";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { MoharProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "Mohar — Ghar ki rasoi se, har shelf tak",
  description: "Mohar is an AI growth coach for India's home-based and micro food makers. Tech4Bharat 6.3 prototype.",
  icons: { icon: "/img/seal.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#B83228",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MoharProvider>
          <AppShell>{children}</AppShell>
        </MoharProvider>
      </body>
    </html>
  );
}
