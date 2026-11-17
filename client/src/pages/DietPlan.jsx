import { useState } from 'react'
import { Scale } from 'lucide-react'

const pets = [
  { id:1, name:'Max',   breed:'Golden Retriever', age:3,  weight:28, activity:'High',   calories:'1,800–2,100', meals:'2–3' },
  { id:2, name:'Luna',  breed:'Persian Cat',      age:2,  weight:4,  activity:'Medium', calories:'250–300',     meals:'2'   },
  { id:3, name:'Buddy', breed:'Labrador',         age:1,  weight:20, activity:'High',   calories:'1,600–1,900', meals:'3'   },
]

const nutrition = [
  { label:'Protein',       pct:25, range:'450–525g', color:'from-dark to-mid'     },
  { label:'Fat',           pct:15, range:'270–315g', color:'from-sage to-[#6B8F5E]'},
  { label:'Carbohydrates', pct:40, range:'720–840g', color:'from-[#C8A84B] to-cream-dark'},
  { label:'Fiber',         pct:5,  range:'90–105g',  color:'from-[#7AB57A] to-[#5A9A5A]'},
]

const goodFoods = {
  Dog:['High-protein dry kibble','Lean chicken / turkey','Brown rice & oats','Carrots & broccoli','Salmon (omega-3)','Plain yogurt'],
  Cat:['High-protein wet food','Cooked chicken / fish','Tuna (occasional)','Pumpkin puree','Cooked eggs','Commercial cat food'],
}
const avoidFoods = ['Chocolate','Grapes & raisins','Onions & garlic','Xylitol (artificial sweetener)','Macadamia nuts','Raw dough / yeast']

const schedule = [
  { time:'8:00 AM',  emoji:'🌅', name:'Morning Meal', amount:'280–350g kibble', type:'Main'  },
  { time:'1:00 PM',  emoji:'☀️', name:'Midday Snack', amount:'Small treat / veggies', type:'Snack' },
  { time:'6:00 PM',  emoji:'🌙', name:'Evening Meal', amount:'280–350g kibble', type:'Main'  },
]

export default function DietPlan() {
  const [selected, setSelected] = useState(pets[0])

  return (
    <div className="p-7">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-main">Diet Plan</h1>
          <p className="text-sm text-text-muted mt-0.5">Customised nutrition plan based on breed, age & weight</p>
        </div>
        {/* Pet selector */}
        <div className="flex gap-2">
          {pets.map(p => (
            <button key={p.id} onClick={()=>setSelected(p)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-all
                          ${selected.id===p.id?'bg-dark text-cream':'bg-parchment border border-border text-text-soft hover:border-sage'}`}>
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Hero Banner */}
      <div className="rounded-xl p-7 mb-5 text-cream shadow-lg"
        style={{background:'linear-gradient(135deg,#622B14 0%,#995F2F 100%)'}}>
        <p className="text-xs font-semibold tracking-widest opacity-80 mb-1 uppercase">🍽️ Breed Nutrition Profile</p>
        <h2 className="font-display text-2xl font-bold mb-5">{selected.name} — {selected.breed}</h2>
        <div className="grid grid-cols-4 gap-5">
          {[
            ['Breed',          selected.breed          ],
            ['Age Group',      `Adult (${selected.age} yrs)`],
            ['Weight',         `${selected.weight} kg` ],
            ['Activity Level', selected.activity       ],
          ].map(([k,v]) => (
            <div key={k}>
              <p className="text-xs opacity-70 mb-1">{k}</p>
              <p className="font-bold text-base">{v}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-5">
        <div className="stat-card">
          <p className="text-xs text-text-muted mb-1">Daily Calories</p>
          <p className="font-display text-2xl font-bold text-text-main">{selected.calories} <span className="text-sm font-normal text-text-muted">kcal</span></p>
        </div>
        <div className="stat-card">
          <p className="text-xs text-text-muted mb-1">Meals Per Day</p>
          <p className="font-display text-2xl font-bold text-text-main">{selected.meals} <span className="text-sm font-normal text-text-muted">times/day</span></p>
        </div>
      </div>

      {/* Nutritional Breakdown */}
      <div className="card mb-5">
        <div className="flex items-center gap-2 mb-5">
          <Scale size={16} className="text-mid" />
          <h3 className="font-display text-base font-bold text-text-main">Nutritional Breakdown</h3>
        </div>
        <div className="space-y-5">
          {nutrition.map(({ label, pct, range, color }) => (
            <div key={label}>
              <div className="flex justify-between items-center mb-2">
                <p className="text-sm font-semibold text-text-main">{label}</p>
                <p className="text-xs text-text-muted">{range}</p>
              </div>
              <div className="pbar-track">
                <div className={`pbar-fill bg-gradient-to-r ${color} confidence-bar`}
                  style={{width:`${pct}%`}} />
              </div>
              <p className="text-xs text-text-muted mt-1">{pct}% of daily intake</p>
            </div>
          ))}
        </div>
      </div>

      {/* Food & Schedule */}
      <div className="grid grid-cols-3 gap-4">
        {/* Recommended */}
        <div className="card">
          <h3 className="font-semibold text-sm text-text-main mb-4 flex items-center gap-2">
            <span className="text-green-600">✅</span> Recommended Foods
          </h3>
          <ul className="space-y-2">
            {(goodFoods[selected.breed.includes('Cat')?'Cat':'Dog'] || goodFoods.Dog).map(f => (
              <li key={f} className="flex items-center gap-2 text-xs text-text-soft py-1.5
                                     border-b border-border last:border-b-0">
                <span className="text-green-600 font-bold shrink-0">✓</span>{f}
              </li>
            ))}
          </ul>
        </div>

        {/* Avoid */}
        <div className="card">
          <h3 className="font-semibold text-sm text-text-main mb-4 flex items-center gap-2">
            <span className="text-red-500">❌</span> Foods to Avoid
          </h3>
          <ul className="space-y-2">
            {avoidFoods.map(f => (
              <li key={f} className="flex items-center gap-2 text-xs text-text-soft py-1.5
                                     border-b border-border last:border-b-0">
                <span className="text-red-500 font-bold shrink-0">✕</span>{f}
              </li>
            ))}
          </ul>
        </div>

        {/* Schedule */}
        <div className="card">
          <h3 className="font-semibold text-sm text-text-main mb-4 flex items-center gap-2">
            <span>🕐</span> Meal Schedule
          </h3>
          <div className="space-y-0">
            {schedule.map(({ time, emoji, name, amount, type }) => (
              <div key={time} className="flex items-center gap-3 py-3 border-b border-border last:border-b-0">
                <p className="font-display text-sm font-bold text-dark w-16 shrink-0">{time}</p>
                <span className="text-xl">{emoji}</span>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-text-main">{name}</p>
                  <p className="text-xs text-text-muted">{amount}</p>
                </div>
                <span className="text-xs font-semibold px-2 py-1 bg-cream rounded-full text-mid">{type}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
