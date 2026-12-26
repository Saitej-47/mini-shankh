export const SEVERITIES = ['P1', 'P2', 'P3', 'P4'];
export const STATUSES = ['triggered', 'acknowledged', 'investigating', 'mitigated', 'resolved'];
export const TRANSITIONS = {
  triggered: ['acknowledged'],
  acknowledged: ['investigating'],
  investigating: ['mitigated'],
  mitigated: ['resolved'],
  resolved: []
};