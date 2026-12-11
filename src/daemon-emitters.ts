// All signal origins use the same 100 × 100 viewport as the visible illustration.
export const DAEMON_ART = "daemons/mesh";
export const EMITTERS: Record<
  string,
  Record<string, readonly [number, number]>
> = {
  sentry: { trace: [38.3, 43.6], damage: [24.6, 68.4] },
  uplink: { trace: [50.6, 45.1] },
  bulwark: { buffer: [51.6, 34], damage: [42.4, 65.3] },
  spotter: { trace: [41.2, 35.9] },
  leech: { damage: [15, 63.6], recovery: [82.6, 30.4] },
  coil: { amp: [40.7, 87.9], damage: [20.3, 16.9] },
  medusa: { trace: [52.8, 35.5], mask: [16.9, 86.7], damage: [86.7, 84.5] },
  fork: { replay: [70.6, 31.6], trace: [48.4, 42.2] },
  surveyor: { trace: [27.5, 33.5] },
  beacon: { trace: [46.5, 44.4] },
  spooler: {
    recovery: [45.1, 22.2],
    buffer: [74.6, 27.3],
    damage: [29.4, 57.8],
  },
  ledger: { trace: [49.9, 13.6], locks: [41.2, 45.8] },
  warden: { trace: [52, 27], damage: [52.8, 56.9] },
  mirror: { buffer: [42.7, 53.7], damage: [66.5, 47] },
  reaper: { runtime: [31.1, 33.8], damage: [80.9, 43.1] },
  pylon: { trace: [47.2, 33.5], damage: [37.1, 53], locks: [50.4, 74.6] },
};
