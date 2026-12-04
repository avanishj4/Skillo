"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface SectionErrorBoundaryProps {
  children: ReactNode;
  sectionLabel?: string;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches unexpected client render errors within major workspace sections so
 * student data remains safe and the user can retry without reloading the app.
 */
export class SectionErrorBoundary extends Component<
  SectionErrorBoundaryProps,
  SectionErrorBoundaryState
> {
  state: SectionErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SectionErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Intentionally silent in production UI; keep local state intact
    void error;
    void info;
  }

  render() {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          className="rounded-3xl bg-bg-surface p-8 text-center space-y-4 max-w-lg mx-auto my-8"
        >
          <h2 className="text-xl font-bold text-text-primary">
            {this.props.sectionLabel
              ? `Could not display ${this.props.sectionLabel}`
              : "Something went wrong here"}
          </h2>
          <p className="text-[16px] text-text-secondary leading-relaxed">
            Your roadmap, streak, and portfolio are still saved on this device.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-semibold bg-teal text-white hover:bg-deep-green"
          >
            Try again
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}
