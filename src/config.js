/**
 * Official Kerala Tuskers FC Campus Master-Plan & Simulation Constants.
 * Coordinate system: 1 unit = 1 meter, Campus Center = (0, 0), Total = 400m x 300m.
 */
export const KTFC_CONFIG = {
  STADIUM_TARGET_CAPACITY: 60000,
  EXPANDABLE_CAPACITY: 90000,
  DAY_DURATION_REAL_SECONDS: 720, // 1 full 24h day = 12 real minutes
  WEATHER_CHANGE_RANGE_SEC: [45, 180],
  ROOF_ANIM_SECONDS: 6,
  ROOF_REOPEN_DRY_SECONDS: 20,
  CAMPUS_WIDTH: 400,
  CAMPUS_DEPTH: 300,
  LAMP_ON_HOUR: 18.25, // 18:15
  LAMP_OFF_HOUR: 6.0,  // 06:00
  START_DAY: 1,
  START_HOUR: 8.5,     // 08:30 AM
};

/**
 * Non-overlapping Official Master-Plan Zones (derived cleanly around 10m roads).
 * Every plot has an explicit axis-aligned bounds rectangle so zero overlaps or stray trees occur.
 */
export const MASTER_PLAN_ZONES = [
  {
    id: "stadium",
    label: "FUTURE STADIUM ZONE",
    cx: 0,
    cz: -35,
    w: 172,
    d: 140,
  },
  {
    id: "retail",
    label: "RETAIL & MUSEUM",
    cx: -145,
    cz: -50,
    w: 78,
    d: 60,
  },
  {
    id: "club_hq",
    label: "CLUB HQ & MEDICAL",
    cx: 145,
    cz: -35,
    w: 78,
    d: 70,
  },
  {
    id: "training",
    label: "KTFC MALL & PARKING COMPLEX",
    cx: -130,
    cz: 95,
    w: 120,
    d: 80,
  },
  {
    id: "parking",
    label: "FAN PLAZA",
    cx: 0,
    cz: 98,
    w: 120,
    d: 72,
  },
  {
    id: "academy",
    label: "ACADEMY & HOSTEL",
    cx: 146,
    cz: 93,
    w: 80,
    d: 70,
  },
];

/**
 * Paved 10m Campus Roads.
 */
export const CAMPUS_ROADS = [
  // Main North-South Approach Road (Gate -> Fan Plaza -> Stadium South Gate)
  { cx: 0, cz: 91, w: 10, d: 118, dir: "ns" },
  // Main East-West Cross Boulevard (links all zones cleanly)
  { cx: 0, cz: 47, w: 376, d: 10, dir: "ew" },
  // West Connector (Retail & Museum <-> Cross Boulevard)
  { cx: -93, cz: -14, w: 10, d: 132, dir: "ns" },
  // East Connector (Club HQ & Medical <-> Cross Boulevard <-> Academy)
  { cx: 93, cz: -8, w: 10, d: 120, dir: "ns" },
];

export const WEATHER_STATES = [
  {
    id: "clear",
    name: "Clear Sunny",
    shortName: "Clear",
    weight: 30,
    isRain: false,
    cloudOpacity: 0.42,
    cloudDarkness: 1.0,
    fogMult: 1.0,
    windStrength: 0.75,
    rainIntensity: 0.0,
    wetness: 0.0,
    sunMult: 1.05,
    lightning: false,
  },
  {
    id: "partly_cloudy",
    name: "Partly Cloudy",
    shortName: "Cloudy",
    weight: 28,
    isRain: false,
    cloudOpacity: 0.72,
    cloudDarkness: 0.86,
    fogMult: 1.15,
    windStrength: 1.1,
    rainIntensity: 0.0,
    wetness: 0.0,
    sunMult: 0.84,
    lightning: false,
  },
  {
    id: "overcast",
    name: "Overcast & Windy",
    shortName: "Windy",
    weight: 18,
    isRain: false,
    cloudOpacity: 0.94,
    cloudDarkness: 0.54,
    fogMult: 1.48,
    windStrength: 2.25,
    rainIntensity: 0.0,
    wetness: 0.15,
    sunMult: 0.46,
    lightning: false,
  },
  {
    id: "drizzle",
    name: "Light Drizzle",
    shortName: "Drizzle",
    weight: 14,
    isRain: true,
    cloudOpacity: 0.95,
    cloudDarkness: 0.46,
    fogMult: 1.72,
    windStrength: 1.75,
    rainIntensity: 0.42,
    wetness: 0.65,
    sunMult: 0.36,
    lightning: false,
  },
  {
    id: "monsoon",
    name: "Heavy Monsoon Rain",
    shortName: "Monsoon",
    weight: 10,
    isRain: true,
    cloudOpacity: 0.98,
    cloudDarkness: 0.32,
    fogMult: 2.18,
    windStrength: 3.1,
    rainIntensity: 1.0,
    wetness: 1.0,
    sunMult: 0.24,
    lightning: true,
  },
];

/**
 * Clean Phase 3 expansion hooks (intentionally inactive for now).
 */
export const PHASE_3_HOOKS = {
  seatInteraction: null,
  liveMatchSimulation: null,
  crowdSystem: null,
  matchdaySecurity: null,
};
