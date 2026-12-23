import { NavLink } from "react-router";

export default function SiteNavigation() {
  return (
    <nav aria-label="Main navigation">
      <ul>
        <li>
          <a>Blog</a>
        </li>
        <li>
          <a>Reviews</a>
        </li>
        <li>
          <NavLink to="/music">Music</NavLink>
        </li>
        <li>
          <a>Photos</a>
        </li>
        <li>
          <a
            href={`${import.meta.env.BASE_URL}Resume_Neil_Hemnani.pdf`}
            download
            aria-label="Download resume (PDF)">
            Resume
          </a>
        </li>
        <li>
          <a>Contact</a>
        </li>
      </ul>
    </nav>
  );
}
