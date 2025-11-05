import { formatInTimeZone, toDate } from 'date-fns-tz';

export const getIndiaTime = () => {
  const timeZone = 'Asia/Kolkata';
  return toDate(new Date(), { timeZone });
};

export const formatIndiaTime = (date, formatStr = 'dd/MM/yyyy HH:mm:ss') => {
  const timeZone = 'Asia/Kolkata';
  return formatInTimeZone(date, timeZone, formatStr);
};

export const parseCSVNumber = (value) => {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  return parseFloat(value.toString().replace(/,/g, '')) || 0;
};

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatNumber = (num) => {
  return new Intl.NumberFormat('en-IN').format(num);
};

export const hasPermission = (userRole, requiredRole) => {
  const roles = ['user', 'moderator', 'admin'];
  const userRoleIndex = roles.indexOf(userRole);
  const requiredRoleIndex = roles.indexOf(requiredRole);
  return userRoleIndex >= requiredRoleIndex;
};

export const truncateText = (text, maxLength) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

export const calculatePercentage = (value, total) => {
  if (!total || total === 0) return 0;
  return ((value / total) * 100).toFixed(2);
};

export const generateSlug = (text) => {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/--+/g, '-')
    .trim();
};
