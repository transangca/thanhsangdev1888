import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Màn hình dự phòng tiếng Việt giúp giao diện không bao giờ bị trắng trơn nếu có lỗi runtime trên trình duyệt.
 */
export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'Lỗi hiển thị không xác định.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('AppErrorBoundary caught error:', error, info);
  }

  private handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  private handleResetLocalCache = () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem('tra_cuu_cong_cai_dat_v1');
        window.localStorage.removeItem('tra_cuu_cong_lich_su_v1');
      } catch {
        // Bỏ qua nếu trình duyệt chặn bộ nhớ
      }
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen flex items-center justify-center p-6"
          style={{
            backgroundColor: '#070b12',
            color: '#f1f5f9',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl p-6 text-center space-y-4"
            style={{
              backgroundColor: '#101725',
              border: '1px solid #1e293b',
            }}
          >
            <img
              src="/assets/tra-cuu-cong-loading.gif"
              alt="Tra Cứu Cổng"
              className="w-52 h-auto mx-auto object-contain select-none"
            />
            <h1 className="text-lg font-bold" style={{ color: '#f0b949' }}>
              Giao diện gặp lỗi khi hiển thị
            </h1>
            <p className="text-sm leading-relaxed" style={{ color: '#cbd5e1' }}>
              Trình duyệt vừa phát sinh sự cố trong lúc nạp trang. Bạn có thể tải lại ngay hoặc đặt lại bộ nhớ tạm giao diện.
            </p>
            {this.state.errorMessage && (
              <div
                className="text-xs rounded-lg p-3 text-left break-words font-mono"
                style={{
                  backgroundColor: '#0b101b',
                  border: '1px solid #334155',
                  color: '#fb7185',
                }}
              >
                {this.state.errorMessage}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: '#f0b949',
                  color: '#110c02',
                }}
              >
                Tải lại trang
              </button>
              <button
                type="button"
                onClick={this.handleResetLocalCache}
                className="px-4 py-2 rounded-xl text-sm font-medium cursor-pointer"
                style={{
                  backgroundColor: '#182235',
                  border: '1px solid #334155',
                  color: '#f1f5f9',
                }}
              >
                Xóa bộ nhớ tạm & tải lại
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
