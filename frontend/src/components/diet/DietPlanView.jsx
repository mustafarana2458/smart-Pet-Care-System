/**
 * A saved diet plan: calculation (shown step by step), portions, example meals,
 * foods to avoid, water and summer tips, notes and sources. Also the print layout.
 */
import { Link } from 'react-router-dom'
import { AlertOctagon, Printer, Droplets, Scale, UtensilsCrossed, ExternalLink, Info } from 'lucide-react'

const FOOD_TYPE_LABEL = { dry: 'Dry food', wet: 'Wet food', home: 'Home-cooked' }
const SEVERITY_TAG = {
  toxic: { text: 'Toxic', cls: 'bg-red-100 text-red-700' },
  unsafe: { text: 'Unsafe', cls: 'bg-orange-100 text-orange-700' },
  upset: { text: 'Upsets stomach', cls: 'bg-yellow-100 text-yellow-800' },
}
const WEIGHT_STYLE = {
  over: 'border-amber-200 bg-amber-50 text-amber-900',
  under: 'border-amber-200 bg-amber-50 text-amber-900',
  'in-range': 'border-green-200 bg-green-50 text-green-900',
  'not-assessed': 'border-border bg-cream-light text-text-soft',
}

const formatDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
const ageText = (m) => (m >= 12 ? `${Math.floor(m / 12)} yr${m >= 24 ? 's' : ''}${m % 12 ? ` ${m % 12} mo` : ''}` : `${m} mo`)

function Section({ title, icon: Icon, children, className = '' }) {
  return (
    <section className={`card print-section ${className}`}>
      <h3 className="font-display text-base font-bold text-text-main mb-3 flex items-center gap-2">
        {Icon && <Icon size={16} className="text-mid" />} {title}
      </h3>
      {children}
    </section>
  )
}

