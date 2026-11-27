import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@x10/shared/runtime';

import { AboutPage } from './pages/AboutPage';
import { ControlDeskPage } from './pages/ControlDeskPage';
import { FinishChutePage } from './pages/FinishChutePage';
import { HomePage } from './pages/HomePage';
import { HopCheckPage } from './pages/HopCheckPage';
import { MapCasePage } from './pages/MapCasePage';
import { PunchCardPage } from './pages/PunchCardPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<AppShell immersive><HomePage /></AppShell>} />
      <Route path="/punch" element={<AppShell><PunchCardPage /></AppShell>} />
      <Route path="/planner" element={<AppShell><MapCasePage /></AppShell>} />
      <Route path="/controls" element={<AppShell><ControlDeskPage /></AppShell>} />
      <Route path="/finish" element={<AppShell><FinishChutePage /></AppShell>} />
      <Route path="/hops" element={<AppShell><HopCheckPage /></AppShell>} />
      <Route path="/about" element={<AppShell><AboutPage /></AppShell>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
