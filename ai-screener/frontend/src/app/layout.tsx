import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { Toaster } from "react-hot-toast";
import Navbar from "@/components/ui/Navbar";

export const metadata: Metadata = {
  title: "TalentAI — AI Candidate Screener",
  description:
    "AI-powered candidate screening and ranking platform built for the Umurava AI Hackathon. Powered by Gemini.",
  keywords: ["AI", "recruitment", "HR", "candidate screening", "Gemini"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      </head>
      <body className="antialiased">
        <Providers>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-white/5 py-6 text-center text-xs text-white/25 font-mono">
              TalentAI © {new Date().getFullYear()} · Built for Umurava AI Hackathon · Powered by Gemini
            </footer>
          </div>
        </Providers>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "#1a1a2e",
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "12px",
              fontFamily: "'DM Sans', sans-serif",
            },
            success: { iconTheme: { primary: "#10b981", secondary: "#fff" } },
            error: { iconTheme: { primary: "#ef4444", secondary: "#fff" } },
          }}
        />
      </body>
    </html>
  );
}
