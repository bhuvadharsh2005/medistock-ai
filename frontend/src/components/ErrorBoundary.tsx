import React from 'react';
import { MaterialIcon } from './MaterialIcon';

interface ErrorBoundaryState {
  readonly hasError: boolean;
  readonly errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { readonly children: React.ReactNode },
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message || 'Unexpected rendering error' };
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-light-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-lg p-6 flex flex-col gap-4 text-center">
            <span className="w-12 h-12 mx-auto rounded-full bg-light-error-container text-light-on-error-container inline-flex items-center justify-center">
              <MaterialIcon name="warning" className="text-[24px]" />
            </span>
            <h1 className="font-title text-title-lg text-light-on-surface">
              Something went wrong
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/dashboard')}
              className="mx-auto px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary text-label-lg ms-btn"
            >
              Reload Dashboard
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
