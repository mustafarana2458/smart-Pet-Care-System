// Small React hook used by every page to set the browser tab title.
import { useEffect } from 'react'

const APP_NAME = 'Smart Pet Care System'

/** Sets the browser tab title, e.g. "Diet Plan · Smart Pet Care System". Pass null for the plain app name. */
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : `${APP_NAME}: AI pet care for cats and dogs`
  }, [title])
}
