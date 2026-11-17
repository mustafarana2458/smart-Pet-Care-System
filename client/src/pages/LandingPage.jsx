import { Link } from 'react-router-dom'
import { Camera, UtensilsCrossed, BookOpen, MapPin, ArrowRight, Star } from 'lucide-react'

const features = [
  { icon: Camera,          color: 'bg-[#FFF0E0]', label: 'AI Breed Detection',      desc: 'Identify your pet\'s breed instantly by uploading a photo.' },
  { icon: UtensilsCrossed, color: 'bg-[#E8F5E9]', label: 'Personalized Diet Plans', desc: 'Get tailored nutrition recommendations based on breed & age.' },
  { icon: BookOpen,        color: 'bg-[#E8F0FD]', label: 'Health Guide',            desc: 'Learn about common diseases, symptoms, and prevention tips.' },
  { icon: MapPin,          color: 'bg-[#F3E5F5]', label: 'Vet Locator',            desc: 'Find nearby veterinary clinics with ratings & directions.' },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F0E8D0] font-body">
      {/* ── NAV ── */}
      <nav className="bg-parchment border-b border-border px-8 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-dark rounded-xl flex items-center justify-center text-lg">🐾</div>
          <span className="font-display font-bold text-lg text-text-main">Smart Pet Care</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/signin" className="text-sm font-medium text-text-soft hover:text-dark transition-colors px-4 py-2">
            Sign In
          </Link>
          <Link to="/signup" className="bg-dark text-cream text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-mid transition-colors">
            Get Started
          </Link>
        </div>
      </nav>

      {/* ── HERO ── */}
      <section className="max-w-5xl mx-auto px-8 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-cream border border-border rounded-full px-4 py-1.5 text-xs font-semibold text-mid mb-6">
          <Star size={12} className="fill-mid text-mid" /> AI-Powered Pet Management Platform
        </div>
        <h1 className="font-display text-5xl md:text-6xl font-bold text-text-main leading-tight mb-6">
          Care Smarter,<br />
          <span className="text-mid">Love Deeper</span>
        </h1>
        <p className="text-lg text-text-soft max-w-2xl mx-auto mb-10 leading-relaxed">
          Identify your pet's breed with AI, get personalised diet plans, explore health guides,
          and locate nearby vets — all in one beautiful platform.
        </p>
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <Link to="/signup"
            className="flex items-center gap-2 bg-dark text-cream font-semibold px-8 py-4 rounded-xl
                       hover:bg-mid transition-all duration-200 hover:-translate-y-0.5 shadow-lg text-sm">
            Start for Free <ArrowRight size={16} />
          </Link>
          <Link to="/signin"
            className="flex items-center gap-2 bg-parchment text-text-main font-semibold px-8 py-4 rounded-xl
                       border border-border hover:border-sage transition-all duration-200 text-sm">
            Sign In
          </Link>
        </div>

        {/* Hero visual */}
        <div className="mt-16 bg-parchment rounded-2xl border border-border shadow-lg p-6 max-w-3xl mx-auto">
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-cream-light rounded-xl p-4 text-center">
              <div className="text-3xl mb-2">🐕</div>
              <p className="text-xs font-semibold text-text-main">Golden Retriever</p>
              <p className="text-xs text-mid font-bold mt-1">Dog</p>
            </div>
            <div className="bg-cream-light rounded-xl p-4 text-center">
              <div className="text-3xl mb-2">🐈</div>
              <p className="text-xs font-semibold text-text-main">Persian Cat</p>
              <p className="text-xs text-mid font-bold mt-1">Cat</p>
            </div>
            <div className="bg-cream-light rounded-xl p-4 text-center">
              <div className="text-3xl mb-2">🐩</div>
              <p className="text-xs font-semibold text-text-main">Poodle</p>
              <p className="text-xs text-mid font-bold mt-1">Dog</p>
            </div>
          </div>
          <div className="mt-4 h-2 bg-cream rounded-full overflow-hidden">
            <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-dark to-mid confidence-bar" />
          </div>
          <p className="text-xs text-text-muted mt-2">AI analysing breed characteristics…</p>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="max-w-5xl mx-auto px-8 py-16">
        <h2 className="font-display text-3xl font-bold text-text-main text-center mb-2">
          Everything Your Pet Needs
        </h2>
        <p className="text-center text-text-muted mb-10 text-sm">
          A complete ecosystem built around your pet's health and happiness.
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {features.map(({ icon: Icon, color, label, desc }) => (
            <div key={label} className="bg-parchment rounded-xl border border-border p-5 shadow-card
                                        hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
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
      <section className="max-w-4xl mx-auto px-8 py-16 text-center">
        <h2 className="font-display text-3xl font-bold text-text-main mb-10">How It Works</h2>
        <div className="grid grid-cols-3 gap-6">
          {[
            ['📸','Upload Photo','Take or upload a clear photo of your pet.'],
            ['🤖','AI Analysis','Our CNN model identifies breed in seconds.'],
            ['📋','Get Insights','View diet, health guide, and nearby vets.'],
          ].map(([emoji, title, desc], i) => (
            <div key={title} className="relative">
              {i < 2 && <div className="absolute top-6 left-full w-full h-px bg-border -translate-x-1/2 z-0" />}
              <div className="relative z-10 bg-parchment rounded-xl border border-border p-6 shadow-card">
                <div className="w-12 h-12 bg-dark rounded-full flex items-center justify-center text-xl mx-auto mb-3">{emoji}</div>
                <p className="font-semibold text-text-main mb-1">{title}</p>
                <p className="text-xs text-text-muted">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="max-w-3xl mx-auto px-8 pb-16 text-center">
        <div className="bg-gradient-to-br from-dark to-mid rounded-2xl p-12 shadow-lg">
          <h2 className="font-display text-3xl font-bold text-cream mb-3">Ready to Get Started?</h2>
          <p className="text-sage mb-8 text-sm">Create a free account and start caring smarter today.</p>
          <Link to="/signup"
            className="inline-flex items-center gap-2 bg-cream text-dark font-bold px-8 py-4 rounded-xl
                       hover:bg-cream-light transition-colors text-sm">
            Create Free Account <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-parchment border-t border-border py-6 text-center text-xs text-text-muted">
        © {new Date().getFullYear()} Smart Pet Care System — Final Year Project by Muhammad Mustafa Qureshi
      </footer>
    </div>
  )
}
