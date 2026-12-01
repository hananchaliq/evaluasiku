import { AudienceAndPreview } from "@/components/home/AudienceAndPreview";
import { FaqAndFooter } from "@/components/home/FaqAndFooter";
import { FeaturesAndWorkflow } from "@/components/home/FeaturesAndWorkflow";
import { HeroSection } from "@/components/home/HeroSection";
import { Navbar } from "@/components/home/Navbar";
import { SmoothScrollProvider } from "@/components/home/SmoothScrollProvider";
import { WorkflowPinnedSection } from "@/components/home/WorkflowPinnedSection";

export default function HomePage() {
  return (
    <SmoothScrollProvider>
      <div className="min-h-screen bg-bg text-text">
        <Navbar />
        <main>
          <HeroSection />
          <WorkflowPinnedSection />
          <FeaturesAndWorkflow />
          <AudienceAndPreview />
          <FaqAndFooter />
        </main>
      </div>
    </SmoothScrollProvider>
  );
}
