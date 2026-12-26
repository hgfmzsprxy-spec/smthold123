// Single source of truth for product feature lists.
// These are the same features that appear on the public product pages
// (app/components/Site.js). They are intentionally NOT stored in the
// database — they are maintained here in code so the admin/reseller
// panels always show exactly what the product pages show.

import { LOADER_APP_IDS } from "./loader-redeem";

export const hwidSpooferSupportedAntiCheats = [
  "Activision RICOCHET Anti-Cheat",
  "Easy Anti-Cheat",
  "EasyAntiCheat EOS",
  "EA Anti-Cheat (EAAC)",
  "Riot Vanguard",
  "BattlEye",
  "BEService",
  "XIGNCODE3",
  "COD RICOCHET",
  "Anzu Anti-Cheat",
  "FACEIT Anti-Cheat",
  "Denuvo Anti-Cheat",
  "EA anticheat",
  "EA Javelin",
  "EQU8 Anti-Cheat",
  "GameGuard",
  "GameShield",
  "Byfron",
  "Roblox Hyperion",
  "Valve Anti-Cheat",
];

export const temporarySpooferFeatures = [
  {
    title: "Spoof List",
    groups: [
      {
        title: "Hardware Identifiers",
        items: [
          "Baseboard Serials",
          "SMBIOS System UUID",
          "Network Adapters",
          "Registry Values",
          "Monitor Serials",
          "GPU Serials",
          "RAM Serials",
          "TPM Serials",
          "NIC & MAC Address",
          "Storage Drive Serials (DISKS)",
          "USB Serials",
          "BIOS Serial & Vendor",
          "EFI Boot-ID",
          "Registry Hardware Fingerprints",
          "Setupapi Device Logs",
          "WMI Repository Cache",
        ],
      },
    ],
  },
  {
    title: "Supported Anti-Cheats",
    groups: [
      {
        title: "FULL LIST OF ANTI-CHEATS",
        items: [
          "Easy Anti-Cheat",
          "BattleEye",
          "Ricochet",
          "NetEase",
          "FiveM",
          "Phanuel",
          "XignCode3",
          "EA Javelin",
          "UAC",
          "Ace",
        ],
      },
    ],
  },
  {
    title: "Cleaner Support",
    groups: [
      {
        title: "Supported Games",
        items: [
          "Rust",
          "FiveM",
          "Apex Legends",
          "Escape From Tarkov",
          "Rainbow Six Siege",
          "Fortnite [ Official Tournaments ]",
          "and other...",
        ],
      },
    ],
  },
];

