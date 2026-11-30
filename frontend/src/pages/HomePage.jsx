import LandingSection from "../components/home-page-section/LandingSection";
import ExploreLocalLucena from "../components/home-page-section/ExploreSection";
import BrowseByCategory from "../components/home-page-section/BrowseByCategorySection";
import HiddenGems from "../components/home-page-section/HiddenGemsSection";
import SurpriseSection from "../components/home-page-section/SurpriseSection";

function HomePage() {
  return (
    <main className="min-h-screen bg-background">

      <section
        id="home"
        className="scroll-mt-24 py-12"
      >
        <LandingSection />
      </section>

      <section
        id="discover"
        className="scroll-mt-24 bg-surface py-12"
      >
        <ExploreLocalLucena />
      </section>

      <section
        id="browse"
        className="scroll-mt-18 bg-surface py-12"
      >
        <BrowseByCategory />
      </section>

      <section
        id="hidden-gems"
        className="scroll-mt-18 bg-surface py-12"
      >
        <HiddenGems />
      </section>

      <section
        id="surprise-me"
        className="scroll-mt-18 py-12"
      >
        <SurpriseSection />
      </section>

    </main>
  );
}

export default HomePage;
