import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useMatch } from "react-router";
import DancingSkeleton from "./components/DancingSkeleton.jsx";
import HomePage from "./pages/HomePage.jsx";
import MusicPage from "./pages/MusicPage.jsx";

export default function App() {
  const { pathname } = useLocation();
  const isMusic = Boolean(useMatch("/music"));

  useEffect(() => {
    document.title = isMusic ? "Music | Neil Hemnani" : "Neil Hemnani";
    window.scrollTo(0, 0);
  }, [pathname, isMusic]);

  return (
    <>
      <div className={`site-page ${isMusic ? "music-page" : "home-page"}`}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/music" element={<MusicPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <DancingSkeleton />
    </>
  );
}