export const apexLegendsFeatures = [
  {
    title: "Aimbot Settings",
    groups: [
      {
        title: "Aimbot Settings",
        items: [
          "Enable Aimbot",
          "FOV",
          "Smooth",
          "Recoil Reduction",
          "Sway Reduction",
          "Bone Selection [Head/Chest/Neck/Closest]",
          "Target Priority [Distance/Closest to Crosshair]",
        ],
      },
      {
        title: "Aimbot Filters",
        items: [
          "Ignore Knocked",
          "Visible Check",
          "Show FOV Circle",
          "Fill Fov",
          "Target Line",
          "Team Filter [Enemies/Allies/Everyone]",
        ],
      },
    ],
  },
  {
    title: "Visuals",
    groups: [
      {
        title: "ESP Settings",
        items: [
          "Box",
          "Skeleton",
          "Snaplines",
          "Name",
          "Weapon",
          "Dots",
          "View Line",
          "Head Circle",
          "Healthbar",
          "Shieldbar",
          "Team Color",
          "Offscreen Arrows",
        ],
      },
      {
        title: "ESP Customization",
        items: [
          "Box Outline",
          "Skeleton Outline",
          "Box Thickness",
          "Skeleton Thickness",
          "Text Outline",
          "Weapon Display [Image/Text]",
          "Box Type",
          "Fill Box",
        ],
      },
      {
        title: "ESP Checks",
        items: [
          "Team Check",
          "Ignore Bots",
          "Visible Check",
          "ESP Render Distance (m)",
        ],
      },
      {
        title: "Infobars Display",
        items: [
          "Custom Healthbar Color",
          "Custom Shieldbar Color",
          "Healthbars Outlines",
          "Health Display [Bars/Text]",
        ],
      },
      {
        title: "Glow",
        items: [
          "Enable",
          "Player Glow",
          "Knocked Check",
          "Body Style [Black/Wireframe/Light/Bright/etc.]",
          "Outline Style [None/Light/Solid/Gold/Soft+Color]",
          "Border Thickness",
          "Outlines Color",
          "Item Glow [Inside/Outline Style]",
          "Item Glow Thickness",
          "Viewmodel Glow [Style]",
        ],
      },
    ],
  },
  {
    title: "Radar",
    groups: [
      {
        title: "Main Settings",
        items: [
          "Enable Radar",
          "Show Distance",
          "Visible Check",
          "Shape [Square/Circle]",
          "Range (m)",
          "Curve",
        ],
      },
      {
        title: "Radar Position",
        items: ["Position X", "Position Y", "Radar Size"],
      },
      {
        title: "ALGS Map",
        items: ["Enable ALGS Map"],
      },
    ],
  },
  {
    title: "Skinchanger",
    groups: [
      {
        title: "Main Settings",
        items: [
          "Enable Skin Changer",
          "Weapon Filter",
          "Show Holding Weapon",
          "Ability to set skin id for every weapon",
        ],
      },
    ],
  },
  {
    title: "World ESP",
    groups: [
      {
        title: "Main Settings",
        items: ["Show Item Names", "Show Distance", "Outlines"],
      },
      {
        title: "World ESP Filter",
        items: [
          "Weapons",
          "Ammo",
          "Healing",
          "Attachments",
          "Gear",
          "Granades",
          "Hop-Ups",
          "Chests",
          "Special",
        ],
      },
      {
        title: "Category Settings",
        items: [
          "Enable/Disable",
          "Render Distance (m)",
          "Show Heirloom",
          "Show Legendary",
          "Show Epic",
          "Show Rare",
          "Show Common",
          "Enable/Disable All",
        ],
      },
      {
        title: "Items",
        items: ["Option to select any item from each category."],
      },
    ],
  },
  {
    title: "Settings & Other",
    groups: [
      {
        title: "Miscellaneous",
        items: ["Show Spectators", "Show FPS", "V-Sync", "Show stats overlay", "Stats Close range (m)"],
      },
      {
        title: "Exploits",
        items: ["BHop", "BHop Delay (ms)", "Rapid Fire", "Rapid Fire Delay (ms)"],
      },
      {
        title: "Crosshair",
        items: [
          "Enabled",
          "Outlines",
          "Center Dot",
          "Thickness",
          "Outline Thickness",
          "Length",
          "Gap",
        ],
      },
      {
        title: "Configs",
        items: [
          "Save/Load Config",
          "Delete Config",
          "Custom name config",
          "Up to 5 Different configs",
        ],
      },
    ],
  },
];

