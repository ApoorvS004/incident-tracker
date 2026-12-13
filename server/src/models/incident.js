import mongoose from 'mongoose';

export const SEVERITIES = ['SEV1', 'SEV2', 'SEV3'];
export const INCIDENT_STATUSES = ['open', 'investigating', 'resolved', 'closed'];

const timelineEntrySchema = new mongoose.Schema(
  {
    message: { type: String, required: true, trim: true },
    author: { type: String, required: true, trim: true },
    statusChange: { type: String, enum: INCIDENT_STATUSES },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    severity: { type: String, enum: SEVERITIES, required: true },
    status: { type: String, enum: INCIDENT_STATUSES, required: true, default: 'open' },
    service: { type: String, required: true, trim: true, minlength: 1, maxlength: 200 },
    reporter: { type: String, required: true, trim: true, minlength: 1, maxlength: 200 },
    resolvedAt: { type: Date, default: null },
    timeline: { type: [timelineEntrySchema], default: [] },
  },
  { timestamps: true },
);

export const Incident = mongoose.model('Incident', incidentSchema);
