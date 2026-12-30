import React from 'react';

interface BouncingDotsProps {
  /** Kích thước chấm: 'xs' cho nút/nhãn nhỏ, 'sm' cho dòng trạng thái chuẩn */
  size?: 'xs' | 'sm';
  /** Màu sắc: 'gold' mặc định nổi bật, 'current' kế thừa màu chữ hiện tại */
  tone?: 'gold' | 'current';
  className?: string;
}

/**
 * Ba chấm nhảy nối tiếp nhau (wave bounce) đặt ngay sau các nhãn trạng thái "Đang ...".
 */
export const BouncingDots: React.FC<BouncingDotsProps> = ({
  size = 'sm',
  tone = 'gold',
  className = '',
}) => {
  const dotSize = size === 'xs' ? 'w-1 h-1' : 'w-[5px] h-[5px]';
  const dotGap = size === 'xs' ? 'gap-[3px] ml-1.5' : 'gap-1 ml-1.5';
  const dotColor = tone === 'current' ? 'bg-current' : 'bg-[var(--accent-gold)]';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-end align-middle ${dotGap} ${className}`}
    >
      <span
        className={`bouncing-dot rounded-full ${dotSize} ${dotColor}`}
        style={{ animationDelay: '0ms' }}
      />
      <span
        className={`bouncing-dot rounded-full ${dotSize} ${dotColor}`}
        style={{ animationDelay: '150ms' }}
      />
      <span
        className={`bouncing-dot rounded-full ${dotSize} ${dotColor}`}
        style={{ animationDelay: '300ms' }}
      />
    </span>
  );
};