// The options of the Black Ops 7 menu, see app/components/game-menus.js.
export const callOfDutyFeatures = [
  {
    title: "Aimbot",
    groups: [
      {
        title: "Aimbot",
        items: [
          "Enable Aimbot + custom keybind",
          "FOV (slider)",
          "Smoothing (slider)",
          "Show FOV",
          "Fill FOV",
          "Stick to Target",
          "Target Bone [Head / Neck / Chest / Pelvis / Closest to crosshair]",
          "Aim Priority [Distance / Closest to crosshair / Both]",
          "Max Distance (slider)",
        ],
      },
      {
        title: "Filters",
        items: ["Visible Check", "Ignore Knocked"],
      },
      {
        title: "Prediction",
        items: [
          "Enable Prediction",
          "Prediction Dot",
          "Prediction Mode [Simple / Ballistic]",
          "Gravity Scale (slider)",
          "Dynamic Prediction",
          "Min and max distance (sliders)",
          "Min and max time (sliders)",
          "Prediction Time (slider)",
        ],
      },
      {
        title: "Target Line",
        items: [
          "Target Line",
          "Thickness (slider)",
          "Position [Top / Center / Bottom]",
        ],
      },
    ],
  },
  {
    title: "Visuals",
    groups: [
      {
        title: "ESP Style",
        items: [
          "Box",
          "Fill Box",
          "Skeleton",
          "Box Outline",
          "Skeleton Outline",
          "Box Thickness (slider)",
          "Skeleton Thickness (slider)",
          "Box Width Scale (slider)",
          "ESP Render Distance up to 1000 m (slider)",
        ],
      },
      {
        title: "Main Configurations",
        items: [
          "Render Enabled",
          "Name",
          "Distance",
          "Healthbar",
          "Platform",
          "Device",
          "Weapon",
          "Rank",
          "Level",
          "Kills",
          "Scoreboard",
          "Snaplines",
          "Snapline Position [Top / Middle / Bottom]",
          "Offscreen Arrows",
        ],
      },
      {
        title: "Display Options",
        items: [
          "Box Type",
          "Text Outline",
          "Font Size (slider)",
        ],
      },
      {
        title: "ESP Filters",
        items: ["Visible Only", "Show Knocked"],
      },
      {
        title: "Awareness",
        items: ["Noticed: an alert when a player spots you (beta)", "Alert Duration (slider)"],
      },
      {
        title: "Team Visuals",
        items: [
          "Show Teammates",
          "Identification Arrow",
          "Show on Radar",
          "Line Target",
          "Offscreen Arrow",
        ],
      },
    ],
  },
  {
    title: "Radar",
    groups: [
      {
        title: "Radar Configuration",
        items: ["Enable Radar", "Show Distance", "Visible Check", "Shape [Square / Circle]"],
      },
      {
        title: "Radar Sliders",
        items: ["Range up to 300 m (slider)", "Size (slider)"],
      },
      {
        title: "Radar Position",
        items: ["Position X (slider)", "Position Y (slider)"],
      },
    ],
  },
  {
    title: "Lobby Data",
    groups: [
      {
        title: "Lobby Data",
        items: [
          "Show Lobby Data",
          "Player Count",
          "Player Search",
          "Player Table [Name / Platform / Kills / Level]",
          "Custom Smooth per Player",
          "Custom Colors per Player",
        ],
      },
    ],
  },
  {
    title: "Misc",
    groups: [
      {
        title: "General Settings",
        items: [
          "V-Sync",
          "Show FPS",
          "Stream-Proof",
          "Show stats overlay",
          "Close range (m) (slider)",
          "Performance Mode",
          "Custom Menu Key",
        ],
      },
      {
        title: "Crosshair Customization",
        items: [
          "Enable Crosshair + custom color",
          "Outlines",
          "Center Dot",
          "Thickness (slider)",
          "Outline Thickness (slider)",
          "Length (slider)",
          "Gap (slider)",
        ],
      },
      {
        title: "Configs",
        items: ["Save Config", "Load Config", "Delete Config", "Custom Config Name", "Config List"],
      },
    ],
  },
];

export const hwidSpooferFeatures = [
  {
    title: "Spoofing Modules",
    groups: [
      {
        title: "Hardware Identifiers",
        items: [
          "Baseboard serial number",
          "SMBIOS system UUID",
          "BIOS serial & vendor string",
          "Network adapters",
          "Registry values",
          "NIC & Kernel MAC address",
          "Monitor EDID serials",
          "TPM 2.0 Serial numbers",
          "Storage drive serials (DISKS)",
        ],
      },
      {
        title: "Cleanup Targets",
        items: [
          "Registry hardware fingerprints",
          "Windows prefetch cache",
          "Event log entries",
          "USN journal records",
          "EFI boot variables",
          "Pagefile traces",
          "Setupapi device logs",
          "WMI repository cache",
          "Recent documents / jump lists",
          "Browser hardware fingerprints",
          "Additional targets not publicly listed",
        ],
      },
    ],
  },
  {
    title: "Other Features & Benefits",
    groups: [
      {
        title: "Product Features",
        items: [
          "Clean UI & User-Friendly Interface",
          "SMBIOS Manufacturer fixer",
          "Permanent disk(s) spoofing",
          "Built-in custom EFI spoofing",
          "Stays unbanned after reinstallation",
          "Permanent Disk Spoofing Tool",
          "Fortnite Tournament Fixer",
          "TPM 2.0 Spoofing",
          "Detailed instructions [Photos &Videos]",
          "Friendly & Helpful support",
          "Free Anydesk support",
        ],
      },
      {
        title: "HOW IT WORKS",
        items: [
          "S.M.A.R.T Legit spoofing system",
          "All Identifiers spoofed in memory",
          "Firmware-Level Fingerprint vectors",
          "Anti-Cheat telementry interception",
          "Driver enumeration pattern masking",
          "One-click execution, no setup",
        ],
      },
    ],
  },
  {
    title: "Supported Anti-Cheats",
    groups: [
      {
        title: "FULL LIST OF ANTI-CHEATS",
        items: hwidSpooferSupportedAntiCheats,
      },
    ],
  },
];

