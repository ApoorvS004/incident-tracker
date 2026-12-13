import mongoose from 'mongoose';
import { Incident, INCIDENT_STATUSES } from '../models/incident.js';

const TRANSITIONS = {
  open: ['investigating'],
  investigating: ['resolved'],
  resolved: ['closed', 'investigating'],
  closed: [],
};

function httpError(status, message) {
  return Object.assign(new Error(message), { status });
}

function assertId(id) {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid incident id');
}

async function findIncident(id) {
  assertId(id);
  const incident = await Incident.findById(id);
  if (!incident) throw httpError(404, 'Incident not found');
  return incident;
}

function assertNotClosed(incident) {
  if (incident.status === 'closed') throw httpError(409, 'Closed incidents cannot be changed');
}

export function validateTransition(currentStatus, nextStatus, note) {
  if (nextStatus === undefined) return;
  if (!TRANSITIONS[currentStatus]?.includes(nextStatus)) {
    throw httpError(409, `Cannot transition incident from ${currentStatus} to ${nextStatus}`);
  }
  if (currentStatus === 'resolved' && nextStatus === 'investigating' && !note?.trim()) {
    throw httpError(400, 'A note is required to reopen a resolved incident');
  }
}

function applyTransition(incident, nextStatus, note) {
  if (nextStatus === undefined) return;
  validateTransition(incident.status, nextStatus, note);
  incident.status = nextStatus;
  if (nextStatus === 'resolved') incident.resolvedAt = new Date();
  if (nextStatus === 'investigating') incident.resolvedAt = null;
}

export async function createIncident(input) {
  return Incident.create({ ...input, status: 'open' });
}

export async function listIncidents(options) {
  const { page, limit, severity, status, service, search, sort, order } = options;
  const filter = {};
  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (service) filter.service = new RegExp(`^${escapeRegex(service)}$`, 'i');
  if (search) {
    const expression = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: expression }, { description: expression }, { service: expression }, { reporter: expression }];
  }
  const [items, total] = await Promise.all([
    Incident.find(filter).sort({ [sort]: order === 'asc' ? 1 : -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
    Incident.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function getIncident(id) {
  return findIncident(id);
}

export async function updateIncident(id, input) {
  const incident = await findIncident(id);
  assertNotClosed(incident);
  if (input.status !== undefined) {
    applyTransition(incident, input.status);
    delete input.status;
  }
  incident.set(input);
  await incident.save();
  return incident;
}

export async function deleteIncident(id) {
  const incident = await findIncident(id);
  assertNotClosed(incident);
  await incident.deleteOne();
}

export async function addIncidentUpdate(id, input) {
  const incident = await findIncident(id);
  assertNotClosed(incident);
  const previousStatus = incident.status;
  applyTransition(incident, input.status, input.message);
  incident.timeline.push({
    message: input.message,
    author: input.author,
    ...(input.status && previousStatus !== input.status ? { statusChange: input.status } : {}),
  });
  await incident.save();
  return incident;
}

export async function getIncidentStats() {
  const [total, byStatus, bySeverity] = await Promise.all([
    Incident.countDocuments(),
    Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Incident.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
  ]);
  const counts = (entries, values) => Object.fromEntries(values.map((value) => [value, entries.find((entry) => entry._id === value)?.count || 0]));
  return { total, byStatus: counts(byStatus, INCIDENT_STATUSES), bySeverity: counts(bySeverity, ['SEV1', 'SEV2', 'SEV3']) };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
