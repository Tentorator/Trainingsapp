import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import LogWorkoutPage from './pages/LogWorkoutPage';
import HistoryPage from './pages/HistoryPage';
import MuscleDetailPage from './pages/MuscleDetailPage';
import ComparisonPage from './pages/ComparisonPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/log" element={<LogWorkoutPage />} />
        <Route path="/log/:workoutId" element={<LogWorkoutPage />} />
        <Route path="/historie" element={<HistoryPage />} />
        <Route path="/muskel/:muscleId" element={<MuscleDetailPage />} />
        <Route path="/vergleich" element={<ComparisonPage />} />
        <Route path="/profil" element={<ProfilePage />} />
      </Route>
    </Routes>
  );
}
