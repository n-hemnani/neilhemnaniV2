import { useEffect, useState } from "react";
import SiteNavigation from "../components/SiteNavigation.jsx";

const homeDrawing = `${import.meta.env.BASE_URL}images/neilhemnanidrawing.png`;
const footerDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function HomePage() {
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    let timer;
    function updateDate() {
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      setToday(now);
      timer = setTimeout(updateDate, midnight - now);
    }
    updateDate();
    return () => clearTimeout(timer);
  }, []);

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
        <p>A WORK IN PROGRESS - {footerDate.format(today).replace(",", "").toUpperCase()}</p>
      </footer>
    </>
  );
}
