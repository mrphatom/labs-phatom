import { useEffect } from 'react';
import { ScrollProgressBar } from '../components/ScrollProgressBar';
import { HeroAndServices } from '../components/HeroAndServices';
import { ProcessSection } from '../components/ProcessSection';
import { FeaturedWorkSection } from '../components/FeaturedWorkSection';
import { FinaleSection } from '../components/FinaleSection';

export function HomePage() {
  useEffect(() => {
    const targetSection = sessionStorage.getItem('scrollToSection');
    if (targetSection) {
      sessionStorage.removeItem('scrollToSection');
      const timer = setTimeout(() => {
        const el = document.getElementById(targetSection);
        if (el) {
          if (window.__lenis) {
            window.__lenis.scrollTo(el, { offset: 0 });
          } else {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <main>
      <ScrollProgressBar />
      <HeroAndServices />
      <ProcessSection />
      <FeaturedWorkSection />
      <FinaleSection />
    </main>
  );
}
