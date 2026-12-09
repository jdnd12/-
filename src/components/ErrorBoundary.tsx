import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMessage = '요청을 처리하는 중 예기치 않은 오류가 발생했습니다.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error) {
        if (parsed.error.includes('Quota exceeded')) {
          displayMessage = '일일 데이터베이스 사용 한도를 초과했습니다. 내일 다시 시도해 주세요.';
        } else if (parsed.error.includes('Missing or insufficient permissions')) {
          displayMessage = '데이터 접근 권한이 없거나 로그인 세션이 만료되었습니다.';
        } else {
          displayMessage = parsed.error;
        }
      }
    } catch {
      if (error.message) {
        displayMessage = error.message;
      }
    }

    return {
      hasError: true,
      message: displayMessage,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application error caught by ErrorBoundary:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-3 text-red-700 mb-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="text-base font-semibold text-slate-900">문제가 발생했습니다</h1>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">{this.state.message}</p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              새로고침
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
