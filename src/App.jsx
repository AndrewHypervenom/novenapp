import { BrowserRouter as Router, Navigate, Routes, Route } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "./context/ThemeContext";
import { FontSizeProvider } from "./context/FontSizeContext";
import { ProgressProvider } from "./context/ProgressContext";
import Layout from "./components/layout/Layout";
import Sky from "./components/scene/Sky";
import Home from "./pages/Home";
import DayView from "./pages/DayView";
import GozosView from "./pages/Gozos";
import DaysView from "./pages/Days";
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Analytics } from '@vercel/analytics/react';

const App = () => {
  return (
    <>
      <ThemeProvider>
        <FontSizeProvider>
          <ProgressProvider>
            <MotionConfig reducedMotion="user">
              <Router>
                <Sky />
                <Routes>
                  <Route element={<Layout />}>
                    <Route path="/" element={<Home />} />
                    <Route path="/days" element={<DaysView />} />
                  </Route>
                  <Route path="/day/:dayNumber" element={<DayView />} />
                  {/* Misma página con y sin letra: la pandereta no se vuelve a cargar */}
                  <Route element={<GozosView />}>
                    <Route path="/gozos" element={null} />
                    <Route path="/pandereta" element={null} />
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Router>
            </MotionConfig>
          </ProgressProvider>
        </FontSizeProvider>
      </ThemeProvider>
      <SpeedInsights />
      <Analytics />
    </>
  );
};

export default App;
