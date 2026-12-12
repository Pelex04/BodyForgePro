import { Component } from "react";

/** Shows a friendly screen instead of a blank page when something crashes. */
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Unhandled error:", error, info?.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        role="alert"
        className="min-h-screen bg-black text-white flex items-center justify-center p-6 text-center"
      >
        <div className="max-w-md">
          <h1 className="text-3xl font-black uppercase mb-3">
            Something went wrong
          </h1>
          <p className="text-gray-400 mb-6">
            The page hit an unexpected problem. Reloading usually fixes it.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-lg font-bold uppercase tracking-wider transition-colors"
          >
            Reload page
          </button>
        </div>
      </div>
    );
  }
}
