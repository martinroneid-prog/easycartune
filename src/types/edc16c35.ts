// EDC16C35 Types and Definitions for BMW M47 Diesel Engine

export interface EDC16PatchDefinition {
  id: string;
  name: string;
  category: string;
  description: string;
  risk: 'Low' | 'Medium' | 'High';
  type: 'checkbox' | 'dropdown';
  pattern?: number[];
  patternOffset?: number;
  originalValue?: number;
  patchedValue?: number;
  options?: string[];
  values?: Record<string, number[]>;
  knownAddresses?: Record<string, number>;
  benefits?: string[];
  warnings?: string[];
}

export interface EDC16Patch extends EDC16PatchDefinition {
  isPatched: boolean;
  currentValue: number | string | null;
  address: number | null;
}

export interface EDC16ECUInfo {
  type: string;
  software: string;
  hardware: string;
  fileSize: number;
  processor: string;
  readType: string;
}

export interface EDC16ChangeLogEntry {
  patch: string;
  address: number | string;
  oldValue: number | string;
  newValue: number | string;
}

// ECU Database
export const ECU_DATABASE: Record<string, {
  type: string;
  hwNumber: string;
  engine: string;
  vehicles: string;
  processor: string;
}> = {
  '1037381342': {
    type: 'EDC16C35',
    hwNumber: '0281013252',
    engine: 'M47TU2',
    vehicles: 'E90 318d/320d, E91, E87 118d/120d',
    processor: 'MPC562'
  },
  '1037381204': {
    type: 'EDC16C35',
    hwNumber: '0281011863',
    engine: 'M47TU',
    vehicles: 'E46 320d, E83 X3 2.0d',
    processor: 'MPC562'
  }
};

