import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast-provider";

export const metadata: Metadata = {
  title: "MonoDesk — IT-Support. Klar organisiert. Intelligent unterstützt.",
  description:
    "KI-gestützter IT-Service-Desk für strukturierte Ticketbearbeitung, Wissensmanagement und technische Diagnose.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de">
      <head>
        <meta name="color-scheme" content="light" />
      </head>
      <body className="min-h-screen bg-[var(--md-bg)] text-[var(--md-text)] antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
