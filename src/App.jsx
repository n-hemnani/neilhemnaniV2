import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useMatch } from "react-router";
import DancingSkeleton from "./components/DancingSkeleton.jsx";
import HomePage from "./pages/HomePage.jsx";
import MusicPage from "./pages/MusicPage.jsx";
import { homePath, musicPath } from "./paths.js";

export default function App() {
  const { pathname } = useLocation();
  const isMusic = Boolean(useMatch(musicPath));

  useEffect(() => {
    document.title = isMusic ? "Music | Neil Hemnani" : "Neil Hemnani";
    window.scrollTo(0, 0);
  }, [pathname, isMusic]);

  return (
    <>
      <div className={`site-page ${isMusic ? "music-page" : "home-page"}`}>
        <Routes>
          <Route path={homePath} element={<HomePage />} />
          <Route path={musicPath} element={<MusicPage />} />
          <Route path="*" element={<Navigate to={homePath} replace />} />
        </Routes>
      </div>
      <DancingSkeleton showBasketball={pathname === homePath} />
    </>
  );
}
