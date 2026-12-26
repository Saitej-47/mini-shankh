import { Incident, Service, User, TimelineEvent } from '../models/index.js';
import { TRANSITIONS } from '../constants/incidentStates.js';
import { HttpError, wrap } from '../middleware/error.js';

const populate = [
  { path: 'serviceId', select: 'name tier runbookUrl' },
  { path: 'ownerId', select: 'name' },
  { path: 'reportedBy', select: 'name' }
];
const find = async (id) => {
  const doc = await Incident.findById(id);
  if (!doc) throw new HttpError(404, 'Incident not found');
  return doc;
};
const log = (req, incidentId, type, message, meta) =>
  TimelineEvent.create({ incidentId, actorId: req.user._id, type, message, meta });

export const list = wrap(async (req, res) => {
  const { q, severity, status, serviceId, active } = req.query;
  const filter = {};
  if (q) filter.title = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (severity) filter.severity = String(severity);
  if (serviceId) filter.serviceId = String(serviceId);
  if (status) filter.status = String(status);
  if (active === 'true') filter.$and = [{ status: { $ne: 'resolved' } }];
  res.json(await Incident.find(filter).populate(populate).sort('-createdAt'));
});

export const getOne = wrap(async (req, res) => {
  const incident = await (await find(req.params.id)).populate(populate);
  const timeline = await TimelineEvent.find({ incidentId: incident._id }).populate('actorId', 'name').sort('createdAt');
  res.json({ incident, timeline, allowedNext: TRANSITIONS[incident.status] });
});

export const create = wrap(async (req, res) => {
  const { title, summary, serviceId, severity } = req.body ?? {};
  if (!serviceId) throw new HttpError(400, 'serviceId is required');
  const service = await Service.findById(serviceId);
  if (!service) throw new HttpError(404, 'Service not found');
  const incident = await Incident.create({ title, summary, serviceId, severity, ownerId: service.defaultOwner, reportedBy: req.user._id });
  await log(req, incident._id, 'created', `Incident created (${severity})`);
  res.status(201).json(incident);
});

export const changeStatus = wrap(async (req, res) => {
  const { status, rootCause } = req.body ?? {};
  const current = await find(req.params.id);
  if (!TRANSITIONS[current.status].includes(status)) throw new HttpError(400, `Cannot move from ${current.status} to ${status}`);
  const update = { status };
  const stamp = { acknowledged: 'acknowledgedAt', mitigated: 'mitigatedAt', resolved: 'resolvedAt' }[status];
  if (stamp) update[stamp] = new Date();
  if (status === 'resolved') {
    if (typeof rootCause !== 'string' || !rootCause.trim()) throw new HttpError(400, 'rootCause is required to resolve');
    update.rootCause = rootCause.trim();
  }
  // Matching the old status stops two people applying the same change
  const incident = await Incident.findOneAndUpdate({ _id: current._id, status: current.status }, update, { returnDocument: 'after' });
  if (!incident) throw new HttpError(400, 'Incident changed, please refresh');
  await log(req, incident._id, status === 'resolved' ? 'resolved' : 'status_change', `Status: ${current.status} → ${status}`, { from: current.status, to: status });
  res.json(incident);
});

export const reassign = wrap(async (req, res) => {
  const incident = await find(req.params.id);
  if (req.user.role !== 'admin' && !incident.ownerId.equals(req.user._id)) throw new HttpError(403, 'Only admin or owner can reassign');
  const { ownerId } = req.body ?? {};
  if (!ownerId) throw new HttpError(400, 'ownerId is required');
  const owner = await User.findById(ownerId);
  if (!owner) throw new HttpError(404, 'User not found');
  const from = incident.ownerId;
  incident.ownerId = owner._id;
  await incident.save();
  await log(req, incident._id, 'reassigned', `Reassigned to ${owner.name}`, { from, to: owner._id });
  res.json(incident);
});

export const addNote = wrap(async (req, res) => {
  const incident = await find(req.params.id);
  const { message } = req.body ?? {};
  if (typeof message !== 'string' || !message.trim()) throw new HttpError(400, 'message is required');
  res.status(201).json(await log(req, incident._id, 'note', message));
});

export const remove = wrap(async (req, res) => {
  const incident = await find(req.params.id);
  await TimelineEvent.deleteMany({ incidentId: incident._id });
  await incident.deleteOne();
  res.status(204).end();
});