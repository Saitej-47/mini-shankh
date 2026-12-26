import mongoose from 'mongoose';
import { SEVERITIES, STATUSES } from '../constants/incidentStates.js';

const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const text = { type: String, required: true, trim: true };

export const User = model('User', new Schema({
  name: text,
  email: { ...text, unique: true, lowercase: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'responder'], default: 'responder' },
  onCall: { type: Boolean, default: false }
}));

export const Service = model('Service', new Schema({
  name: { ...text, unique: true },
  tier: { type: String, enum: ['tier-1', 'tier-2', 'tier-3'], required: true },
  defaultOwner: ref('User'),
  runbookUrl: { type: String, trim: true, match: [/^https?:\/\//, 'runbookUrl must start with http(s)://'] }
}));

export const Incident = model('Incident', new Schema({
  title: text,
  summary: text,
  serviceId: ref('Service'),
  severity: { type: String, enum: SEVERITIES, required: true },
  status: { type: String, enum: STATUSES, default: 'triggered' },
  ownerId: ref('User'),
  reportedBy: ref('User'),
  acknowledgedAt: Date,
  mitigatedAt: Date,
  resolvedAt: Date,
  rootCause: { type: String, trim: true }
}, { timestamps: true }));

export const TimelineEvent = model('TimelineEvent', new Schema({
  incidentId: ref('Incident'),
  actorId: ref('User'),
  type: { type: String, enum: ['created', 'status_change', 'reassigned', 'note', 'resolved'], required: true },
  message: text,
  meta: { type: Object, default: {} }
}, { timestamps: true }));