// Patch Definitions
export const EDC16_PATCHES: Record<string, EDC16PatchDefinition> = {
  dpf_switch: {
    id: 'dpf_switch',
    name: 'DPF Switch (Regeneration Enable)',
    category: 'DPF',
    description: 'Controls DPF regeneration. OFF = DPF regeneration disabled, ON = normal DPF operation.',
    risk: 'High',
    type: 'checkbox',
    pattern: [0x01, 0xAD, 0x7F, 0xFF, 0x80, 0x00],
    patternOffset: 6,
    originalValue: 0x01,
    patchedValue: 0x00,
    knownAddresses: {
      '1037381342': 0x0D0FD0
    },
    benefits: ['Removes DPF regeneration cycles', 'No more limp mode from clogged DPF'],
    warnings: ['Requires physical DPF removal', 'Not road legal', 'Check local laws']
  },

  egr_switch: {
    id: 'egr_switch',
    name: 'EGR Valve Disable',
    category: 'EGR',
    description: 'Disables EGR valve operation. Reduces carbon buildup in intake.',
    risk: 'Medium',
    type: 'checkbox',
    knownAddresses: {
      '1037381342': 0x0F330A
    },
    originalValue: 0x01,
    patchedValue: 0x00,
    benefits: ['Reduced intake carbon buildup', 'Better throttle response'],
    warnings: ['May increase NOx emissions', 'Check local laws']
  },

  speed_limiter: {
    id: 'speed_limiter',
    name: 'Speed Limiter Remove',
    category: 'Limiters',
    description: 'Removes the factory speed limiter (typically 250 km/h).',
    risk: 'Medium',
    type: 'dropdown',
    options: ['Stock (250 km/h)', '280 km/h', '300 km/h', 'Unlimited'],
    knownAddresses: {
      '1037381342': 0x0D17EC
    },
    values: {
      'Stock (250 km/h)': [0x00, 0xFA],
      '280 km/h': [0x01, 0x18],
      '300 km/h': [0x01, 0x2C],
      'Unlimited': [0xFF, 0xFF]
    },
    benefits: ['Higher top speed potential'],
    warnings: ['Only for track use', 'Ensure tires rated for speed']
  },

  torque_limiter: {
    id: 'torque_limiter',
    name: 'Torque Limiter Adjustment',
    category: 'Power',
    description: 'Adjusts the maximum torque limit. Increase for more power with remaps.',
    risk: 'Medium',
    type: 'dropdown',
    options: ['Stock', '+10%', '+20%', '+30%'],
    knownAddresses: {
      '1037381342': 0x0F8000
    },
    benefits: ['More power from tuning'],
    warnings: ['May stress drivetrain components']
  },

  smoke_limiter: {
    id: 'smoke_limiter',
    name: 'Smoke Limiter Adjustment',
    category: 'Power',
    description: 'Adjusts smoke limiter to allow more fuel. Required for power mods.',
    risk: 'Medium',
    type: 'dropdown',
    options: ['Stock', '+15%', '+30%', '+50%'],
    knownAddresses: {
      '1037381342': 0x0F9000
    },
    benefits: ['More fueling for power'],
    warnings: ['Excessive smoke if set too high']
  },

  hot_start_fix: {
    id: 'hot_start_fix',
    name: 'Hot Start Improvement',
    category: 'Driveability',
    description: 'Improves hot start behavior on high mileage engines.',
    risk: 'Low',
    type: 'checkbox',
    knownAddresses: {
      '1037381342': 0x0D0A00
    },
    originalValue: 0x00,
    patchedValue: 0x01,
    benefits: ['Better hot restart'],
    warnings: ['May slightly increase fuel consumption on cold start']
  },

  maf_delete: {
    id: 'maf_delete',
    name: 'MAF Sensor Delete',
    category: 'Sensors',
    description: 'Disables MAF sensor and uses calculated values. For MAF delete kits.',
    risk: 'High',
    type: 'checkbox',
    knownAddresses: {
      '1037381342': 0x0D1200
    },
    originalValue: 0x00,
    patchedValue: 0x01,
    benefits: ['Can run without MAF sensor'],
    warnings: ['Less accurate fueling', 'For modified intakes only']
  },

  lambda_disable: {
    id: 'lambda_disable',
    name: 'Post-Cat Lambda Disable',
    category: 'Sensors',
    description: 'Disables post-cat lambda sensor error codes.',
    risk: 'Medium',
    type: 'checkbox',
    knownAddresses: {
      '1037381342': 0x0D1300
    },
    originalValue: 0x00,
    patchedValue: 0x01,
    benefits: ['No errors after cat delete'],
    warnings: ['For cat-deleted vehicles only']
  },

  start_stop_disable: {
    id: 'start_stop_disable',
    name: 'Start/Stop Disable',
    category: 'Features',
    description: 'Permanently disables automatic engine start/stop feature.',
    risk: 'Low',
    type: 'checkbox',
    knownAddresses: {
      '1037381342': 0x0D0800
    },
    originalValue: 0x01,
    patchedValue: 0x00,
    benefits: ['No annoying start/stop'],
    warnings: ['Slightly higher fuel consumption in traffic']
  },

  rpm_limiter: {
    id: 'rpm_limiter',
    name: 'RPM Limiter',
    category: 'Limiters',
    description: 'Adjusts the maximum engine RPM limit.',
    risk: 'High',
    type: 'dropdown',
    options: ['Stock (4800 RPM)', '5000 RPM', '5200 RPM', '5500 RPM'],
    knownAddresses: {
      '1037381342': 0x0D1800
    },
    values: {
      'Stock (4800 RPM)': [0x12, 0xC0],
      '5000 RPM': [0x13, 0x88],
      '5200 RPM': [0x14, 0x50],
      '5500 RPM': [0x15, 0x7C]
    },
    benefits: ['Higher rev limit'],
    warnings: ['Ensure internals can handle higher RPM']
  },

  swirl_flap_delete: {
    id: 'swirl_flap_delete',
    name: 'Swirl Flap Delete',
    category: 'Intake',
    description: 'Disables swirl flap control for swirl flap delete kits.',
    risk: 'Low',
    type: 'checkbox',
    knownAddresses: {
      '1037381342': 0x0D0900
    },
    originalValue: 0x01,
    patchedValue: 0x00,
    benefits: ['Safe swirl flap removal', 'No error codes'],
    warnings: ['For physical delete only']
  },

  // DTC Removal Patches
  dtc_p2002: {
    id: 'dtc_p2002',
    name: 'DTC P2002 - DPF Efficiency',
    category: 'DTC',
    description: 'Removes P2002 DPF efficiency below threshold error code.',
    risk: 'Medium',
    type: 'checkbox',
    knownAddresses: {
      '1037381342': 0x0D1400
    },
    originalValue: 0x01,
    patchedValue: 0x00,
    benefits: ['No DPF efficiency errors'],
    warnings: ['For DPF delete only']
  },

  dtc_p0401: {
    id: 'dtc_p0401',
    name: 'DTC P0401 - EGR Flow Insufficient',
    category: 'DTC',
    description: 'Removes P0401 EGR insufficient flow error code.',
    risk: 'Medium',
    type: 'checkbox',
    knownAddresses: {
      '1037381342': 0x0D1410
    },
    originalValue: 0x01,
    patchedValue: 0x00,
    benefits: ['No EGR flow errors'],
    warnings: ['For EGR delete only']
  },

  dtc_p0402: {
    id: 'dtc_p0402',
    name: 'DTC P0402 - EGR Flow Excessive',
    category: 'DTC',
    description: 'Removes P0402 EGR excessive flow error code.',
    risk: 'Medium',
    type: 'checkbox',
    knownAddresses: {
      '1037381342': 0x0D1420
    },
    originalValue: 0x01,
    patchedValue: 0x00,
    benefits: ['No EGR flow errors'],
    warnings: ['For EGR delete only']
  },

  dtc_p244a: {
    id: 'dtc_p244a',
    name: 'DTC P244A - DPF Diff Pressure Low',
    category: 'DTC',
    description: 'Removes P244A differential pressure sensor too low error.',
    risk: 'Medium',
    type: 'checkbox',
    knownAddresses: {
      '1037381342': 0x0D1430
    },
    originalValue: 0x01,
    patchedValue: 0x00,
    benefits: ['No DPF pressure errors'],
    warnings: ['For DPF delete only']
  },

  // Boost Control
  boost_pressure: {
    id: 'boost_pressure',
    name: 'Boost Pressure Limit',
    category: 'Turbo',
    description: 'Adjusts maximum turbo boost pressure limit.',
    risk: 'High',
    type: 'dropdown',
    options: ['Stock', '+0.1 bar', '+0.2 bar', '+0.3 bar', '+0.4 bar'],
    knownAddresses: {
      '1037381342': 0x0F5000
    },
    values: {
      'Stock': [0x07, 0xD0],        // ~2000 mbar
      '+0.1 bar': [0x08, 0x34],     // ~2100 mbar
      '+0.2 bar': [0x08, 0x98],     // ~2200 mbar
      '+0.3 bar': [0x08, 0xFC],     // ~2300 mbar
      '+0.4 bar': [0x09, 0x60]      // ~2400 mbar
    },
    benefits: ['More power from turbo'],
    warnings: ['Monitor EGT temps', 'Check turbo limits']
  },

  // Injection Timing
  injection_timing: {
    id: 'injection_timing',
    name: 'Injection Timing Advance',
    category: 'Injection',
    description: 'Advances injection timing for more power.',
    risk: 'Medium',
    type: 'dropdown',
    options: ['Stock', '+2 deg', '+4 deg', '+6 deg'],
    knownAddresses: {
      '1037381342': 0x0F6000
    },
    values: {
      'Stock': [0x00, 0x00],
      '+2 deg': [0x00, 0x14],     // +2 degrees
      '+4 deg': [0x00, 0x28],     // +4 degrees
      '+6 deg': [0x00, 0x3C]      // +6 degrees
    },
    benefits: ['Better throttle response', 'More power'],
    warnings: ['May increase combustion noise', 'Monitor knock']
  },

  // Rail Pressure
  rail_pressure: {
    id: 'rail_pressure',
    name: 'Rail Pressure Limit',
    category: 'Injection',
    description: 'Increases common rail pressure limit for more fuel delivery.',
    risk: 'High',
    type: 'dropdown',
    options: ['Stock (1600 bar)', '1700 bar', '1800 bar', '1900 bar'],
    knownAddresses: {
      '1037381342': 0x0F7000
    },
    values: {
      'Stock (1600 bar)': [0x06, 0x40],    // 1600 bar
      '1700 bar': [0x06, 0xA4],             // 1700 bar
      '1800 bar': [0x07, 0x08],             // 1800 bar
      '1900 bar': [0x07, 0x6C]              // 1900 bar
    },
    benefits: ['Better atomization', 'More power potential'],
    warnings: ['Increased injector wear', 'High risk modification']
  },

  // Glow Plug Control
  glow_plug_time: {
    id: 'glow_plug_time',
    name: 'Glow Plug Extended Time',
    category: 'Cold Start',
    description: 'Extends glow plug pre-heat time for better cold starts.',
    risk: 'Low',
    type: 'dropdown',
    options: ['Stock', '+2 seconds', '+5 seconds', '+10 seconds'],
    knownAddresses: {
      '1037381342': 0x0D0B00
    },
    values: {
      'Stock': [0x00, 0x0A],           // ~1 second
      '+2 seconds': [0x00, 0x1E],      // ~3 seconds
      '+5 seconds': [0x00, 0x3C],      // ~6 seconds
      '+10 seconds': [0x00, 0x6E]      // ~11 seconds
    },
    benefits: ['Better cold weather starting'],
    warnings: ['Slightly longer wait before start']
  },

  // Thermostat Control
  thermostat_temp: {
    id: 'thermostat_temp',
    name: 'Thermostat Opening Temp',
    category: 'Cooling',
    description: 'Adjusts electronic thermostat opening temperature.',
    risk: 'Low',
    type: 'dropdown',
    options: ['Stock (90C)', '85C', '80C', '75C'],
    knownAddresses: {
      '1037381342': 0x0D0C00
    },
    values: {
      'Stock (90C)': [0x00, 0x5A],    // 90C
      '85C': [0x00, 0x55],             // 85C
      '80C': [0x00, 0x50],             // 80C
      '75C': [0x00, 0x4B]              // 75C
    },
    benefits: ['Cooler engine temps', 'Better for hot climates'],
    warnings: ['May affect fuel economy']
  },

  // Idle Speed
  idle_speed: {
    id: 'idle_speed',
    name: 'Idle Speed Adjustment',
    category: 'Driveability',
    description: 'Adjusts engine idle RPM.',
    risk: 'Low',
    type: 'dropdown',
    options: ['Stock (800 RPM)', '850 RPM', '900 RPM', '750 RPM'],
    knownAddresses: {
      '1037381342': 0x0D0D00
    },
    values: {
      'Stock (800 RPM)': [0x03, 0x20],    // 800 RPM
      '850 RPM': [0x03, 0x52],             // 850 RPM
      '900 RPM': [0x03, 0x84],             // 900 RPM
      '750 RPM': [0x02, 0xEE]              // 750 RPM
    },
    benefits: ['Smoother idle', 'Better AC performance at higher idle'],
    warnings: ['Higher idle = more fuel consumption']
  },

  // Turbo Anti-Lag (Pop & Bang)
  pop_bang: {
    id: 'pop_bang',
    name: 'Pop & Bang / Crackle Map',
    category: 'Sound',
    description: 'Enables exhaust pops and crackles on deceleration.',
    risk: 'High',
    type: 'dropdown',
    options: ['Disabled', 'Mild', 'Aggressive'],
    knownAddresses: {
      '1037381342': 0x0D0E00
    },
    values: {
      'Disabled': [0x00, 0x00],
      'Mild': [0x01, 0x00],
      'Aggressive': [0x02, 0x00]
    },
    benefits: ['Sporty exhaust sound'],
    warnings: ['Increased EGT', 'May damage turbo/exhaust', 'For show only']
  },

  // Launch Control
  launch_control: {
    id: 'launch_control',
    name: 'Launch Control RPM',
    category: 'Performance',
    description: 'Sets launch control RPM limiter for drag starts.',
    risk: 'High',
    type: 'dropdown',
    options: ['Disabled', '2500 RPM', '3000 RPM', '3500 RPM'],
    knownAddresses: {
      '1037381342': 0x0D0F00
    },
    values: {
      'Disabled': [0x00, 0x00],
      '2500 RPM': [0x09, 0xC4],      // 2500
      '3000 RPM': [0x0B, 0xB8],      // 3000
      '3500 RPM': [0x0D, 0xAC]       // 3500
    },
    benefits: ['Faster launches', 'Build boost before start'],
    warnings: ['Clutch wear', 'Drivetrain stress']
  },

  // DPF Regeneration Temperature
  dpf_regen_temp: {
    id: 'dpf_regen_temp',
    name: 'DPF Regen Temperature',
    category: 'DPF',
    description: 'Adjusts target temperature for DPF regeneration.',
    risk: 'Medium',
    type: 'dropdown',
    options: ['Stock (600C)', '550C', '500C', '650C'],
    knownAddresses: {
      '1037381342': 0x0F4000
    },
    values: {
      'Stock (600C)': [0x02, 0x58],     // 600C
      '550C': [0x02, 0x26],              // 550C
      '500C': [0x01, 0xF4],              // 500C
      '650C': [0x02, 0x8A]               // 650C
    },
    benefits: ['Lower temp = faster regen', 'Higher temp = better burn'],
    warnings: ['Affects DPF longevity']
  },

  // EGR Cooler Bypass
  egr_cooler_bypass: {
    id: 'egr_cooler_bypass',
    name: 'EGR Cooler Bypass',
    category: 'EGR',
    description: 'Controls EGR cooler bypass valve behavior.',
    risk: 'Low',
    type: 'checkbox',
    knownAddresses: {
      '1037381342': 0x0F3400
    },
    originalValue: 0x00,
    patchedValue: 0x01,
    benefits: ['Faster engine warm-up'],
    warnings: ['May slightly increase EGR temps']
  },

  // Intake Flap Delete
  intake_flap_delete: {
    id: 'intake_flap_delete',
    name: 'Intake Flap Delete',
    category: 'Intake',
    description: 'Disables intake manifold flap control motor.',
    risk: 'Low',
    type: 'checkbox',
    knownAddresses: {
      '1037381342': 0x0D0950
    },
    originalValue: 0x01,
    patchedValue: 0x00,
    benefits: ['No flap motor errors after delete'],
    warnings: ['For physical delete only']
  },

  // Cruise Control Speed Limit
  cruise_max_speed: {
    id: 'cruise_max_speed',
    name: 'Cruise Control Max Speed',
    category: 'Features',
    description: 'Adjusts maximum cruise control speed.',
    risk: 'Low',
    type: 'dropdown',
    options: ['Stock (180 km/h)', '200 km/h', '220 km/h', '250 km/h'],
    knownAddresses: {
      '1037381342': 0x0D1900
    },
    values: {
      'Stock (180 km/h)': [0x00, 0xB4],    // 180
      '200 km/h': [0x00, 0xC8],             // 200
      '220 km/h': [0x00, 0xDC],             // 220
      '250 km/h': [0x00, 0xFA]              // 250
    },
    benefits: ['Higher cruise speeds on autobahn'],
    warnings: ['Check local speed limits']
  }
};
