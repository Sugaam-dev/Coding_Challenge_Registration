import type { Metadata } from "next";
import "@/styles/globals.css";
import { AppProviders } from "@/hooks/useAuth";

export const metadata: Metadata = {
  title: "PMRG Code for Society Challenge | All-India Innovation Challenge",
  description:
    "30 Days. Real Problems. Meaningful Innovation. Organised by PMRG Solutions — solve real-world civic challenges in Medicine, Water, Reading, and Fraud.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#080D1B] text-white antialiased selection:bg-[#00D4FF]/30 selection:text-white">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
