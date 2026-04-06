import { format, formatDistanceToNow, isAfter, isBefore, addDays } from 'date-fns';

export const formatDate = (date) => {
  if (!date) return '—';
  return format(new Date(date), 'MMM d, yyyy');
};

export const formatDateTime = (date) => {
  if (!date) return '—';
  return format(new Date(date), 'MMM d, yyyy h:mm a');
};

export const timeAgo = (date) => {
  if (!date) return '—';
  return formatDistanceToNow(new Date(date), { addSuffix: true });
};

export const isOverdue = (date) => {
  if (!date) return false;
  return isBefore(new Date(date), new Date());
};

export const isDueSoon = (date, days = 7) => {
  if (!date) return false;
  const d = new Date(date);
  const now = new Date();
  return isAfter(d, now) && isBefore(d, addDays(now, days));
};

export const getStatusColor = (status) => {
  const map = {
    active: 'badge-active',
    pending: 'badge-pending',
    closed: 'badge-closed',
    on_hold: 'badge-on_hold',
  };
  return map[status] || 'badge-pending';
};

export const getPriorityColor = (priority) => {
  const map = {
    urgent: 'badge-urgent',
    high: 'badge-high',
    medium: 'badge-medium',
    low: 'badge-low',
  };
  return map[priority] || 'badge-medium';
};

export const getCaseTypeLabel = (type) => {
  const map = {
    civil: 'Civil',
    criminal: 'Criminal',
    family: 'Family',
    corporate: 'Corporate',
    immigration: 'Immigration',
    real_estate: 'Real Estate',
    employment: 'Employment',
    other: 'Other',
  };
  return map[type] || type;
};

export const getInitials = (name) => {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
};

export const formatFileSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const AVATAR_COLORS = [
  'bg-indigo-500', 'bg-violet-500', 'bg-blue-500', 'bg-emerald-500',
  'bg-amber-500', 'bg-rose-500', 'bg-teal-500', 'bg-orange-500',
];

export const getAvatarColor = (name) => {
  if (!name) return AVATAR_COLORS[0];
  const idx = name.charCodeAt(0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[idx];
};