// The options of the Fortnite menu, see app/components/game-menus.js.
export const fortniteFeatures = [
  {
    title: "Aimbot",
    groups: [
      {
        title: "Aimbot Configuration",
        items: [
          "Enable Aimbot + custom keybind",
          "FOV Size (slider)",
          "Smoothness (slider)",
          "Show FOV",
          "Fill FOV",
          "Stick to Target",
          "Aimbot Target [Head / Torso / Hip / Pelvis / Closest]",
          "Target Priority [Distance / Close to Crosshair]",
          "Range Distance up to 500 m (slider)",
        ],
      },
      {
        title: "Target Line",
        items: [
          "Target Line",
          "Outline",
          "Thickness (slider)",
          "Position [Center / Top / Bottom]",
        ],
      },
      {
        title: "FOV Arrows",
        items: ["FOV Arrows", "Outline", "Close Distance color", "Close Range (slider)"],
      },
    ],
  },
  {
    title: "Weapon Configuration",
    groups: [
      {
        title: "Weapon Configuration",
        items: [
          "Own settings for every weapon type",
          "Configured Weapon [Pump / SMG / Rifle / Pistol / Sniper]",
          "Smoothness (slider)",
          "FOV (slider)",
          "Aimbone [Head / Torso / Hip / Pelvis / Closest]",
        ],
      },
    ],
  },
  {
    title: "Visuals",
    groups: [
      {
        title: "Main",
        items: [
          "Box",
          "Skeleton",
          "Box Outlines",
          "Skeleton Outlines",
          "Box Thickness (slider)",
          "Skeleton Thickness (slider)",
          "Box Width Scale (slider)",
          "ESP Render Distance up to 750 m (slider)",
        ],
      },
      {
        title: "Labels",
        items: [
          "Username",
          "Distance",
          "Platform",
          "Kills",
          "Level",
          "Wins",
          "Weapon",
          "Rank",
          "Team ID",
          "Squad ID",
          "Velocity",
        ],
      },
      {
        title: "Display Options",
        items: [
          "Text Outline",
          "Font Size (slider)",
          "Box Type",
          "Skeleton Type [Normal / Curved]",
        ],
      },
      {
        title: "Other Options",
        items: ["Visible Check", "Team Check", "Rank Rarity", "Walking Tracers", "Lobby ESP"],
      },
    ],
  },
  {
    title: "Radar",
    groups: [
      {
        title: "Radar Configuration",
        items: ["Enable Radar", "Show Distance", "Visible Check", "Radar Shape [Square / Circle]"],
      },
      {
        title: "Radar Sliders",
        items: ["Range up to 300 m (slider)", "Size (slider)"],
      },
      {
        title: "Radar Position",
        items: ["Position X (slider)", "Position Y (slider)"],
      },
    ],
  },
  {
    title: "WebRadar",
    groups: [
      {
        title: "Online Radar",
        items: [
          "Radar in the browser on a phone or second screen",
          "Start and stop a session",
          "Session Time",
          "Copy Hash",
        ],
      },
      {
        title: "QR Code",
        items: ["QR code of the session", "Share Code"],
      },
    ],
  },
  {
    title: "Crosshair",
    groups: [
      {
        title: "Crosshair",
        items: [
          "Enable Crosshair + custom color",
          "Type [Classic / T-Shape / Circle]",
          "Length (slider)",
          "Width (slider)",
          "Gap (slider)",
          "Opacity (slider)",
          "Center Dot",
          "Outline",
          "Shoot Effect",
        ],
      },
    ],
  },
  {
    title: "Misc",
    groups: [
      {
        title: "General Settings",
        items: [
          "Custom Menu Key",
          "Show FPS",
          "VSync",
          "Quick Bar",
          "Stream Proof",
          "Performance Mode",
        ],
      },
      {
        title: "Stats Overlay",
        items: ["Show stats overlay", "Close range (m) (slider)"],
      },
      {
        title: "Spectator List",
        items: ["Enable Spectator List", "Show Timer", "Window Transparency (slider)"],
      },
      {
        title: "Configs",
        items: ["Save Config", "Load Config", "Delete Config", "Custom Config Name", "Config List"],
      },
    ],
  },
];

