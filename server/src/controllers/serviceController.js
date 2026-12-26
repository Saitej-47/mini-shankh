import { Service, Incident, User } from '../models/index.js';
import { HttpError, wrap } from '../middleware/error.js';

export const list = wrap(async (req, res) => {
  const [services, counts] = await Promise.all([
    Service.find().populate('defaultOwner', 'name').sort('name').lean(),
    Incident.aggregate([{ $match: { status: { $ne: 'resolved' } } }, { $group: { _id: '$serviceId', n: { $sum: 1 } } }])
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json(services.map((s) => ({ ...s, activeIncidents: map[String(s._id)] || 0 })));
});

export const create = wrap(async (req, res) => {
  const { name, tier, defaultOwner, runbookUrl } = req.body ?? {};
  if (defaultOwner && !(await User.exists({ _id: defaultOwner }))) throw new HttpError(404, 'Owner not found');
  res.status(201).json(await Service.create({ name, tier, defaultOwner, runbookUrl }));
});

export const remove = wrap(async (req, res) => {
  if (await Incident.exists({ serviceId: req.params.id })) throw new HttpError(400, 'Service has incidents; delete them first');
  if (!(await Service.findByIdAndDelete(req.params.id))) throw new HttpError(404, 'Service not found');
  res.status(204).end();
});