import { Incident } from '../models/index.js';
import { wrap } from '../middleware/error.js';

const active = { $match: { status: { $ne: 'resolved' } } };
const meanMinutes = (field) => [
  { $match: { [field]: { $ne: null } } },
  { $group: { _id: null, v: { $avg: { $divide: [{ $subtract: [`$${field}`, '$createdAt'] }, 60000] } } } }
];

export const summary = wrap(async (req, res) => {
  const [r] = await Incident.aggregate([{ $facet: {
    activeBySeverity: [active, { $group: { _id: '$severity', count: { $sum: 1 } } }],
    openResolved: [{ $group: { _id: { $cond: [{ $eq: ['$status', 'resolved'] }, 'resolved', 'open'] }, count: { $sum: 1 } } }],
    mtta: meanMinutes('acknowledgedAt'),
    mttr: meanMinutes('resolvedAt'),
    topServices: [
      { $group: { _id: '$serviceId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 's' } },
      { $project: { _id: 0, name: { $first: '$s.name' }, count: 1 } }
    ]
  } }]);
  const toObj = (rows) => Object.fromEntries(rows.map((x) => [x._id, x.count]));
  res.json({
    activeBySeverity: { P1: 0, P2: 0, P3: 0, P4: 0, ...toObj(r.activeBySeverity) },
    totals: { open: 0, resolved: 0, ...toObj(r.openResolved) },
    avgMttaMinutes: Math.round(r.mtta[0]?.v || 0),
    avgMttrMinutes: Math.round(r.mttr[0]?.v || 0),
    topServices: r.topServices
  });
});