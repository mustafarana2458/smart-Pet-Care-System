import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// NOTE: stats, notifications and pets below are still placeholder data.
// They are replaced with the user's real data in Phase 2 (Pet Profiles + Dashboard).

const stats = [
  { icon:'🐾', num:3,  label:'Total Pets',      bg:'bg-[#E8F0FD]' },
  { icon:'🔬', num:5,  label:'Breed Analyses',  bg:'bg-[#E8F5E9]' },
  { icon:'🍽️', num:3,  label:'Diet Plans',      bg:'bg-[#FFF3E0]' },
  { icon:'🔔', num:5,  label:'Notifications',   bg:'bg-[#F3E5F5]' },
]

const quickActions = [
  { icon:'📤', title:'Upload Pet Image',  sub:'Detect breed using AI',         path:'/detect' },
  { icon:'➕', title:'Add Pet Profile',   sub:'Register a new pet',            path:'/pets'   },
  { icon:'❤️', title:'View Health Guide', sub:'Disease info & prevention',     path:'/health' },
  { icon:'📍', title:'Find Vet Nearby',   sub:'Locate veterinary clinics',     path:'/vets'   },
]

const notifications = [
  { text:'Vaccination reminder for Max is due in 3 days.', time:'2 hours ago'  },
  { text:"Breed detection completed for Luna — Persian Cat identified.", time:'Yesterday' },
  { text:'New diet plan generated for Buddy (Golden Retriever).', time:'2 days ago' },
]

const pets = [
  { emoji:'🐕', name:'Max',   breed:'Golden Retriever', age:'3 yrs', type:'Dog' },
  { emoji:'🐈', name:'Luna',  breed:'Persian Cat',      age:'2 yrs', type:'Cat' },
  { emoji:'🐩', name:'Buddy', breed:'Labrador',         age:'1 yr',  type:'Dog' },
]

export default function Dashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const firstName = user?.name?.split(' ')[0] || 'there'

  return (
    <div className="p-7">
      {/* Welcome */}
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-text-main">Welcome, {firstName} 👋</h1>
        <p className="text-sm text-text-muted mt-0.5">Here's what's happening with your pets today.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-7">
        {stats.map(({ icon, num, label, bg }) => (
          <div key={label} className="stat-card">
            <div className={`w-11 h-11 ${bg} rounded-xl flex items-center justify-center text-xl mb-3`}>{icon}</div>
            <p className="font-display text-3xl font-bold text-text-main">{num}</p>
            <p className="text-xs text-text-muted mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <h2 className="font-display text-lg font-bold text-text-main mb-4">Quick Actions</h2>
      <div className="grid grid-cols-4 gap-4 mb-7">
        {quickActions.map(({ icon, title, sub, path }) => (
          <button key={title} onClick={() => navigate(path)} className="qa-card text-left">
            <div className="text-3xl mb-3">{icon}</div>
            <p className="font-semibold text-sm text-text-main mb-1">{title}</p>
            <p className="text-xs text-text-muted">{sub}</p>
          </button>
        ))}
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-2 gap-5">
        {/* Notifications */}
        <div className="card">
          <h3 className="font-display text-base font-bold text-text-main mb-4">Recent Notifications</h3>
          <div className="space-y-0">
            {notifications.map(({ text, time }) => (
              <div key={text} className="flex gap-3 py-3 border-b border-border last:border-b-0">
                <div className="w-2 h-2 rounded-full bg-mid mt-2 shrink-0" />
                <div>
                  <p className="text-sm text-text-soft leading-snug">{text}</p>
                  <p className="text-xs text-text-muted mt-1">{time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* My Pets */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold text-text-main">My Pets</h3>
            <button onClick={() => navigate('/pets')}
              className="flex items-center gap-1.5 bg-dark text-cream text-xs font-semibold
                         px-3 py-1.5 rounded-lg hover:bg-mid transition-colors">
              + Add Pet
            </button>
          </div>
          <div className="space-y-0">
            {pets.map(({ emoji, name, breed, age, type }) => (
              <div key={name} onClick={() => navigate('/pets')}
                className="flex items-center gap-3 py-3 border-b border-border last:border-b-0
                           cursor-pointer hover:bg-cream-light -mx-5 px-5 transition-colors">
                <div className="w-10 h-10 bg-cream-light rounded-xl flex items-center justify-center text-xl shrink-0">{emoji}</div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-text-main">{name}</p>
                  <p className="text-xs text-text-muted">{breed} · {age}</p>
                </div>
                <span className={`tag text-xs ${type==='Dog' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                  {type}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
