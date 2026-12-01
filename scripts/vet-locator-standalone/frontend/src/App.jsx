/**
 * Standalone Vet Locator shell: a slim top bar (app name + theme picker) and the Vet Locator
 * page. There is no login and no other page; every address shows the Vet Locator.
 *
 * The page itself (pages/VetLocator.jsx) and everything under components/ is the same code
 * as in the full Smart Pet Care System app.
 */
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { PawPrint } from 'lucide-react'
import VetLocator from './pages/VetLocator'
import { ThemeProvider, useTheme } from './theme/ThemeContext'
import { THEMES } from './theme/palette'

function ThemePicker() {
  const { appearance, update } = useTheme()
  return (
    <label className="flex items-center gap-2 text-xs text-text-soft">
      <span className="hidden sm:inline">Theme</span>
      <select value={appearance.theme} onChange={(e) => update({ theme: e.target.value })} aria-label="Colour theme"
        className="bg-parchment border border-border rounded-lg px-2 py-1.5 text-xs text-text-main">
        {THEMES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
    </label>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-parchment/95 px-4 sm:px-7 py-3 backdrop-blur">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-dark text-cream flex items-center justify-center"><PawPrint size={17} /></span>
            <span className="font-display font-bold text-text-main">Smart Pet Care System</span>
            <span className="text-xs text-text-muted hidden sm:inline">· Vet Locator</span>
          </div>
          <ThemePicker />
        </header>
        <main>
          <Routes>
            <Route path="*" element={<VetLocator />} />
          </Routes>
        </main>
      </BrowserRouter>
    </ThemeProvider>
  )
}