export const kbmAimAssistFeatures = [
  {
    title: "Controller Emulation",
    groups: [
      {
        title: "Virtual Controller",
        items: [
          "Virtual Xbox 360 controller",
          "Mouse & keyboard to controller mapping",
          "Low-latency raw input hooks",
          "Separate X/Y sensitivity",
          "Invert X / Invert Y",
          "Custom mouse button mapping (LMB / RMB / MMB)",
        ],
      },
      {
        title: "Stick & Movement",
        items: [
          "Double movement for fast flicks",
          "Acceleration & deceleration timing",
          "Dead zone dial (0–100)",
          "Noise filter dial (0–100)",
          "Linear / Exponential response curve",
          "Sync with Windows mouse DPI & sensitivity",
          "Fortnite mode (mouse look + WASD on pad)",
        ],
      },
    ],
  },
  {
    title: "Keybinds",
    groups: [
      {
        title: "Pad Mapping",
        items: [
          "Full Xbox 360 button remapping",
          "Keyboard keys to pad buttons",
          "Mouse buttons to pad triggers",
          "Scroll wheel support",
          "Movement keys (WASD) binding",
        ],
      },
    ],
  },
  {
    title: "Aim Assist",
    groups: [
      {
        title: "Sticky Aim",
        items: [
          "Enable / Disable sticky aim",
          "ADS-only mode (RMB / LT)",
          "Strength (1–25)",
          "Smoothness (1–100)",
          "Max pull cap (1–25)",
        ],
      },
      {
        title: "Recoil Reducer",
        items: [
          "Enable / Disable recoil reducer",
          "Strength (1–100)",
          "Vertical compensation scale (1–100)",
        ],
      },
    ],
  },
  {
    title: "Misc",
    groups: [
      {
        title: "Bunny Hop",
        items: ["Enable / Disable bunny hop", "Custom trigger key"],
      },
      {
        title: "Crosshair Overlay",
        items: [
          "Enable / Disable crosshair",
          "Length, thickness & gap",
          "Outline & center dot",
          "RGB color with alpha",
        ],
      },
      {
        title: "Configs",
        items: [
          "Save / Load / Delete profiles",
          "Startup profile",
          "Favourite profiles",
          "Import / Export configs",
        ],
      },
    ],
  },
];

export const arcRaidersFeatures = [
  {
    title: "Aimbot",
    groups: [
      {
        title: "Aimbot",
        items: [
          "Enable Aimbot",
          "Aim Key",
          "Aim Method",
          "FOV (slider)",
          "Show FOV",
          "Fill FOV",
          "Smoothing",
          "Target Bone",
          "Aim Priority",
          "Stick to Target",
          "Max Distance (slider)",
        ],
      },
      {
        title: "Target Line",
        items: [
          "Show Target Line",
          "Thickness (slider)",
          "Position",
        ],
      },
      {
        title: "ARC Aimbot",
        items: [
          "Enable for ARCs",
          "Separate Aim Key",
          "Max Distance (slider)",
          "Show Target Line",
          "Line Thickness (slider)",
        ],
      },
    ],
  },
  {
    title: "Visuals",
    groups: [
      {
        title: "Players",
        items: [
          "Box",
          "Fill Box",
          "Box Type",
          "Skeleton",
          "Skeleton Type",
          "Name",
          "Distance",
          "Held Item",
          "Health Bar",
          "Health Bar Type",
          "Armor Bar",
          "Health Summary",
        ],
      },
      {
        title: "Style",
        items: [
          "Box Outline",
          "Box Thickness (slider)",
          "Box Width Scale (slider)",
          "Skeleton Outline",
          "Skeleton Thickness (slider)",
          "Text Outline",
          "Text Outline Thickness (slider)",
          "Font Size (slider)",
          "Font Thickness (slider)",
        ],
      },
      {
        title: "Filters",
        items: [
          "Visible Check",
          "Ignore Team",
          "Show ARCs",
          "Max Distance (slider)",
        ],
      },
      {
        title: "Warnings",
        items: [
          "FOV Arrows",
          "Close Range Warning",
          "Close Range Distance (slider)",
        ],
      },
    ],
  },
  {
    title: "Radar",
    groups: [
      {
        title: "Radar",
        items: [
          "Enable Radar",
          "Show Players",
          "Show ARCs",
          "Show FOV",
          "Show Distance",
          "Visible Check",
        ],
      },
      {
        title: "Layout",
        items: [
          "Shape",
          "Range (slider)",
          "Size (slider)",
          "Position X / Y (slider)",
        ],
      },
    ],
  },
  {
    title: "World ESP",
    groups: [
      {
        title: "World ESP",
        items: [
          "Enable World ESP",
          "Dropped Items",
          "Raider Stock",
          "Robots",
          "ARCs",
          "Dead Players",
          "Max Distance (slider)",
        ],
      },
    ],
  },
  {
    title: "Misc",
    items: ["Performance Mode", "V-Sync", "Overlay Info", "Custom Crosshair"],
  },
];

