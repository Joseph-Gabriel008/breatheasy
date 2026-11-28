import { Component } from 'react';
import { translate } from '../data/translations.js';
import { Disclaimer } from './Disclaimer.jsx';

/**
 * Catch unexpected rendering errors without losing the full page.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <main className="error-boundary" id="main-content">
          <h1>Something went wrong</h1>
          <p>
            Please refresh the page. Your saved family profile and checklist remain on this device.
          </p>
          <button
            className="button button-primary"
            onClick={() => window.location.reload()}
            type="button"
          >
            Refresh BreatheEasy
          </button>
          <Disclaimer compact t={(key) => translate(document.documentElement.lang, key)} />
        </main>
      );
    }
    return this.props.children;
  }
}
