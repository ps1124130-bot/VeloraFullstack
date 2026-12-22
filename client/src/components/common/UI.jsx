import { ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';
import { STATUS_BADGE_MAP } from '../../utils/format';

export const BrandLogo = ({ light = false, compact = false }) => (
  <div className="inline-flex items-center gap-2.5 select-none">
    <div
      className={`w-9 h-9 rounded-full flex items-center justify-center border ${
        light
          ? 'bg-[#3D0E1B] border-[#C8A253] text-[#E8D5A3]'
          : 'bg-[#5A1828] border-[#C8A253] text-[#FAF6F0]'
      }`}
    >
      <Sparkles className="w-4 h-4" />
    </div>
    <div className="leading-none">
      <span
        className={`font-serif text-xl sm:text-2xl font-bold tracking-[0.22em] block ${
          light ? 'text-[#E8D5A3]' : 'text-[#3D0E1B]'
        }`}
      >
        VELORA
      </span>
      {!compact && (
        <span
          className={`text-[9px] tracking-[0.2em] uppercase block mt-0.5 ${
            light ? 'text-[#FAF6F0]/75' : 'text-[#6E5A52]'
          }`}
        >
          Luxury Events
        </span>
      )}
    </div>
  </div>
);

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  disabled = false,
  type = 'button',
  ...props
}) => {
  const variants = {
    primary:
      'bg-[#5A1828] hover:bg-[#3D0E1B] text-[#FAF6F0] border border-[#C8A253]/50 shadow-sm',
    secondary:
      'bg-[#C8A253] hover:bg-[#B28C3D] text-[#2B211E] font-semibold border border-[#E8D5A3]',
    outline:
      'bg-transparent hover:bg-[#EFE7DA] text-[#3D0E1B] border border-[#5A1828]/40',
    ghost: 'bg-transparent hover:bg-[#EFE7DA]/70 text-[#2B211E]',
    danger: 'bg-rose-700 hover:bg-rose-800 text-white border border-rose-500',
  };

  const sizes = {
    sm: 'px-3.5 py-1.5 text-xs rounded-lg',
    md: 'px-5 py-2.5 text-sm rounded-xl',
    lg: 'px-7 py-3.5 text-base rounded-xl',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      )}
      {children}
    </button>
  );
};

export const Badge = ({ status, className = '' }) => {
  const style = STATUS_BADGE_MAP[status] || 'bg-stone-100 text-stone-800 border-stone-300';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${style} ${className}`}
    >
      {status}
    </span>
  );
};

export const Card = ({ children, className = '', ...props }) => (
  <div
    className={`bg-white rounded-2xl border border-[#EFE7DA] luxury-shadow ${className}`}
    {...props}
  >
    {children}
  </div>
);

export const Modal = ({ open, onClose, title, children, maxWidth = 'max-w-2xl' }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B211E]/60 backdrop-blur-xs">
      <div
        className={`relative w-full ${maxWidth} max-h-[90vh] overflow-y-auto bg-[#FAF6F0] rounded-2xl border border-[#C8A253]/40 shadow-2xl`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#FAF6F0]/95 backdrop-blur border-b border-[#EFE7DA]">
          <h3 className="font-serif text-2xl font-semibold text-[#3D0E1B]">{title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6E5A52] hover:text-[#3D0E1B] hover:bg-[#EFE7DA]"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog = ({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message,
  confirmText = 'Confirm',
  variant = 'danger',
  loading = false,
}) => (
  <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
    <p className="text-sm text-[#6E5A52] mb-6 leading-relaxed">{message}</p>
    <div className="flex justify-end gap-3">
      <Button variant="outline" onClick={onClose} disabled={loading}>
        Cancel
      </Button>
      <Button variant={variant} onClick={onConfirm} loading={loading}>
        {confirmText}
      </Button>
    </div>
  </Modal>
);

export const SkeletonCard = ({ className = '' }) => (
  <div className={`bg-white rounded-2xl border border-[#EFE7DA] p-5 animate-pulse ${className}`}>
    <div className="h-44 bg-[#EFE7DA] rounded-xl mb-4" />
    <div className="h-5 bg-[#EFE7DA] rounded w-3/4 mb-2" />
    <div className="h-4 bg-[#EFE7DA]/70 rounded w-1/2 mb-4" />
    <div className="h-9 bg-[#EFE7DA] rounded-xl w-full" />
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="text-center py-14 px-6 bg-white rounded-2xl border border-dashed border-[#C8A253]/50">
    {Icon && (
      <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#FAF6F0] border border-[#EFE7DA] flex items-center justify-center text-[#5A1828]">
        <Icon className="w-7 h-7" />
      </div>
    )}
    <h4 className="font-serif text-2xl font-semibold text-[#3D0E1B] mb-2">{title}</h4>
    <p className="text-sm text-[#6E5A52] max-w-md mx-auto mb-6">{description}</p>
    {action}
  </div>
);

export const Pagination = ({ page, totalPages, onPageChange }) => {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-4 border-t border-[#EFE7DA] mt-4">
      <span className="text-xs text-[#6E5A52]">
        Page <strong className="text-[#3D0E1B]">{page}</strong> of {totalPages}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="w-4 h-4" /> Prev
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};
