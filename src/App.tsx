import { BrowserRouter as Router, Routes, Route, Outlet } from 'react-router-dom';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { EnhancedErrorBoundary } from './components/ui/EnhancedErrorBoundary';
import Navigation from './components/Navigation';
import Dashboard from './pages/Dashboard';
import SocialMedia from './pages/SocialMedia';
import Calendar from './pages/Calendar';
import Ideation from './pages/Ideation';
import Strategy from './pages/Strategy';
import Library from './pages/Library';
import Analytics from './pages/Analytics';
import Collaboration from './pages/Collaboration';
import PricingPage from './features/billing/pages/PricingPage.tsx';
import BillingPage from './features/billing/pages/BillingPage.tsx';
import Login from './pages/Login.tsx';
import { AuthProvider } from './contexts/AuthContext.tsx';
import ProtectedRoute from './components/ProtectedRoute.tsx';

const MainLayout = () => (
  <div className="min-h-screen bg-cream">
    <Navigation />
    <main className="transition-all duration-300 ease-in-out">
      <Outlet />
    </main>
  </div>
);

function App() {
  return (
    <EnhancedErrorBoundary level="page">
      <DndProvider backend={HTML5Backend}>
        <Router>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route element={<ProtectedRoute />}>
                <Route element={<MainLayout />}>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/social" element={<SocialMedia />} />
                  <Route path="/calendar" element={<Calendar />} />
                  <Route path="/ideation" element={<Ideation />} />
                  <Route path="/strategy" element={<Strategy />} />
                  <Route path="/library" element={<Library />} />
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/collaboration" element={<Collaboration />} />
                  <Route path="/pricing" element={<PricingPage />} />
                  <Route path="/billing" element={<BillingPage />} />
                </Route>
              </Route>
            </Routes>
          </AuthProvider>
        </Router>
      </DndProvider>
    </EnhancedErrorBoundary>
  );
}

export default App;
