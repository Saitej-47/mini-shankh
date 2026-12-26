import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User, Service, Incident, TimelineEvent } from '../models/index.js';
import { STATUSES } from '../constants/incidentStates.js';

await connectDB();
// Clears old demo data first
await Promise.all([User, Service, Incident, TimelineEvent].map((m) => m.deleteMany()));

const passwordHash = await bcrypt.hash('Password123!', 10);
const users = await User.create([
  { name: 'Asha Admin', email: 'admin@shankh.dev', role: 'admin', passwordHash },
  { name: 'Ravi Responder', email: 'ravi@shankh.dev', onCall: true, passwordHash },
  { name: 'Meera Responder', email: 'meera@shankh.dev', passwordHash }
]);

const serviceList = [['Auth Service', 'tier-1'], ['Payment API', 'tier-1'], ['Search Index', 'tier-2'], ['Notification Worker', 'tier-3']];
const services = await Service.create(serviceList.map(([name, tier], n) => ({
  name, tier,
  defaultOwner: users[(n % 2) + 1]._id,
  runbookUrl: `https://example.com/runbooks/${n + 1}`
})));

// title, service, severity, status step, hours ago
const rows = [
  ['Login failures spiking', 0, 'P1', 0, 1], ['Payment timeouts', 1, 'P1', 1, 2],
  ['Stale search results', 2, 'P3', 2, 5], ['Email delivery delayed', 3, 'P4', 3, 8],
  ['Token refresh errors', 0, 'P2', 4, 30], ['Duplicate charges reported', 1, 'P2', 4, 50],
  ['Indexer memory leak', 2, 'P2', 2, 12], ['Push notification backlog', 3, 'P3', 0, 3]
];

for (const [title, sv, severity, step, hours] of rows) {
  const start = Date.now() - hours * 3600000;
  const at = (min) => new Date(start + min * 60000);
  const owner = services[sv].defaultOwner;

  const [incident] = await Incident.insertMany([{
    title, severity,
    summary: `${title}. Seeded sample incident.`,
    serviceId: services[sv]._id,
    ownerId: owner,
    reportedBy: users[0]._id,
    status: STATUSES[step],
    ...(step >= 1 && { acknowledgedAt: at(6) }),
    ...(step >= 3 && { mitigatedAt: at(35) }),
    ...(step === 4 && { resolvedAt: at(55), rootCause: 'Bad configuration rollout' }),
    createdAt: at(0), updatedAt: at(0)
  }], { timestamps: false });

  const times = [0, 6, 15, 35, 55];
  await TimelineEvent.insertMany(STATUSES.slice(0, step + 1).map((status, n) => ({
    incidentId: incident._id,
    actorId: owner,
    type: n === 0 ? 'created' : status === 'resolved' ? 'resolved' : 'status_change',
    message: n === 0 ? 'Incident created' : `Status changed to ${status}`,
    createdAt: at(times[n]), updatedAt: at(times[n])
  })), { timestamps: false });
}

console.log('Seeded. Password for all: Password123!');
users.forEach((u) => console.log(`${u.role}: ${u.email}`));
await mongoose.disconnect();