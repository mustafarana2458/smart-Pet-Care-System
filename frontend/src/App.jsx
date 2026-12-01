/**
 * All website pages and who may open them.
 *   AuthProvider  keeps the signed-in user (restored from the cookie on page load)
 *   ThemeProvider applies the saved appearance settings (colours, light/dark)
 *   ProtectedRoute sends signed-out visitors to /signin; PublicOnlyRoute sends signed-in users to /dashboard
 *   AppLayout     is the sidebar + top bar frame around every signed-in page
 */
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ThemeProvider } from './theme/ThemeContext'
import { ProtectedRoute, PublicOnlyRoute } from './components/RouteGuards'
import LandingPage    from './pages/LandingPage'
import SignUp         from './pages/SignUp'
import SignIn         from './pages/SignIn'
import Dashboard      from './pages/Dashboard'
import PetProfile     from './pages/PetProfile'
import BreedDetection from './pages/BreedDetection'
import HealthGuide    from './pages/HealthGuide'
import HealthTopic    from './pages/HealthTopic'
import Breeds         from './pages/Breeds'
import BreedProfile   from './pages/BreedProfile'
import DietPlan       from './pages/DietPlan'
import VetLocator     from './pages/VetLocator'
import Settings       from './pages/Settings'
import VerifyEmail    from './pages/VerifyEmail'
import AppLayout      from './components/AppLayout'
import NotFound       from './pages/NotFound'

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/" element={<LandingPage />} />
          {/* Link from the verification email: works signed in or not */}
          <Route path="/verify-email" element={<VerifyEmail />} />

          {/* Only for signed-out users */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/signup" element={<SignUp />} />
            <Route path="/signin" element={<SignIn />} />
          </Route>

          {/* Signed-in users only (sidebar + topbar layout) */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/pets"      element={<PetProfile />} />
              <Route path="/detect"    element={<BreedDetection />} />
              <Route path="/health"    element={<HealthGuide />} />
              <Route path="/health/:slug" element={<HealthTopic />} />
              <Route path="/breeds"    element={<Breeds />} />
              <Route path="/breeds/:slug" element={<BreedProfile />} />
              <Route path="/diet"      element={<DietPlan />} />
              <Route path="/vets"      element={<VetLocator />} />
              <Route path="/settings"  element={<Settings />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
      </ThemeProvider>
    </AuthProvider>
  )
}
