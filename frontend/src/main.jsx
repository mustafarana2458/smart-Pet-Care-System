/**
 * Entry point of the React website: mounts <App /> (routes, providers) into index.html.
 * Global styles (Tailwind and theme colour variables) come from index.css.
 */
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
