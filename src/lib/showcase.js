import items from '../data/showcase.json';
import { DEPARTMENTS } from './format';

const NOW = Date.now();
const at = (days) => new Date(NOW - days * 24 * 60 * 60 * 1000).toISOString();

/** Sample complaints for the public page, in the same shape the API returns. */
export const SHOWCASE = items.map((item, index) => ({
  ComplaintID: index + 1,
  DepartmentID: DEPARTMENTS.find(({ name }) => name === item.department).id,
  Departments: { DepartmentName: item.department },
  IncidentLocation: item.location,
  Description: item.description,
  UrgencyLevel: item.priority,
  PriorityReason: item.reason,
  Status: item.status,
  SubmissionDate: at(item.filedDaysAgo),
  UpdatedAt: at(item.updatedDaysAgo),
  HasPhoto: true,
  PhotoUrl: `/images/civic/${item.photo}.jpg`,
}));
