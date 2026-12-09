import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button, Card, Icon } from '../design-system';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Đã xảy ra lỗi giao diện không mong muốn.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('[LOCK TF IN] Uncaught UI error:', error, info.componentStack);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="ds-workspace-bg flex min-h-dvh items-center justify-center p-5 text-[var(--ds-text-primary)]">
        <Card padding="lg" radius="xl" className="w-full max-w-[420px] text-center">
          <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--ds-status-danger-soft)] text-[var(--ds-status-danger)]">
            <Icon name="info" size="md" />
          </div>
          <h1 className="font-display text-[22px] font-semibold leading-[1.2] tracking-[-0.015em] text-[var(--ds-text-primary)]">
            Đã xảy ra sự cố hiển thị
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ds-text-secondary)]">
            Dữ liệu của bạn vẫn an toàn trên máy chủ. Bạn có thể thử khôi phục ngay hoặc tải lại ứng dụng.
          </p>
          {this.state.errorMessage && (
            <p className="mt-3 rounded-[10px] bg-[var(--ds-bg-inset)] px-3 py-2 font-mono text-[11px] text-[var(--ds-text-muted)] break-words">
              {this.state.errorMessage}
            </p>
          )}
          <div className="mt-5 flex items-center justify-center gap-2">
            <Button variant="secondary" onClick={this.handleReset}>
              Thử lại
            </Button>
            <Button variant="primary" onClick={() => window.location.reload()}>
              Tải lại ứng dụng
            </Button>
          </div>
        </Card>
      </div>
    );
  }
}
