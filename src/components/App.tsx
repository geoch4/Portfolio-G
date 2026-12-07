import Navigation from "./Navigation";
import Hero from "./hero/Hero";
import About from "./sections/About";
import Skills from "./sections/Skills";
import Work from "./sections/Work";
import Certifications from "./sections/Certifications";
import Experience from "./sections/Experience";
import Achievements from "./sections/Achievements";
import Contact, { Footer } from "./sections/Contact";
import RevealObserver from "./ui/RevealObserver";
import Tracker from "./public/Tracker";
import { SmoothScroll } from "@/lib/scroll";
import { ContentProvider } from "@/lib/ContentContext";
import type { Content, Flags } from "@/lib/content";

export default function App({ content, flags }: { content: Content; flags: Flags }) {
  return (
    <ContentProvider value={{ ...content, flags }}>
    <SmoothScroll>
      <a className="skip" href="#main">Hoppa till innehållet</a>
      <Navigation />
      <main id="main">
        <Hero />
        <About />
        <Skills />
        <Work />
        <Certifications />
        <Experience />
        <Achievements />
        <Contact />
      </main>
      <Footer />
      <RevealObserver />
    </SmoothScroll>
    {flags.tracking && <Tracker sections />}
    </ContentProvider>
  );
}
