export const formatINR = (paise) => {
  const inr = Math.round(Number(paise || 0)) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(inr);
};

export const paiseToInr = (paise) => Math.round(Number(paise || 0)) / 100;

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const resolveAssetUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const base = (import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000').replace(/\/$/, '');
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
};

export const STATUS_BADGE_MAP = {
  Pending: 'bg-amber-100 text-amber-900 border-amber-300',
  Accepted: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  Rejected: 'bg-rose-100 text-rose-900 border-rose-300',
  'Not Selected': 'bg-stone-200 text-stone-800 border-stone-300',
  'Payment Pending': 'bg-orange-100 text-orange-900 border-orange-300',
  Confirmed: 'bg-teal-100 text-teal-900 border-teal-300',
  'In Progress': 'bg-indigo-100 text-indigo-900 border-indigo-300',
  Completed: 'bg-[#5A1828]/10 text-[#3D0E1B] border-[#C8A253]',
  Cancelled: 'bg-neutral-200 text-neutral-700 border-neutral-300',
  Unpaid: 'bg-rose-50 text-rose-800 border-rose-200',
  Partial: 'bg-amber-50 text-amber-800 border-amber-300',
  Paid: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  Successful: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  Failed: 'bg-rose-50 text-rose-800 border-rose-200',
  Refunded: 'bg-sky-50 text-sky-800 border-sky-200',
};
