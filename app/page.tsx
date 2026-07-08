import type { Metadata } from "next";

import { FeaturesSection } from "@/components/landing/features-section";
import { FinalCtaSection } from "@/components/landing/final-cta-section";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHeader } from "@/components/landing/landing-header";
import { ModulesSection } from "@/components/landing/modules-section";

export const metadata: Metadata = {
  title: { absolute: "Fluent — Personalized vocabulary learning" },
  description:
    "Build your own vocabulary decks and drill them with active recall and spaced repetition until words stick.",
};

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col">
      <LandingHeader />
      <div className="flex w-full flex-1 flex-col items-center">
        <div className="flex w-full max-w-6xl flex-col gap-24 px-5 py-16 sm:py-24">
          <HeroSection />
          <FeaturesSection />
          <HowItWorksSection />
          <ModulesSection />
          <FinalCtaSection />
        </div>
      </div>
      <LandingFooter />
    </main>
  );
}
