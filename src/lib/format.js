export const STATUSES = ['Submitted', 'Assigned', 'In Progress', 'Resolved'];
export const STATUS_NAME = { Submitted: 'Submitted', Assigned: 'Assigned', 'In Progress': 'In progress', Resolved: 'Resolved', Rejected: 'Rejected' };
export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
export const DEPARTMENTS = [
  { id: 5, name: 'Roads & Infrastructure', short: 'Roads', handles: 'Potholes, broken road edges, pavements' },
  { id: 2, name: 'Electricity & Streetlights', short: 'Electricity', handles: 'Dark streets, leaning poles, loose wires' },
  { id: 3, name: 'Water Supply & Drainage', short: 'Water', handles: 'Burst pipes, flooding, sewage' },
  { id: 1, name: 'Sanitation & Waste', short: 'Sanitation', handles: 'Garbage, overflowing bins, dumping' },
  { id: 4, name: 'Public Safety & General', short: 'Safety', handles: 'Parks, fallen trees, anything unsafe' },
];

export const isOpen = (status) => status !== 'Resolved' && status !== 'Rejected';

const DAY = 24 * 60 * 60 * 1000;
export const daysBetween = (from, to = new Date()) => (new Date(to) - new Date(from)) / DAY;

export function ago(value) {
  const days = daysBetween(value);
  if (days < 1 / 24) return 'just now';
  if (days < 1) { const h = Math.round(days * 24); return `${h} ${h === 1 ? 'hour' : 'hours'} ago`; }
  const whole = Math.round(days);
  return `${whole} ${whole === 1 ? 'day' : 'days'} ago`;
}

export function span(days) {
  if (days < 1 / 24) return 'under an hour';
  if (days < 1) { const h = Math.round(days * 24); return `${h} ${h === 1 ? 'hour' : 'hours'}`; }
  const whole = Math.round(days);
  return `${whole} ${whole === 1 ? 'day' : 'days'}`;
}

export const dateTime = (value) => new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** "Matched: flooding, children." without the prefix and full stop. */
export const reasonText = (reason) => (reason || '').replace(/^Matched: /, '').replace(/\.$/, '');

export const firstSentence = (text) => {
  const end = text.search(/[.!?](\s|$)/);
  return end > 0 ? text.slice(0, end) : text;
};

export const restOf = (text) => text.slice(firstSentence(text).length).replace(/^[.!?]\s*/, '');

/** Where each role lands after signing in. */
export const HOME = { citizen: '/citizen', officer: '/dept', admin: '/admin/dashboard' };