export const robRunFeatures = [
  {
    title: "Aimbot",
    groups: [
      {
        title: "Aimbot",
        items: [
          "Enable Aimbot",
          "Aim Key",
          "FOV (slider)",
          "Smooth (slider)",
          "Show FOV",
          "Fill FOV",
          "Stick to Target",
          "Skip Knocked",
          "Aimbot Priority [Closest to crosshair/Closest distance]",
          "Max Distance (slider)",
        ],
      },
      {
        title: "Target Line",
        items: ["Enable Target Line", "Target Closest", "Thickness (slider)", "Position [Bottom/Center/Top]"],
      },
      {
        title: "FOV Arrows",
        items: ["Enable FOV Arrows", "Outline", "Close Distance Color", "Close Distance (slider)"],
      },
      {
        title: "Weapon",
        items: ["Recoil Reducer", "Reduce Strength (slider)"],
      },
    ],
  },
  {
    title: "ESP",
    groups: [
      {
        title: "Rendering",
        items: [
          "Enable ESP",
          "Box",
          "Fill Box",
          "Box Type",
          "Box Width (slider)",
          "Box Outlines (slider)",
          "Box Thickness (slider)",
          "Render Distance (slider)",
        ],
      },
      {
        title: "Player Info",
        items: [
          "Name",
          "Distance",
          "Weapon [Text/Image]",
          "Show ADS",
          "Armor",
          "Crouch",
          "Clan Tag",
          "Vehicle State",
          "Role [Police/Robber/Civilian]",
          "Self Velocity",
          "Show Self",
          "Show Dead",
          "Text Outlines",
          "Text Size (slider)",
        ],
      },
      {
        title: "Filters & Colors",
        items: ["Show Police", "Show Robbers", "Show Civilians", "Global Color per Role", "Custom Colors", "Static Weapons Color"],
      },
      {
        title: "Lobby and Team",
        items: ["Nearest Players List", "Mark Players as Team", "Color per Player"],
      },
    ],
  },
  {
    title: "Radar",
    groups: [
      {
        title: "Radar",
        items: [
          "Enable Radar",
          "Show Distance",
          "Show Dead",
          "Shape [Square/Circle]",
          "Role Filter [Police/Robber/Civilian]",
          "Color per Role",
          "Range (slider)",
          "Size (slider)",
          "Position X / Y",
        ],
      },
    ],
  },
  {
    title: "Warnings",
    groups: [
      {
        title: "Proximity Warnings",
        items: [
          "Enable Warnings",
          "Warnings Key",
          "Always Display",
          "Police Range (slider)",
          "Robbers Range (slider)",
          "Civilian Range (slider)",
          "Color per Role",
          "Text Outlines",
          "Text Size (slider)",
          "Position X / Y",
        ],
      },
    ],
  },
  {
    title: "World",
    groups: [
      {
        title: "Vehicles",
        items: [
          "Vehicle Marks [Text/Image]",
          "Show Distance",
          "Self Speed",
          "Player Speed",
          "Vehicle Player Count",
          "Vehicle Role Count",
          "Ignore Empty",
          "Hide Player ESP in Vehicle",
          "Show Normal / Police Vehicles",
          "Filter by Vehicle Model",
        ],
      },
      {
        title: "Loot",
        items: [
          "Loose Loot",
          "Loot Nodes",
          "Containers",
          "Doors",
          "Dropped Loot",
          "Vehicle Loot",
          "Loot Value",
          "Max Distance (slider)",
        ],
      },
      {
        title: "Rarity",
        items: ["Rarity Filters [Common to Exotic]", "Rarity Colors", "World Colors"],
      },
    ],
  },
  {
    title: "Misc",
    groups: [
      {
        title: "Traces",
        items: [
          "Shot Trace",
          "Show Self-shoots",
          "Trace Duration / Length / Thickness (sliders)",
          "Rainbow Mode",
          "Shooting Weapon Name [Text/Icon]",
          "Walking Trace",
          "Show Self Walking",
          "Walk Duration / Thickness (sliders)",
        ],
      },
      {
        title: "Crosshair",
        items: [
          "Enable Crosshair",
          "Type [Cross/Dot/Circle/Cross + Dot]",
          "T-Shape",
          "Outline",
          "Center Dot",
          "Thickness / Length / Gap (sliders)",
          "Dot Size (slider)",
          "Custom Colors",
        ],
      },
      {
        title: "General",
        items: ["VSync", "Stream Proof", "Performance Mode", "Connection Status", "Menu Key", "Unload"],
      },
      {
        title: "Configs",
        items: ["Save Config", "Load Config", "Delete Config", "Custom Config Name", "Config List"],
      },
    ],
  },
];

