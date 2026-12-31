/**
 * Official Kerala Tuskers FC Master Plan v2 Constants & Coordinates.
 * Coordinate system: 1 unit = 1 meter, x: -320..+320 (640m), z: -290..+250 (540m).
 * North = -Z, South Main Gate = +Z. ZERO overlaps between any plot or road.
 */
export const KTFC_CONFIG = {
  STADIUM_TARGET_CAPACITY: 60000,
  EXPANDABLE_CAPACITY: 90000,
  DAY_DURATION_REAL_SECONDS: 720, // 1 full 24h day = 12 real minutes
  WEATHER_CHANGE_RANGE_SEC: [45, 180],
  ROOF_ANIM_SECONDS: 6,
  ROOF_REOPEN_DRY_SECONDS: 20,
  CAMPUS_MIN_X: -320,
  CAMPUS_MAX_X: 320,
  CAMPUS_MIN_Z: -290,
  CAMPUS_MAX_Z: 250,
  CAMPUS_WIDTH: 640,
  CAMPUS_DEPTH: 540,
  CAMPUS_CENTER_Z: -20,
  LAMP_ON_HOUR: 18.25, // 18:15
  LAMP_OFF_HOUR: 6.0,  // 06:00
  START_DAY: 1,
  START_HOUR: 8.5,     // 08:30 AM
};

export const PHASE_1_BUILT_IDS = ["P02", "P06", "P07", "P08", "P18", "P26"];

/**
 * All 26 Official Master Plan v2 Plots (exact centers & sizes, zero overlap).
 */
export const MASTER_PLAN_ZONES = [
  // CORE
  {
    id: "P01",
    label: "MAIN STADIUM ZONE",
    subtitle: "FUTURE 60K → 90K+  ·  RETRACTABLE ROOF",
    cx: 0, cz: -25, w: 180, d: 140,
    phase: "construction",
  },
  {
    id: "P02",
    label: "FAN PLAZA & OPEN LED STAGE",
    subtitle: "LIVE STAGE, STATS BOARD & PHOTO WALL",
    cx: 0, cz: 95, w: 120, d: 70,
    phase: "built",
  },
  {
    id: "P03",
    label: "FOOD COURT & NIGHT MARKET",
    subtitle: "RESERVED DINING & MARKET PLOT",
    cx: -105, cz: 95, w: 65, d: 55,
    phase: "reserved",
  },
  {
    id: "P04",
    label: "PUBLIC UTILITIES & PRAYER ROOM",
    subtitle: "RESERVED AMENITIES & SERVICES PLOT",
    cx: 95, cz: 95, w: 45, d: 55,
    phase: "reserved",
  },

  // SOUTH ENTRY
  {
    id: "P05",
    label: "KTFC MALL & PARKING COMPLEX",
    subtitle: "FUTURE COMMERCIAL & PARKING PHASE",
    cx: -245, cz: 190, w: 95, d: 65,
    phase: "reserved",
  },
  {
    id: "P06",
    label: "WALLED CAR PARKING LOT",
    subtitle: "16-BAY AUTOMATED ENTRY PARKING",
    cx: -122, cz: 190, w: 115, d: 65,
    phase: "built",
  },
  {
    id: "P07",
    label: "SECURITY OFFICE & COMPLAINTS HQ",
    subtitle: "24×7 KTFC SECURITY & HELP DESK",
    cx: -32, cz: 185, w: 38, d: 40,
    phase: "built",
  },
  {
    id: "P08",
    label: "FIRE & AMBULANCE EMERGENCY BAY",
    subtitle: "RAPID RESPONSE STATION",
    cx: 32, cz: 185, w: 38, d: 40,
    phase: "built",
  },
  {
    id: "P09",
    label: "BUS TERMINAL, TAXI & AUTO HUB",
    subtitle: "RESERVED TRANSIT INTERCHANGE PLOT",
    cx: 122, cz: 190, w: 110, d: 65,
    phase: "reserved",
  },
  {
    id: "P10",
    label: "TWO-WHEELER & EV CHARGING HUB",
    subtitle: "RESERVED MOBILITY & EV PLOT",
    cx: 242, cz: 190, w: 95, d: 65,
    phase: "reserved",
  },

  // WEST WING (TRAINING & ACADEMY)
  {
    id: "P11",
    label: "TRAINING GROUNDS",
    subtitle: "RESERVED 3 FULL PITCHES",
    cx: -210, cz: -25, w: 175, d: 110,
    phase: "reserved",
  },
  {
    id: "P12",
    label: "MULTI-SPORT COURTS",
    subtitle: "RESERVED OUTDOOR COURTS PLOT",
    cx: -178, cz: 95, w: 58, d: 55,
    phase: "reserved",
  },
  {
    id: "P13",
    label: "INDOOR TRAINING & FUTSAL ARENA",
    subtitle: "RESERVED INDOOR ARENA PLOT",
    cx: -258, cz: 95, w: 76, d: 55,
    phase: "reserved",
  },
  {
    id: "P14",
    label: "MINI STADIUM (YOUTH / WOMEN 4K)",
    subtitle: "RESERVED 4,000-SEAT ARENA PLOT",
    cx: -235, cz: -160, w: 125, d: 90,
    phase: "reserved",
  },
  {
    id: "P15",
    label: "ACADEMY SCHOOL & CLASSROOMS",
    subtitle: "RESERVED EDUCATION WING PLOT",
    cx: -125, cz: -165, w: 70, d: 65,
    phase: "reserved",
  },

  // EAST WING (HQ, MEDIA, HOTEL & RETAIL)
  {
    id: "P16",
    label: "CLUB HQ & ADMINISTRATION",
    subtitle: "RESERVED EXECUTIVE OFFICE PLOT",
    cx: 155, cz: -25, w: 75, d: 70,
    phase: "reserved",
  },
  {
    id: "P17",
    label: "TEAM HOTEL & VIP LODGE",
    subtitle: "RESERVED HOSPITALITY PLOT",
    cx: 255, cz: -25, w: 85, d: 75,
    phase: "reserved",
  },
  {
    id: "P18",
    label: "MEDIA PRESS ROOM & OB VAN YARD",
    subtitle: "PRESS ROOM & LIVE BROADCAST HUB",
    cx: 160, cz: 95, w: 65, d: 60,
    phase: "built",
  },
  {
    id: "P19",
    label: "ACADEMY HOSTEL & STAFF QUARTERS",
    subtitle: "RESERVED RESIDENTIAL PLOT",
    cx: 255, cz: 95, w: 85, d: 65,
    phase: "reserved",
  },
  {
    id: "P20",
    label: "RECOVERY & SPORTS SCIENCE CENTER",
    subtitle: "RESERVED MEDICAL & REHAB PLOT",
    cx: 155, cz: -160, w: 75, d: 65,
    phase: "reserved",
  },
  {
    id: "P21",
    label: "RETAIL, JERSEY STORE & MUSEUM",
    subtitle: "RESERVED MEGASTORE & TROPHY HALL",
    cx: 255, cz: -160, w: 85, d: 65,
    phase: "reserved",
  },

  // NORTH EDGE (UTILITIES, PARK & HELIPAD)
  {
    id: "P22",
    label: "POWER, SOLAR & STP UTILITY YARD",
    subtitle: "RESERVED CAMPUS INFRASTRUCTURE",
    cx: -40, cz: -165, w: 70, d: 65,
    phase: "reserved",
  },
  {
    id: "P23",
    label: "PITCH NURSERY & MAINTENANCE YARD",
    subtitle: "RESERVED TURF & OPERATIONS PLOT",
    cx: 45, cz: -165, w: 65, d: 65,
    phase: "reserved",
  },
  {
    id: "P24",
    label: "VIP & AIR-AMBULANCE HELIPAD",
    subtitle: "RESERVED AVIATION PAD PLOT",
    cx: -225, cz: -250, w: 50, d: 48,
    phase: "reserved",
  },
  {
    id: "P25",
    label: "PUBLIC PARK, JOGGING & KIDS ZONE",
    subtitle: "RESERVED GREEN RECREATION PLOT",
    cx: 0, cz: -250, w: 260, d: 48,
    phase: "reserved",
  },
  {
    id: "P26",
    label: "RAINWATER HARVESTING POND",
    subtitle: "MONSOON RETENTION & DRAINAGE BASIN",
    cx: 230, cz: -250, w: 110, d: 48,
    phase: "built",
  },
];

