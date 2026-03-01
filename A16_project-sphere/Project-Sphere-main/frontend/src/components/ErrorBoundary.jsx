import { Component } from 'react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log to console so it appears in browser devtools
    // and is easier to screenshot/share
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          padding: '32px',
          maxWidth: '720px',
          margin: '40px auto',
          borderRadius: '12px',
          border: '1px solid #fed7d7',
          background: '#fff5f5',
          color: '#742a2a',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
        }}>
          <h2 style={{ marginBottom: '12px' }}>Something went wrong in this page.</h2>
          <p style={{ marginBottom: '8px' }}>
            Please take a screenshot of this box and share it with the developer.
          </p>
          {this.state.error && (
            <pre style={{
              marginTop: '16px',
              padding: '12px',
              borderRadius: '8px',
              background: '#fff',
              color: '#c53030',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              fontSize: '13px',
              maxHeight: '260px',
              overflow: 'auto'
            }}>
              {String(this.state.error?.message || this.state.error)}
            </pre>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

