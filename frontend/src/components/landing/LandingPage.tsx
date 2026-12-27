import React, { useEffect } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { LandingNavbar } from './LandingNavbar';
import { LandingHero } from './LandingHero';
import { ScrollExperience } from './ScrollExperience';
import { ProblemSolution } from './ProblemSolution';
import { HowItWorks } from './HowItWorks';
import { IndustrySolutions } from './IndustrySolutions';
import { RoiCalculator } from './RoiCalculator';
import { PricingSection } from './PricingSection';
import { DemoRequestModal } from './DemoRequestModal';
import { LocationCompareSection } from './LocationCompareSection';
import { FaqSection } from './FaqSection';
import { LandingFooter } from './LandingFooter';
import { AuditReportModal } from '../sidebar/AuditReportModal';
import { UpgradePaywallModal } from '../billing/UpgradePaywallModal';

import { AmbientBackground } from '../ui/AmbientBackground';

export const LandingPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <div className="relative min-h-screen bg-[#FAFAFA] dark:bg-[#0B0C0D] text-[#111312] dark:text-[#F5F7F6] font-sans overflow-x-clip">
      {/* Subtle Swiss Architectural Background (fixed at z-0) */}
      <AmbientBackground />

      {/* Content Layer */}
      <div className="relative z-10">
        {/* Minimalist Smooth Scroll Progress Bar */}
        <div className="fixed top-0 left-0 right-0 h-[2px] z-[100] pointer-events-none">
          <motion.div
            className="h-full bg-[#0E9F6E]"
            style={{
              scaleX,
              transformOrigin: '0%',
            }}
          />
        </div>

        <LandingNavbar />

        <main>
          <LandingHero />
          <ScrollExperience />
          <ProblemSolution />
          <LocationCompareSection />
          <HowItWorks />
          <IndustrySolutions />
          <RoiCalculator />
          <PricingSection />
          <FaqSection />
        </main>

        <LandingFooter />
      </div>

      {/* Modals rendered outside z-10 content wrapper so they sit cleanly ABOVE z-[20] MorphObject */}
      <AuditReportModal />
      <DemoRequestModal />
      <UpgradePaywallModal />
    </div>
  );
};

export default LandingPage;
