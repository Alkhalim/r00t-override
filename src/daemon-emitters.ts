// Pixel anchors in the generated sprite viewport, measured from the emissive components.
export const EMITTERS: Record<
  string,
  Record<string, readonly [number, number]>
> = {
  sentry: {
    trace: [30.3, 44],
    damage: [62.7, 57.7],
  },
  beacon: {
    trace: [48.3, 24],
  },
  surveyor: {
    trace: [50.5, 49.3],
  },
  spotter: {
    trace: [31.3, 49.8],
  },
  uplink: {
    trace: [60.6, 33.9],
  },
  spooler: {
    recovery: [27.6, 32.9],
    buffer: [82.2, 49.8],
    damage: [27.2, 66.6],
  },
  medusa: {
    trace: [49.8, 26.7],
    mask: [23.8, 83.2],
    damage: [78.4, 76.4],
  },
  bulwark: {
    buffer: [32.5, 26.9],
    damage: [70, 74],
  },
  coil: {
    amp: [20.9, 50.2],
    damage: [84.1, 53.6],
  },
  reaper: {
    runtime: [25.2, 33.7],
    damage: [67.5, 76.9],
  },
  fork: {
    replay: [80, 23.1],
    trace: [46.4, 71.9],
  },
  ledger: {
    trace: [21.6, 31.5],
    locks: [82.5, 69.5],
  },
  leech: {
    damage: [25.5, 31.5],
    recovery: [69.2, 76.2],
  },
  warden: {
    trace: [50, 31.7],
    damage: [70.7, 67.5],
  },
  mirror: {
    buffer: [31.7, 32.9],
    damage: [67.8, 68],
  },
  pylon: {
    trace: [50, 17.3],
    damage: [36.1, 45.7],
    locks: [49, 78.6],
  },
};
