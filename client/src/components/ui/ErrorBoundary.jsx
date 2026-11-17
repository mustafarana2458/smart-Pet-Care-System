/**
 * Catches rendering errors in a part of the page (e.g. the map) and shows a fallback,
 * so the rest of the page keeps working.
 */
import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('[ui] Section failed to render:', error)
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children
  }
}
