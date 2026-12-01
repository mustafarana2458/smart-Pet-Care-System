/**
 * Number that counts up from 0 when it first appears (dashboard stats).
 * 400 ms with an ease-out curve; shows the final number at once when animations are reduced
 * (Settings > Reduce animations, or the device's reduced-motion setting).
 */
import { useEffect, useState } from 'react'
import { reduceMotionActive } from '../../theme/applyTheme'

const DURATION_MS = 400

export default function CountUp({ value }) {
  const target = Number(value) || 0
  const [shown, setShown] = useState(() => (reduceMotionActive() ? target : 0))

  useEffect(() => {
    if (reduceMotionActive() || target === 0) { setShown(target); return undefined }
    let frame
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / DURATION_MS)
      setShown(Math.round(target * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target])

  return <span className="tabular-nums">{shown}</span>
}
