import { Hero } from "@/components/sections/Hero";
import { HomeCatalogSections } from "@/components/sections/HomeCatalogSections";
import { AboutSection } from "@/components/sections/AboutSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { Testimonials } from "@/components/sections/Testimonials";
import { FAQ } from "@/components/sections/FAQ";
import { CTABanner } from "@/components/sections/CTABanner";
import { Reveal } from "@/components/ui/Reveal";

export const revalidate = 3600;

export default function HomePage() {
  return (
    <>
      {/* El hero queda fuera de la animación: ya está en pantalla al cargar. */}
      <Hero />
      <HomeCatalogSections />
      <Reveal>
        <CTABanner
          title="Encuentra lo que necesitas"
          subtitle="Explora nuestro catálogo completo de accesorios para motos"
          buttonText="Ver todos los productos"
          buttonHref="/productos"
        />
      </Reveal>
      <Reveal>
        <Testimonials />
      </Reveal>
      <Reveal>
        <FAQ />
      </Reveal>
      <Reveal>
        <AboutSection />
      </Reveal>
      <Reveal>
        <ContactSection />
      </Reveal>
    </>
  );
}