/**
 * Zero-overlap Asphalt Road Network connecting all 5 districts (14–16m wide avenues + clean connectors).
 * Every segment stays strictly outside all 26 plot footprints!
 */
export const CAMPUS_ROADS = [
  // East-West Avenues
  { id: "ew_main", label: "MAIN CONCOURSE AVENUE", cx: 0, cz: 140, w: 604, d: 16, dir: "ew" },
  { id: "ew_ring", label: "STADIUM RING ROAD", cx: 0, cz: 52.5, w: 604, d: 12, dir: "ew" },
  { id: "ew_midn", label: "NORTH BOULEVARD", cx: 0, cz: -106, w: 604, d: 14, dir: "ew" },
  { id: "ew_north", label: "NORTH PERIMETER AVENUE", cx: 0, cz: -216, w: 604, d: 14, dir: "ew" },

  // South Endless Avenue (runs south from Main Concourse z=140 out past Main Gate z=232 to z=250; extended to z=660 in campus.js)
  { id: "ns_south", label: "SOUTH MAIN AVENUE", cx: 0, cz: 195, w: 16, d: 110, dir: "ns" },

  // North-South Spines (positioned cleanly in plot gaps — zero overlap with P01..P26!)
  { id: "ns_west_core", label: "WEST SPINE ROAD", cx: -108, cz: -26.75, w: 16, d: 158.5, dir: "ns" },
  { id: "ns_east_core", label: "EAST SPINE ROAD", cx: 104, cz: -81.75, w: 12, d: 268.5, dir: "ns" },
  { id: "ns_plaza_w", label: "FAN PLAZA WEST ROAD", cx: -66, cz: 96.25, w: 10, d: 87.5, dir: "ns" },
  { id: "ns_plaza_e", label: "FAN PLAZA EAST ROAD", cx: 66, cz: 96.25, w: 10, d: 87.5, dir: "ns" },
  { id: "ns_nw", label: "ACADEMY SPINE ROAD", cx: -166, cz: -161, w: 10, d: 110, dir: "ns" },
  { id: "ns_east_outer", label: "EAST MEDIA & HOTEL ROAD", cx: 202.5, cz: -38, w: 12, d: 356, dir: "ns" },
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

export const PHASE_3_HOOKS = {
  seatInteraction: null,
  liveMatchSimulation: null,
  crowdSystem: null,
  matchdaySecurity: null,
};
