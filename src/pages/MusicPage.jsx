import { Link } from "react-router";
import SiteNavigation from "../components/SiteNavigation.jsx";
import { homePath } from "../paths.js";

const tracks = [
  { id: "2457668889", title: "kinesis_128bpm" },
  { id: "2209379414", title: "chocolate_134bpm" },
  { id: "2205857179", title: "whycantusee_82bpm" },
  { id: "2205853895", title: "mortensen_131bpm" },
  { id: "2205853179", title: "cold brew_135bpm" },
];

function soundCloudPlayerUrl(id) {
  const trackUrl = encodeURIComponent(`https://api.soundcloud.com/tracks/${id}`);
  return `https://w.soundcloud.com/player/?url=${trackUrl}&color=%236bd472&auto_play=false&visual=true&show_artwork=true&show_comments=false`;
}

export default function MusicPage() {
  return (
    <>
      <header className="subpage-header">
        <h1 className="site-name">
          <Link to={homePath}>neil hemnani</Link>
        </h1>
        <SiteNavigation />
      </header>
      <main>
        <ul className="track-list">
          {tracks.map(({ id, title }) => (
            <li key={id}>
              <iframe
                title={`SoundCloud player for ${title}`}
                height="166"
                allow="autoplay; encrypted-media"
                src={soundCloudPlayerUrl(id)}
              />
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
