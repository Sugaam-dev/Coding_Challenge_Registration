import React, { Suspense } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { RegistrationWizard } from "@/features/registration/RegistrationWizard";

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-[#080D1B] text-white">
      <Navbar />
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl px-4 py-24 text-center text-sm text-[#AAB4C8]">
            Loading registration workflow...
          </div>
        }
      >
        <RegistrationWizard />
      </Suspense>
      <Footer />
    </div>
  );
}