export const productFeatures = [
  {
    title: "Spoofing Process",
    items: ["Smooth aiminsg controls", "FOV customization", "Distance checks", "Target filters"],
  },
  {
    title: "Visuals",
    items: ["Clean player ESP", "Distance display", "Box and skeleton options", "Stream-friendly settings"],
  },
  {
    title: "Misc",
    items: ["Config system", "Fast loader access", "Instant delivery", "24/7 support"],
  },
];

export const productNameBySlug = {
  "kbm-aim-assist": "KBM Aim Assist",
  "permanent-spoofer": "Permanent HWID Spoofer",
  "temporary-spoofer": "Temporary Spoofer",
  "call-of-duty": "Call of Duty",
  "apex-legends": "Apex Legends",
  "fortnite-private": "Fortnite Private",
  "rob-run": "Rob Run External",
  "arc-raiders": "Arc Raiders",
};

export const productFeaturesBySlug = {
  "kbm-aim-assist": kbmAimAssistFeatures,
  "permanent-spoofer": hwidSpooferFeatures,
  "temporary-spoofer": temporarySpooferFeatures,
  "call-of-duty": callOfDutyFeatures,
  "apex-legends": apexLegendsFeatures,
  "fortnite-private": fortniteFeatures,
  "rob-run": robRunFeatures,
  "arc-raiders": arcRaidersFeatures,
};

// Reverse map: loader app_id -> product slug. Built from LOADER_APP_IDS so it
// never drifts from the canonical slug<->appId mapping. Admin/reseller panels
// use this to resolve a DB application to its product-page features.
const SLUG_BY_APP_ID = (() => {
  const map = {};
  Object.entries(LOADER_APP_IDS || {}).forEach(([slug, appId]) => {
    if (appId) map[String(appId).trim()] = slug;
  });
  return map;
})();

export function getSlugByAppId(appId) {
  return SLUG_BY_APP_ID[String(appId || "").trim()] || null;
}

export function getFeaturesBySlug(slug) {
  return productFeaturesBySlug[slug] || null;
}

export function getFeaturesByAppId(appId) {
  const slug = getSlugByAppId(appId);
  return slug ? productFeaturesBySlug[slug] || null : null;
}

export function getProductNameBySlug(slug) {
  return productNameBySlug[slug] || null;
}

/** Flatten the feature tree into plain text for copy / .txt download. */
export function formatFeaturesAsText(features, productName = "") {
  if (!Array.isArray(features) || !features.length) return "";
  const lines = [];
  if (productName) {
    lines.push(productName);
    lines.push("=".repeat(Math.max(8, productName.length)));
    lines.push("");
  }
  features.forEach((section) => {
    lines.push(`## ${section.title || ""}`);
    if (Array.isArray(section.groups) && section.groups.length) {
      section.groups.forEach((group) => {
        if (group.title) lines.push(`  ${group.title}`);
        (group.items || []).forEach((item) => lines.push(`    - ${item}`));
        lines.push("");
      });
    } else {
      (section.items || []).forEach((item) => lines.push(`  - ${item}`));
      lines.push("");
    }
  });
  return lines.join("\n").trim();
}
