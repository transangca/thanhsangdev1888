import Swal from 'sweetalert2';
import type { SweetAlertIcon } from 'sweetalert2';

export type ToastTone = 'success' | 'warning' | 'danger' | 'info';

export interface NotificationAction {
  label: string;
  onClick: () => void;
}

export interface NotificationInput {
  title: string;
  message?: string;
  tone?: ToastTone;
  country?: string;
  durationMs?: number;
  meta?: string;
  copyText?: string;
  action?: NotificationAction;
  /** Hiển thị dạng hộp thoại SweetAlert2 giữa màn hình thay vì thông báo góc trên phải */
  asModal?: boolean;
}

export interface ConfirmSweetAlertOptions {
  title: string;
  text?: string;
  confirmText?: string;
  cancelText?: string;
  tone?: 'danger' | 'warning' | 'info';
}

function mapToneToIcon(tone: ToastTone): SweetAlertIcon {
  switch (tone) {
    case 'success':
      return 'success';
    case 'warning':
      return 'warning';
    case 'danger':
      return 'error';
    default:
      return 'info';
  }
}

async function copyToClipboardSafe(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Dự phòng bằng textarea bên dưới
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function getSwal(): typeof Swal | null {
  const candidate = Swal as unknown as { fire?: unknown; mixin?: unknown; default?: typeof Swal };
  if (candidate && typeof candidate.fire === 'function' && typeof candidate.mixin === 'function') {
    return Swal;
  }
  if (
    candidate?.default &&
    typeof candidate.default.fire === 'function' &&
    typeof candidate.default.mixin === 'function'
  ) {
    return candidate.default;
  }
  return null;
}

let cachedToastMixin: typeof Swal | null = null;

function getToastMixin(): typeof Swal | null {
  const lib = getSwal();
  if (!lib) return null;
  if (!cachedToastMixin) {
    cachedToastMixin = lib.mixin({
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      showCloseButton: true,
      timerProgressBar: true,
      buttonsStyling: false,
      customClass: {
        container: 'app-swal-toast-container',
        popup: 'app-swal-popup app-swal-toast',
        icon: 'app-swal-icon',
        title: 'app-swal-title',
        htmlContainer: 'app-swal-text',
        closeButton: 'app-swal-close',
        timerProgressBar: 'app-swal-progress',
        actions: 'app-swal-actions',
      },
      didOpen: (toast) => {
        if (lib.stopTimer) toast.addEventListener('mouseenter', lib.stopTimer);
        if (lib.resumeTimer) toast.addEventListener('mouseleave', lib.resumeTimer);
      },
    });
  }
  return cachedToastMixin;
}

function inferNotification(input: string | NotificationInput): NotificationInput {
  if (typeof input !== 'string') return input;
  const lower = input.toLowerCase();
  const inferredTone: ToastTone =
    lower.includes('không tìm thấy') ||
    lower.includes('lỗi') ||
    lower.includes('không thể') ||
    lower.includes('thất bại')
      ? 'danger'
      : lower.includes('cảnh báo') || lower.includes('tạm')
        ? 'warning'
        : lower.includes('xóa') || lower.includes('gỡ') || lower.includes('thu hồi')
          ? 'info'
          : 'success';

  const inferredTitle =
    inferredTone === 'danger'
      ? 'Thông báo lưu ý'
      : inferredTone === 'warning'
        ? 'Cảnh báo hệ thống'
        : inferredTone === 'info'
          ? 'Đã cập nhật'
          : 'Thao tác hoàn tất';

  return {
    title: inferredTitle,
    message: input,
    tone: inferredTone,
    durationMs: inferredTone === 'danger' ? 4600 : 3800,
  };
}

function appendSafeMeta(container: HTMLElement | null, payload: NotificationInput, isToast: boolean) {
  if (!container) return;

  if (payload.meta || payload.country) {
    const metaEl = document.createElement('div');
    metaEl.className = 'app-swal-meta';
    const parts: string[] = [];
    if (payload.country) parts.push(payload.country);
    if (payload.meta) parts.push(payload.meta);
    metaEl.textContent = parts.join(' · ');
    container.appendChild(metaEl);
  }

  if (isToast && (payload.copyText || payload.action)) {
    const bar = document.createElement('div');
    bar.className = 'app-swal-toast-footer';

    if (payload.copyText) {
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'app-swal-inline-btn';
      copyBtn.textContent = 'Sao chép';
      copyBtn.addEventListener('click', () => {
        void copyToClipboardSafe(payload.copyText!).then((ok) => {
          copyBtn.textContent = ok ? 'Đã sao chép' : 'Không thể chép';
          window.setTimeout(() => {
            if (copyBtn.isConnected) copyBtn.textContent = 'Sao chép';
          }, 1500);
        });
      });
      bar.appendChild(copyBtn);
    }

    if (payload.action) {
      const actBtn = document.createElement('button');
      actBtn.type = 'button';
      actBtn.className = 'app-swal-inline-btn app-swal-inline-btn--primary';
      actBtn.textContent = payload.action.label;
      actBtn.addEventListener('click', () => {
        payload.action?.onClick();
        getSwal()?.close();
      });
      bar.appendChild(actBtn);
    }

    container.appendChild(bar);
  }
}

export function fireQuickCopyToast(ok: boolean): void {
  const toastMixin = getToastMixin();
  if (!toastMixin) return;
  void toastMixin.fire({
    icon: ok ? 'success' : 'error',
    titleText: ok ? 'Đã sao chép vào bộ nhớ tạm' : 'Không thể sao chép tự động',
    timer: 2200,
    customClass: {
      container: 'app-swal-toast-container',
      popup: `app-swal-popup app-swal-toast app-swal-tone--${ok ? 'success' : 'danger'}`,
      icon: 'app-swal-icon',
      title: 'app-swal-title',
      closeButton: 'app-swal-close',
      timerProgressBar: 'app-swal-progress',
    },
  });
}

export function fireSweetAlert(input: string | NotificationInput): void {
  const lib = getSwal();
  if (!lib) return;
  const payload = inferNotification(input);
  const tone: ToastTone = payload.tone ?? 'info';
  const icon = mapToneToIcon(tone);
  const timer = payload.durationMs ?? (payload.asModal ? (tone === 'danger' ? 7000 : 5600) : 4400);

  if (payload.asModal) {
    void lib
      .fire({
        icon,
        titleText: payload.title,
        text: payload.message || undefined,
        heightAuto: false,
        backdrop: true,
        showCloseButton: true,
        showConfirmButton: true,
        confirmButtonText: payload.action ? payload.action.label : 'Đóng',
        showDenyButton: Boolean(payload.copyText),
        denyButtonText: 'Sao chép',
        showCancelButton: Boolean(payload.action),
        cancelButtonText: 'Đóng',
        buttonsStyling: false,
        timer,
        timerProgressBar: true,
        reverseButtons: true,
        customClass: {
          container: 'app-swal-container',
          popup: `app-swal-popup app-swal-modal app-swal-tone--${tone}`,
          icon: 'app-swal-icon',
          title: 'app-swal-title',
          htmlContainer: 'app-swal-text',
          actions: 'app-swal-actions',
          confirmButton: 'app-swal-btn app-swal-btn--confirm',
          denyButton: 'app-swal-btn app-swal-btn--deny',
          cancelButton: 'app-swal-btn app-swal-btn--cancel',
          closeButton: 'app-swal-close',
          timerProgressBar: 'app-swal-progress',
        },
        didOpen: (popup) => {
          if (lib.stopTimer) popup.addEventListener('mouseenter', lib.stopTimer);
          if (lib.resumeTimer) popup.addEventListener('mouseleave', lib.resumeTimer);
          const content = popup.querySelector('.swal2-html-container') as HTMLElement | null;
          if (content && (payload.meta || payload.country)) {
            content.style.display = 'block';
            appendSafeMeta(content, payload, false);
          } else if (payload.meta || payload.country) {
            const titleEl = popup.querySelector('.swal2-title');
            const holder = document.createElement('div');
            holder.className = 'swal2-html-container app-swal-text';
            holder.style.display = 'block';
            appendSafeMeta(holder, payload, false);
            titleEl?.insertAdjacentElement('afterend', holder);
          }
        },
      })
      .then((result) => {
        if (result.isConfirmed && payload.action) {
          payload.action.onClick();
        } else if (result.isDenied && payload.copyText) {
          void copyToClipboardSafe(payload.copyText).then(fireQuickCopyToast);
        }
      });
    return;
  }

  const toastMixin = getToastMixin();
  if (!toastMixin) return;
  void toastMixin.fire({
    icon,
    titleText: payload.title,
    text: payload.message || undefined,
    timer,
    customClass: {
      container: 'app-swal-toast-container',
      popup: `app-swal-popup app-swal-toast app-swal-tone--${tone}`,
      icon: 'app-swal-icon',
      title: 'app-swal-title',
      htmlContainer: 'app-swal-text',
      closeButton: 'app-swal-close',
      timerProgressBar: 'app-swal-progress',
    },
    didOpen: (toast) => {
      if (lib.stopTimer) toast.addEventListener('mouseenter', lib.stopTimer);
      if (lib.resumeTimer) toast.addEventListener('mouseleave', lib.resumeTimer);
      let content = toast.querySelector('.swal2-html-container') as HTMLElement | null;
      if (payload.meta || payload.country || payload.copyText || payload.action) {
        if (!content) {
          content = document.createElement('div');
          content.className = 'swal2-html-container app-swal-text';
          const titleEl = toast.querySelector('.swal2-title');
          titleEl?.insertAdjacentElement('afterend', content);
        }
        content.style.display = 'block';
        appendSafeMeta(content, payload, true);
      }
    },
  });
}

export async function confirmSweetAlert(options: ConfirmSweetAlertOptions): Promise<boolean> {
  const lib = getSwal();
  if (!lib) return false;
  const tone = options.tone ?? 'danger';
  const result = await lib.fire({
    icon: tone === 'danger' ? 'warning' : tone,
    titleText: options.title,
    text: options.text,
    heightAuto: false,
    showCancelButton: true,
    showCloseButton: true,
    confirmButtonText: options.confirmText || 'Xác nhận',
    cancelButtonText: options.cancelText || 'Hủy',
    reverseButtons: true,
    focusCancel: true,
    buttonsStyling: false,
    customClass: {
      container: 'app-swal-container',
      popup: `app-swal-popup app-swal-modal app-swal-tone--${tone}`,
      icon: 'app-swal-icon',
      title: 'app-swal-title',
      htmlContainer: 'app-swal-text',
      actions: 'app-swal-actions',
      confirmButton:
        tone === 'danger'
          ? 'app-swal-btn app-swal-btn--danger'
          : 'app-swal-btn app-swal-btn--confirm',
      cancelButton: 'app-swal-btn app-swal-btn--cancel',
      closeButton: 'app-swal-close',
    },
  });
  return Boolean(result.isConfirmed);
}
