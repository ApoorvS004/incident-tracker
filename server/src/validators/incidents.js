import { INCIDENT_STATUSES, SEVERITIES } from '../models/incident.js';

const stringLimits = {
  title: 200,
  description: 10000,
  service: 200,
  reporter: 200,
  message: 5000,
  author: 200,
};

function validateString(value, field, { required = false } = {}) {
  if (value === undefined && !required) return;
  if (typeof value !== 'string' || !value.trim()) {
    throw Object.assign(new Error(`${field} must be a non-empty string`), { status: 400 });
  }
  if (value.trim().length > stringLimits[field]) {
    throw Object.assign(new Error(`${field} must be at most ${stringLimits[field]} characters`), { status: 400 });
  }
}

export function validateIncidentCreate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw Object.assign(new Error('Request body must be an object'), { status: 400 });
  }
  for (const field of ['title', 'description', 'service', 'reporter']) {
    validateString(body[field], field, { required: true });
  }
  if (!SEVERITIES.includes(body.severity)) {
    throw Object.assign(new Error(`severity must be one of: ${SEVERITIES.join(', ')}`), { status: 400 });
  }
  const allowed = new Set(['title', 'description', 'severity', 'service', 'reporter']);
  rejectUnknownFields(body, allowed);
}

export function validateIncidentPatch(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw Object.assign(new Error('Request body must be an object'), { status: 400 });
  }
  const fields = ['title', 'description', 'severity', 'service', 'reporter'];
  const allowed = new Set([...fields, 'status']);
  rejectUnknownFields(body, allowed);
  if (!Object.keys(body).length) {
    throw Object.assign(new Error('At least one field is required'), { status: 400 });
  }
  for (const field of fields) if (field in body) validateString(body[field], field);
  if ('severity' in body && !SEVERITIES.includes(body.severity)) {
    throw Object.assign(new Error(`severity must be one of: ${SEVERITIES.join(', ')}`), { status: 400 });
  }
  if ('status' in body && !INCIDENT_STATUSES.includes(body.status)) {
    throw Object.assign(new Error(`status must be one of: ${INCIDENT_STATUSES.join(', ')}`), { status: 400 });
  }
}

export function validateIncidentUpdate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw Object.assign(new Error('Request body must be an object'), { status: 400 });
  }
  rejectUnknownFields(body, new Set(['message', 'author', 'status']));
  validateString(body.message, 'message', { required: true });
  validateString(body.author, 'author', { required: true });
  if ('status' in body && !INCIDENT_STATUSES.includes(body.status)) {
    throw Object.assign(new Error(`status must be one of: ${INCIDENT_STATUSES.join(', ')}`), { status: 400 });
  }
}

export function validateListQuery(query) {
  const { page = '1', limit = '20', severity, status, service, search, sort = 'createdAt', order = 'desc' } = query;
  const parsedPage = Number(page);
  const parsedLimit = Number(limit);
  if (!Number.isInteger(parsedPage) || parsedPage < 1) throw Object.assign(new Error('page must be a positive integer'), { status: 400 });
  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) throw Object.assign(new Error('limit must be an integer from 1 to 100'), { status: 400 });
  if (severity && !SEVERITIES.includes(severity)) throw Object.assign(new Error(`severity must be one of: ${SEVERITIES.join(', ')}`), { status: 400 });
  if (status && !INCIDENT_STATUSES.includes(status)) throw Object.assign(new Error(`status must be one of: ${INCIDENT_STATUSES.join(', ')}`), { status: 400 });
  if (!['createdAt', 'updatedAt', 'severity', 'status', 'title'].includes(sort)) throw Object.assign(new Error('sort is not supported'), { status: 400 });
  if (!['asc', 'desc'].includes(order)) throw Object.assign(new Error('order must be asc or desc'), { status: 400 });
  for (const [key, value] of Object.entries({ service, search })) if (value !== undefined) validateString(value, key === 'search' ? 'description' : 'service');
  return { page: parsedPage, limit: parsedLimit, severity, status, service, search, sort, order };
}

function rejectUnknownFields(body, allowed) {
  const unknown = Object.keys(body).filter((key) => !allowed.has(key));
  if (unknown.length) throw Object.assign(new Error(`Unknown field(s): ${unknown.join(', ')}`), { status: 400 });
}