function MealTable({ rows }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-[11px] uppercase tracking-wider text-text-muted border-b border-border">
          <th className="py-1.5 pr-2">Food (cooked, plain)</th><th className="py-1.5 pr-2 text-right">Grams / day</th><th className="py-1.5 text-right">kcal</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.food} className="border-b border-border last:border-b-0">
            <td className="py-1.5 pr-2 text-text-soft">{r.food}</td>
            <td className="py-1.5 pr-2 text-right font-semibold text-text-main">{r.grams} g</td>
            <td className="py-1.5 text-right text-text-muted">{r.kcal}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default function DietPlanView({ plan }) {
  const { inputs, result, guidance } = plan
  const species = inputs.species
  const stageNotes = [...plan.situationNotes, ...plan.breedDietNotes, ...result.notes]

  return (
    <div className="space-y-4 diet-plan">
      {/* Header */}
      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">Diet plan</p>
            <h2 className="font-display text-2xl font-bold text-text-main">{plan.petName}</h2>
            <p className="text-sm text-text-soft mt-1">
              {inputs.breedName || (species === 'dog' ? 'Dog' : 'Cat')} · {result.lifeStage.label} · {ageText(inputs.ageMonths)} · {inputs.weightKg} kg
            </p>
            <p className="text-xs text-text-muted mt-1">Generated {formatDate(plan.createdAt)} · {FOOD_TYPE_LABEL[inputs.foodType]}</p>
          </div>
          <button onClick={() => window.print()}
            className="no-print flex items-center justify-center gap-2 border border-dark text-dark text-sm font-semibold px-4 py-2 rounded-xl hover:bg-cream transition-colors">
            <Printer size={15} /> Print
          </button>
        </div>
      </div>

      {inputs.medicalCondition && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border-2 border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertOctagon size={18} className="shrink-0 mt-0.5" />
          <span><strong>Medical condition:</strong> follow your vet’s prescribed diet. This general plan may not be suitable for {plan.petName}.</span>
        </div>
      )}

      <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
        <Info size={16} className="shrink-0 mt-0.5" />
        <span>{guidance.usageNote}</span>
      </div>

      {/* Key numbers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ['Daily energy', `${result.kcalPerDay} kcal`],
          ['Meals per day', result.meals.text.split(' (')[0]],
          [result.portion ? `${FOOD_TYPE_LABEL[result.portion.foodType]} per day` : 'Treats (max)', result.portion ? `${result.portion.gramsPerDay} g` : `${result.treats.maxKcal} kcal`],
          ['Water (approx.)', `${result.waterMlPerDay} ml / day`],
        ].map(([k, val]) => (
          <div key={k} className="stat-card !p-4">
            <p className="text-[11px] text-text-muted mb-1">{k}</p>
            <p className="font-display text-xl font-bold text-text-main">{val}</p>
          </div>
        ))}
      </div>

      {/* Calculation */}
      <Section title="How the calories were calculated" icon={Scale}>
        <ol className="space-y-2">
          {result.steps.map((s, i) => (
            <li key={s.label} className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 text-sm">
              <span className="w-6 h-6 rounded-full bg-dark text-cream text-xs font-bold flex items-center justify-center shrink-0">{i + 1}</span>
              <span className="font-semibold text-text-main sm:w-56">{s.label}</span>
              <code className="text-xs bg-cream-light rounded px-2 py-1 text-text-soft flex-1">{s.formula}</code>
              <span className="font-bold text-mid sm:w-32 sm:text-right">{s.value}</span>
            </li>
          ))}
        </ol>
        <p className="text-xs text-text-muted mt-3">
          RER = resting energy requirement (70 × body weight<sup>0.75</sup>). The factor depends on life stage, neuter status and activity
          (WSAVA / AAHA reference values). This is a starting estimate: weigh your pet every 2–4 weeks and adjust portions by about 10%.
        </p>
      </Section>

      {/* Weight check */}
      <div className={`rounded-xl border px-4 py-3 text-sm ${WEIGHT_STYLE[result.weight.status]}`}>
        <strong>Weight check: </strong>{result.weight.message}
      </div>

      {/* Portions */}
      {result.portion && (
        <Section title={`${FOOD_TYPE_LABEL[result.portion.foodType]} portions`} icon={UtensilsCrossed}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
            <div className="bg-cream-light rounded-xl p-3"><p className="text-[11px] text-text-muted">Per day</p><p className="text-lg font-bold text-text-main">{result.portion.gramsPerDay} g</p></div>
            <div className="bg-cream-light rounded-xl p-3"><p className="text-[11px] text-text-muted">Per meal ({result.meals.count} meals)</p><p className="text-lg font-bold text-text-main">{result.portion.gramsPerMeal} g</p></div>
            <div className="bg-cream-light rounded-xl p-3"><p className="text-[11px] text-text-muted">Food energy used</p><p className="text-lg font-bold text-text-main">{result.portion.kcalPerKg} kcal/kg</p></div>
          </div>
          <code className="block text-xs bg-cream-light rounded px-2 py-1 text-text-soft mb-2">{result.portion.formula}</code>
          {result.portion.usedDefaultDensity && (
            <p className="text-xs text-amber-800">A typical energy value was used. For accuracy, enter the kcal/kg from your food’s label.</p>
          )}
          <p className="text-xs text-text-muted mt-1">Weigh food with a kitchen scale. If you give treats, reduce the main food by the same calories (treats max {result.treats.maxKcal} kcal/day).</p>
          <p className="text-xs text-text-muted">{result.meals.text}.</p>
        </Section>
      )}

      {/* Home-cooked */}
      {inputs.foodType === 'home' && (
        <Section title="Home-cooked example" icon={UtensilsCrossed}>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 mb-3">{guidance.homeCookedWarning}</div>
          {result.homeCooked ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div><p className="text-sm font-semibold text-text-main mb-1">Option A: chicken day</p><MealTable rows={result.homeCooked.chicken} /></div>
              <div><p className="text-sm font-semibold text-text-main mb-1">Option B: fish day</p><MealTable rows={result.homeCooked.fish} /></div>
              <p className="text-xs text-text-muted lg:col-span-2">
                Divide the day’s food into {result.meals.text.toLowerCase()}. No salt, oil, spices, onion or garlic. Remove all bones.
                Energy values from USDA FoodData Central.
              </p>
            </div>
          ) : (
            <p className="text-sm text-text-soft">
              As a treat, about <strong>{result.treats.catChickenGrams} g of plain boiled chicken</strong> per day (≈ {result.treats.maxKcal} kcal,
              {result.treats.percent ?? 10}% of daily calories) is fine. The rest should be a complete commercial cat food.
            </p>
          )}
        </Section>
      )}

      {/* Notes */}
      {stageNotes.length > 0 && (
        <Section title="Notes for this pet" icon={Info}>
          <ul className="space-y-1.5">{stageNotes.map((n) => <li key={n} className="text-sm text-text-soft">• {n}</li>)}</ul>
          {inputs.breedSlug && (
            <Link to={`/breeds/${inputs.breedSlug}`} className="no-print text-sm font-semibold text-mid hover:text-dark mt-2 inline-block">Breed health profile →</Link>
          )}
        </Section>
      )}

      {/* Foods to avoid */}
      <Section title="Foods to avoid" icon={AlertOctagon}>
        <div className="space-y-2">
          {guidance.foodsToAvoid.map((f) => (
            <div key={f.food} className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-3 border-b border-border last:border-b-0 pb-2">
              <span className={`tag ${SEVERITY_TAG[f.severity].cls} shrink-0 self-start`}>{SEVERITY_TAG[f.severity].text}</span>
              <div className="text-sm">
                <p className="font-semibold text-text-main">{f.food}</p>
                <p className="text-xs text-text-soft">{f.reason}{' '}
                  {f.healthGuideSlug && <Link to={`/health/${f.healthGuideSlug}`} className="no-print font-semibold text-mid">More →</Link>}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section title="Safe foods" icon={UtensilsCrossed}>
          <ul className="space-y-1.5">
            {guidance.safeFoods.map((f) => (
              <li key={f.food} className="text-sm"><span className="text-green-600 font-bold">✓</span> <span className="font-semibold text-text-main">{f.food}</span> <span className="text-text-muted text-xs">{f.note}</span></li>
            ))}
          </ul>
        </Section>
        <Section title={`Water (about ${result.waterMlPerDay} ml/day) & Lahore summer`} icon={Droplets}>
          <ul className="space-y-1.5">{guidance.waterAndSummerTips.map((t) => <li key={t} className="text-sm text-text-soft">• {t}</li>)}</ul>
        </Section>
      </div>

      <section className="card print-section">
        <h3 className="font-display text-sm font-bold text-text-main mb-2">Sources</h3>
        <ul className="space-y-1">
          {guidance.sources.map((s) => (
            <li key={s.title} className="text-xs">
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-mid hover:text-dark inline-flex items-center gap-1">{s.title} <ExternalLink size={10} className="no-print" /></a>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-text-muted mt-2">Smart Pet Care System · formula version {result.formulaVersion}{result.rulesVersion != null ? `, diet rules version ${result.rulesVersion}` : ''}.</p>
      </section>
    </div>
  )
}
