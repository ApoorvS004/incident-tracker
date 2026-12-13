import {
  addIncidentUpdate,
  createIncident,
  deleteIncident,
  getIncident,
  getIncidentStats,
  listIncidents,
  updateIncident,
} from '../services/incidents.js';
import {
  validateIncidentCreate,
  validateIncidentPatch,
  validateIncidentUpdate,
  validateListQuery,
} from '../validators/incidents.js';

export async function create(req, res) {
  validateIncidentCreate(req.body);
  res.status(201).json({ data: await createIncident(req.body) });
}

export async function list(req, res) {
  const options = validateListQuery(req.query);
  res.json(await listIncidents(options));
}

export async function get(req, res) {
  res.json({ data: await getIncident(req.params.id) });
}

export async function patch(req, res) {
  validateIncidentPatch(req.body);
  res.json({ data: await updateIncident(req.params.id, { ...req.body }) });
}

export async function remove(req, res) {
  await deleteIncident(req.params.id);
  res.status(204).end();
}

export async function stats(req, res) {
  res.json({ data: await getIncidentStats() });
}

export async function addUpdate(req, res) {
  validateIncidentUpdate(req.body);
  res.status(201).json({ data: await addIncidentUpdate(req.params.id, req.body) });
}
