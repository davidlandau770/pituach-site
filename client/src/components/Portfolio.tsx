import { type FC, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import PageShell from "./PageShell";
import HeroSection from "../sections/HeroSection";
import ServicesSection from "../sections/ServicesSection";
import StatsSection from "../sections/StatsSection";
import ProjectsSection from "../sections/ProjectsSection";
import AboutSection from "../sections/AboutSection";
import ContactSection from "../sections/ContactSection";

const Portfolio: FC = () => {
  const { hash } = useLocation();

  const scrollTo = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }, []);

  // Coming from another page with /#section: scroll to that section.
  useEffect(() => {
    document.title = "פיתוח 770 | פיתוח אתרים ואפליקציות";
    if (!hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const t = setTimeout(() => scrollTo(hash.slice(1)), 50);
    return () => clearTimeout(t);
  }, [hash, scrollTo]);

  return (
    <PageShell>
      <HeroSection onScrollTo={scrollTo} />
      <ServicesSection />
      <StatsSection />
      <ProjectsSection />
      <AboutSection />
      <ContactSection />
    </PageShell>
  );
};

export default Portfolio;
