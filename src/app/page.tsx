import { Calculator } from "@/components/Calculator";
import { CalculatorBand, Faq, Hero, HowItWorks, Levers, Quotes, SiteFooter, SiteHeader } from "@/components/landing/Landing";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <Hero />
        <CalculatorBand>
          <Calculator />
        </CalculatorBand>
        <HowItWorks />
        <Levers />
        <Quotes />
        <Faq />
      </main>
      <SiteFooter />
    </>
  );
}
