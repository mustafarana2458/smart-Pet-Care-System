/**
 * Public landing page. Every statement here describes a feature that exists in the app.
 */
import { Link } from 'react-router-dom'
import { Camera, UtensilsCrossed, BookOpen, MapPin, ArrowRight, Star, Dna } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import usePageTitle from '../hooks/usePageTitle'

const features = [
  { icon: Camera,          color: 'bg-tint-orange', label: 'AI Breed Detection', desc: 'Upload a photo to tell whether it is a cat or a dog and see its most likely breeds.' },
  { icon: Dna,             color: 'bg-tint-pink', label: 'Breed Health',       desc: 'Common health issues, care and heat tolerance for 130+ breeds, plus local mixed breeds.' },
  { icon: UtensilsCrossed, color: 'bg-tint-green', label: 'Diet Plans',         desc: 'Daily calories, portions and foods to avoid, based on breed, age, weight and activity.' },
  { icon: BookOpen,        color: 'bg-tint-blue', label: 'Health Guide',       desc: 'Diseases, parasites, emergencies and vaccination schedules for Pakistan.' },
  { icon: MapPin,          color: 'bg-tint-purple', label: 'Vet Locator',        desc: 'Find veterinary clinics across Pakistan on a map, nearest first, with call and directions.' },
]

const steps = [
  ['📸', 'Add your pet', 'Create a profile, or upload a photo to detect the breed.'],
  ['🤖', 'AI analysis', 'Our AI models check for a cat or dog and suggest the breed.'],
  ['📋', 'Get guidance', 'See breed health, a diet plan, health topics and nearby vets.'],
]

export default function LandingPage() {
  usePageTitle(null)
  const { isAuthenticated } = useAuth()

  return (
    <div className="min-h-screen bg-page font-body">
      {/* ── NAV ── */}
      <nav className="bg-parchment border-b border-border px-4 sm:px-8 py-3 sm:py-4 flex items-center justify-between sticky top-0 z-50">
        <Link to="/" className="flex items-center gap-2 sm:gap-3">
          <div className="w-9 h-9 bg-dark rounded-xl flex items-center justify-center text-lg">🐾</div>
          <span className="font-display font-bold text-base sm:text-lg text-text-main">Smart Pet Care System</span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-3">
          {isAuthenticated ? (
            <Link to="/dashboard" className="bg-dark text-cream text-sm font-semibold px-4 sm:px-5 py-2.5 rounded-xl hover:bg-mid transition-colors">
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link to="/signin" className="text-sm font-medium text-text-soft hover:text-dark transition-colors px-3 sm:px-4 py-2">Sign In</Link>
              <Link to="/signup" className="bg-dark text-cream text-sm font-semibold px-4 sm:px-5 py-2.5 rounded-xl hover:bg-mid transition-colors">Get Started</Link>
            </>
          )}
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="max-w-5xl mx-auto px-4 sm:px-8 pt-12 sm:pt-20 pb-12 sm:pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-cream border border-border rounded-full px-4 py-1.5 text-xs font-semibold text-mid mb-6">
          <Star size={12} className="fill-mid text-mid" /> AI-powered care for cats and dogs
        </div>
        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold text-text-main leading-tight mb-6">
          Care Smarter,<br />
          <span className="text-mid">Love Deeper</span>
        </h1>
        <p className="text-base sm:text-lg text-text-soft max-w-2xl mx-auto mb-8 sm:mb-10 leading-relaxed">
          Identify your pet's breed with AI, learn about breed health, get a personalised diet plan,
          explore the health guide and find vets across Pakistan, all in one place.
        </p>
        <div className="flex items-center justify-center gap-3 sm:gap-4 flex-wrap">
          <Link to={isAuthenticated ? '/dashboard' : '/signup'}
            className="flex items-center gap-2 bg-dark text-cream font-semibold px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl
                       hover:bg-mid transition-all duration-200 hover:-translate-y-0.5 shadow-lg text-sm">
            {isAuthenticated ? 'Open dashboard' : 'Create free account'} <ArrowRight size={16} />
          </Link>
          {!isAuthenticated && (
            <Link to="/signin"
              className="flex items-center gap-2 bg-parchment text-text-main font-semibold px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl
                         border border-border hover:border-sage transition-all duration-200 text-sm">
              Sign In
            </Link>
          )}
        </div>

        {/* Hero illustration */}
        <div className="mt-12 sm:mt-16 bg-parchment rounded-2xl border border-border shadow-lg p-4 sm:p-6 max-w-3xl mx-auto" aria-hidden="true">
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {[['🐕', 'German Shepherd', 'Dog'], ['🐈', 'Persian', 'Cat'], ['🐩', 'Poodle', 'Dog']].map(([e, n, t]) => (
              <div key={n} className="bg-cream-light rounded-xl p-3 sm:p-4 text-center">
                <div className="text-2xl sm:text-3xl mb-2">{e}</div>
                <p className="text-[11px] sm:text-xs font-semibold text-text-main">{n}</p>
                <p className="text-[11px] sm:text-xs text-mid font-bold mt-1">{t}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 h-2 bg-cream rounded-full overflow-hidden">
            <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-dark to-mid confidence-bar" />
          </div>
          <p className="text-xs text-text-muted mt-2">Analysing breed characteristics…</p>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-8 py-12 sm:py-16">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-text-main text-center mb-2">Everything Your Pet Needs</h2>
        <p className="text-center text-text-muted mb-8 sm:mb-10 text-sm">Built around the health of cats and dogs in Pakistan.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
          {features.map(({ icon: Icon, color, label, desc }) => (
            <div key={label} className="bg-parchment rounded-xl border border-border p-5 shadow-card hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
              <div className={`w-11 h-11 ${color} rounded-xl flex items-center justify-center mb-3`}>
                <Icon size={20} className="text-dark" />
              </div>
              <p className="font-semibold text-sm text-text-main mb-1">{label}</p>
              <p className="text-xs text-text-muted leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="max-w-4xl mx-auto px-4 sm:px-8 py-12 sm:py-16 text-center">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-text-main mb-8 sm:mb-10">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          {steps.map(([emoji, title, desc]) => (
            <div key={title} className="bg-parchment rounded-xl border border-border p-6 shadow-card">
              <div className="w-12 h-12 bg-dark rounded-full flex items-center justify-center text-xl mx-auto mb-3">{emoji}</div>
              <p className="font-semibold text-text-main mb-1">{title}</p>
              <p className="text-xs text-text-muted">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      {!isAuthenticated && (
        <section className="max-w-3xl mx-auto px-4 sm:px-8 pb-12 sm:pb-16 text-center">
          <div className="bg-gradient-to-br from-dark to-mid rounded-2xl p-8 sm:p-12 shadow-lg">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-cream mb-3">Ready to Get Started?</h2>
            <p className="text-cream/80 mb-8 text-sm">Create a free account and add your first pet.</p>
            <Link to="/signup" className="inline-flex items-center gap-2 bg-cream text-dark font-bold px-8 py-4 rounded-xl hover:bg-cream-light transition-colors text-sm">
              Create Free Account <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      )}

      {/* ── FOOTER ── */}
      <footer className="bg-parchment border-t border-border py-6 px-4 text-center text-xs text-text-muted">
        © {new Date().getFullYear()} Smart Pet Care System: Final Year Project, The University of Lahore.
        <br />This information is for general awareness and does not constitute veterinary diagnosis or treatment.
      </footer>
    </div>
  )
}
