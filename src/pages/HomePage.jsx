import SiteNavigation from "../components/SiteNavigation.jsx";

const homeDrawing = `${import.meta.env.BASE_URL}images/neilhemnanidrawing.png`;

export default function HomePage() {
  return (
    <>
      <header>
        <h1 className="site-name">
          <img
            className="home-drawing"
            src={homeDrawing}
            width="725"
            height="348"
            alt="Neil Hemnani"
          />
        </h1>
      </header>
      <main>
        <SiteNavigation />
      </main>
      <footer className="home-footer">
        <p>A WORK IN PROGRESS - DEC 17 2026</p>
      </footer>
    </>
  );
}
