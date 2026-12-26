import {
  Car, Compass, Ellipsis, Eye, Folder, Globe, Map as MapIcon, Route, Server, Settings, Sword, TriangleAlert, Users,
} from "lucide-react";
import {
  BONES, colorId, ConfigActions, ConfigList, Lines, LobbyData, MenuKey, OnlineRadar, QrCode, Subscription, TENTH, Unload,
  VehicleFilter, vehicleStart, WeaponConfig, WEAPONS,
} from "./GameMenuParts";

import { ARC_RAIDERS_SHOWCASE_URL, FORTNITE_SHOWCASE_URL } from "../../lib/showcase-videos";

const WHITE = "#e4e4e8";
const BLUE = "#7d8fd0";

function ArrowIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M8 16 20 4M15 4h5v5M8 16v4l-4 1 1-4 3-1ZM8 16H4M8 16v4" />
    </svg>
  );
}

/*
 * The pages of the real menus: the same cards, options, ranges and order. Every option carries the value it starts with.
 */
const toggle = (name, id, start = false, colors = [], extra) => ({ type: "toggle", name, id, start, colors, ...extra });
const slider = (name, id, start, min, max, extra) => ({ type: "slider", name, id, start, min, max, ...extra });
const choice = (name, id, start, options, extra) => ({ type: "choice", name, id, start, options, ...extra });
const tint = (name, id, start) => ({ type: "tint", name, id, start });
const own = (Part, props) => ({ type: "own", Part, props });
// Options that only show up while another one is on.
const only = (when, ...items) => items.map((item) => ({ ...item, when: item.when ? (values) => when(values) && item.when(values) : when }));
const card = (title, ...items) => ({ title, items: items.flat() });

const HUNDREDTH = { step: 0.01, digits: 2 };
const METERS = { unit: " m" };

const WEAPON_TAB = { name: "Weapon", icon: Sword, wide: true, columns: [[card("Weapon Configuration", own(WeaponConfig))]] };

const FORTNITE_PAGES = [
  {
    group: "General",
    name: "Aimbot",
    icon: ArrowIcon,
    tabs: [
      {
        name: "General",
        icon: ArrowIcon,
        columns: [
          [
            card(
              "Aimbot Configuration",
              toggle("Enable Aimbot", "aimbot", true, [], { keyId: "aimKey" }),
              slider("FOV Size", "fovSize", 200, 0, 500, { unit: " deg" }),
              slider("Smoothness", "smoothness", 5.7, 0, 100, TENTH),
              toggle("Show FOV", "showFov", false, [BLUE]),
              toggle("Fill FOV", "fillFov", false, [WHITE]),
              toggle("Stick to Target", "stick", true),
              choice("Aimbot Target", "target", "Closest", BONES),
              choice("Target Priority", "priority", "Close to Crosshair", ["Distance", "Close to Crosshair"]),
              slider("Range Distance", "range", 300, 0, 500, METERS)
            ),
          ],
          [
            card(
              "Target Line",
              toggle("Enabled", "line", true, [WHITE, BLUE]),
              toggle("Outline", "lineOutline"),
              slider("Thickness", "lineThickness", 1.7, 0.5, 5, TENTH),
              choice("Position", "linePosition", "Center", ["Center", "Top", "Bottom"])
            ),
            card(
              "FOV Arrows",
              toggle("Enable", "arrows", false, [WHITE]),
              toggle("Outline", "arrowsOutline"),
              toggle("Close Distance", "closeDistance", false, [BLUE]),
              slider("Close Range", "closeRange", 50, 5, 200, METERS)
            ),
          ],
        ],
      },
      WEAPON_TAB,
    ],
  },
  {
    group: "General",
    name: "Visuals",
    icon: Eye,
    tabs: [
      {
        name: "Players",
        icon: Users,
        columns: [
          [
            card(
              "Main",
              toggle("Box", "box", true, [WHITE, BLUE]),
              toggle("Skeleton", "skeleton", false, [WHITE, BLUE]),
              toggle("Box Outlines", "boxOutlines", true),
              toggle("Skeleton Outlines", "skeletonOutlines", true),
              slider("Box Thickness", "boxThickness", 2, 0, 5, TENTH),
              slider("Skeleton Thickness", "skeletonThickness", 2.2, 0, 5, TENTH),
              slider("Box Width Scale", "boxWidth", 1.5, 0.2, 1.5, HUNDREDTH),
              slider("ESP Render Distance (m)", "espDistance", 300, 50, 750, METERS)
            ),
            card(
              "Display Options",
              toggle("Text Outline", "textOutline", true),
              slider("Font Size", "fontSize", 16, 10, 24, TENTH),
              choice("Box Type", "boxType", "2D Box", ["2D Box", "2D Filled", "2D Corner", "2D Corner Filled"]),
              choice("Skeleton Type", "skeletonType", "Normal", ["Normal", "Curved"])
            ),
          ],
          [
            card(
              "Labels",
              toggle("Username", "username", false, [WHITE, WHITE]),
              toggle("Distance", "distance", true, [WHITE, WHITE]),
              toggle("Platform", "platform", true, [WHITE, WHITE]),
              toggle("Kills", "kills", false, [WHITE, WHITE]),
              toggle("Level", "level", false, [WHITE, WHITE]),
              toggle("Wins", "wins", false, [BLUE, BLUE]),
              toggle("Weapon", "weapon", true, [WHITE, WHITE]),
              toggle("Rank", "rank", false, [WHITE, WHITE]),
              toggle("Team ID", "teamId", false, [BLUE, BLUE]),
              toggle("Squad ID", "squadId", false, [BLUE, BLUE]),
              toggle("Velocity", "velocity", false, [WHITE, WHITE])
            ),
            card(
              "Other Options",
              toggle("Visible Check", "visibleCheck", true),
              toggle("Team Check", "teamCheck", true),
              toggle("Rank Rarity", "rankRarity", true),
              toggle("Walking Tracers", "tracers"),
              toggle("Lobby ESP", "lobbyEsp", true)
            ),
          ],
        ],
      },
      {
        name: "Radar",
        icon: Compass,
        columns: [
          [
            card(
              "Radar Configuration",
              toggle("Enabled", "radar", true),
              toggle("Show Distance", "radarDistance"),
              toggle("Visible Check", "radarVisible", true),
              choice("Radar Shape", "radarShape", "Circle", ["Square", "Circle"])
            ),
          ],
          [
            card(
              "Radar Sliders",
              slider("Range", "radarRange", 100, 1, 300, METERS),
              slider("Size", "radarSize", 220, 100, 500)
            ),
            card(
              "Radar Position",
              slider("Position X", "radarX", 25, 0, 1500, { unit: "px" }),
              slider("Position Y", "radarY", 75, 0, 1200, { unit: "px" })
            ),
          ],
        ],
      },
    ],
  },
  { group: "Other", name: "Weapons", icon: Sword, tabs: [{ ...WEAPON_TAB, name: "Weapons" }] },
  {
    group: "Other",
    name: "WebRadar",
    icon: Globe,
    tabs: [
      {
        name: "WebRadar",
        icon: Globe,
        columns: [[card("Online Radar", own(OnlineRadar))], [card("QR Code", own(QrCode))]],
      },
    ],
  },
  {
    group: "Settings",
    name: "Misc",
    icon: Ellipsis,
    tabs: [
      {
        name: "Settings",
        icon: Ellipsis,
        columns: [
          [
            card(
              "General Settings",
              own(MenuKey),
              toggle("Show FPS", "showFps"),
              toggle("VSync", "vsync", true),
              toggle("Quick Bar", "quickBar"),
              toggle("Stream Proof", "streamProof"),
              toggle("Performance Mode", "performance")
            ),
            card("Subscription", own(Subscription, { canUnload: true })),
          ],
          [
            card(
              "Other",
              toggle("Show stats overlay", "stats"),
              slider("Close range (m)", "statsRange", 150, 10, 500)
            ),
            card(
              "Spectator List",
              toggle("Enable Spectator List", "spectators"),
              toggle("Show Timer", "spectatorTimer"),
              slider("Window Transparency", "spectatorAlpha", 100, 0, 100, { unit: "%" })
            ),
            card(
              "Debug",
              toggle("[Debug] World", "debugWorld"),
              toggle("[Debug] Aimbot", "debugAimbot"),
              toggle("[Debug] Bone IDs", "debugBones")
            ),
          ],
        ],
      },
      {
        name: "Crosshair",
        icon: ArrowIcon,
        columns: [
          [
            card(
              "Crosshair",
              toggle("Enable Crosshair", "crosshair", false, [WHITE]),
              choice("Type", "crosshairType", "Classic", ["Classic", "T-Shape", "Circle"]),
              slider("Length", "crosshairLength", 6, 0, 40, HUNDREDTH),
              slider("Width", "crosshairWidth", 1, 0.1, 8, HUNDREDTH),
              slider("Gap", "crosshairGap", 2, 0, 20, HUNDREDTH),
              slider("Opacity", "crosshairAlpha", 1, 0, 1, HUNDREDTH),
              toggle("Center Dot", "crosshairDot"),
              toggle("Outline", "crosshairOutline", true),
              toggle("Shoot Effect", "crosshairShoot", true)
            ),
          ],
          [],
        ],
      },
    ],
  },
  {
    group: "Settings",
    name: "Configs",
    icon: Folder,
    tabs: [
      {
        name: "Config",
        icon: Folder,
        columns: [[card("Config Actions", own(ConfigActions))], [card("Config List", own(ConfigList))]],
      },
    ],
  },
];

const ON = (id) => (values) => values[id];
const CPU = { note: { kind: "cpu", tip: "Uses more CPU" } };
const help = (tip) => ({ note: { kind: "help", tip } });
const warn = (when) => ({ note: { kind: "warning", tip: "Risky setting", when } });
const THOUSANDTH = { step: 0.001, digits: 3 };

// From slate.cpp of the Black Ops 7 project.
const CALL_OF_DUTY_PAGES = [
  {
    group: "General",
    name: "Aimbot",
    icon: ArrowIcon,
    tabs: [
      {
        name: "Aimbot",
        icon: ArrowIcon,
        columns: [
          [
            card(
              "Aimbot",
              toggle("Enable Aimbot", "aimbot", true, [], { keyId: "aimKey" }),
              slider("FOV", "fovSize", 150, 20, 500, warn((value) => value > 200)),
              slider("Smoothing", "smoothing", 7.5, 2, 20, { ...TENTH, ...warn((value) => value < 5) }),
              toggle("Show FOV", "showFov", true, ["#989898"]),
              only(ON("showFov"), toggle("Fill FOV", "fillFov", false, ["#989898"])),
              toggle("Stick to Target", "stick", true),
              choice("Target Bone", "bone", "Closest to crosshair", ["Head", "Neck", "Chest", "Pelvis", "Closest to crosshair"], warn((value) => value === "Head")),
              choice("Aim Priority", "priority", "Distance + closest to crosshair", ["Distance", "Closest to crosshair", "Distance + closest to crosshair"]),
              slider("Max Distance", "maxDistance", 300, 50, 1000, warn((value) => value > 500))
            ),
          ],
          [
            card(
              "Filters",
              toggle("Visible Check", "aimVisible", true, [], warn((value) => !value)),
              toggle("Ignore Knocked", "ignoreKnocked", true)
            ),
            card(
              "Prediction",
              toggle("Enable Prediction", "prediction"),
              only(
                ON("prediction"),
                toggle("Prediction Dot", "predictionDot", true, ["#ff2323", "#989898"]),
                choice("Prediction Mode", "predictionMode", "Simple (Time-Based)", ["Simple (Time-Based)", "Ballistic (Accurate)"]),
                ...only((values) => values.predictionMode.startsWith("Ballistic"), slider("Gravity Scale", "gravity", 193, 50, 400)),
                toggle("Dynamic Prediction", "predictionDynamic"),
                ...only(
                  ON("predictionDynamic"),
                  slider("Pred Min Dist", "predictionMin", 25, 10, 100),
                  slider("Pred Max Dist", "predictionMax", 150, 50, 300),
                  slider("Min Time", "predictionMinTime", 0.05, 0.01, 0.15, THOUSANDTH),
                  slider("Max Time", "predictionMaxTime", 0.2, 0.1, 0.5, THOUSANDTH)
                ),
                ...only((values) => !values.predictionDynamic, slider("Prediction Time", "predictionTime", 0.15, 0.05, 0.5, THOUSANDTH))
              )
            ),
            card(
              "Target Line",
              toggle("Enable", "line", true, ["#ff2424", "#989898"]),
              only(
                ON("line"),
                slider("Thickness", "lineThickness", 1, 0.5, 5, TENTH),
                choice("Position", "linePosition", "Bottom", ["Top", "Center", "Bottom"])
              )
            ),
          ],
        ],
      },
    ],
  },
  {
    group: "General",
    name: "Visuals",
    icon: Eye,
    tabs: [
      {
        name: "Visuals",
        icon: Eye,
        columns: [
          [
            card(
              "ESP Style",
              toggle("Box", "box", true, ["#ff2424", "#999999"]),
              only(ON("box"), toggle("Fill Box", "boxFill")),
              toggle("Skeleton", "skeleton", false, ["#ff2323", "#989898"], CPU),
              toggle("Box Outline", "boxOutline", true),
              toggle("Skeleton Outline", "skeletonOutline", true),
              slider("Box Thickness", "boxThickness", 1.5, 0.5, 5, TENTH),
              slider("Skeleton Thickness", "skeletonThickness", 1.3, 0.5, 5, TENTH),
              slider("Box Width Scale", "boxWidth", 0.45, 0.2, 1.5, HUNDREDTH),
              slider("ESP Render Distance", "espDistance", 250, 50, 1000, METERS)
            ),
            card(
              "Display Options",
              choice("Box Type", "boxType", "Default 2D", ["Default 2D", "Cornered 2D", "3D Box"]),
              toggle("Text Outline", "textOutline", true),
              slider("Font Size", "fontSize", 12, 9, 15, { unit: " px" })
            ),
            card(
              "Team Visuals",
              toggle("Show Teammates", "team", false, [], help("Optional: helps you tell your teammates apart on the screen.")),
              only(
                ON("team"),
                toggle("Identification arrow", "teamArrow", true, ["#50c850"]),
                toggle("Show on radar", "teamRadar", true, ["#50c850"]),
                toggle("Line target", "teamLine", false, ["#50c850"]),
                toggle("Offscreen arrow", "teamOffscreen", false, ["#50c850"])
              )
            ),
          ],
          [
            card(
              "Main Configurations",
              toggle("Render Enabled", "render"),
              toggle("Name", "name", false, ["#ffffff", "#989898"]),
              toggle("Distance", "distance", true, ["#ffffff", "#989898"]),
              toggle("Healthbar", "healthbar", true, ["#ffffff", "#989898"]),
              toggle("Platform", "platform", false, ["#ffffff", "#989898"]),
              toggle("Device", "device", false, ["#ffffff", "#989898"]),
              toggle("Weapon", "weapon", false, ["#ffffff", "#989898"]),
              toggle("Rank", "rank", false, ["#ffffff", "#989898"]),
              toggle("Level", "level", false, ["#ffffff", "#989898"]),
              toggle("Kills", "kills", false, ["#ffffff", "#989898"]),
              toggle("Scoreboard", "scoreboard", false, ["#dcdcdc", "#989898"]),
              toggle("Snaplines", "snaplines", false, ["#ff2222", "#989898"]),
              only(ON("snaplines"), choice("Position", "snaplinePosition", "Bottom", ["Top", "Middle", "Bottom"])),
              toggle("Offscreen Arrows", "offscreen", false, ["#dcdcdc", "#989898"])
            ),
            card("ESP Filters", toggle("Visible Only", "espVisible"), toggle("Show Knocked", "espKnocked", true)),
            card(
              "Awareness",
              toggle("Noticed", "noticed", false, ["#ffdc3c"], {
                note: { kind: "cpu", tip: "[BETA] An eye icon appears above players when they spot you. Uses more CPU" },
              }),
              only(ON("noticed"), slider("Alert Duration", "noticedTime", 3, 1, 10, { unit: " s" }))
            ),
          ],
        ],
      },
      {
        name: "Radar",
        icon: Compass,
        columns: [
          [
            card(
              "Radar Configuration",
              toggle("Enabled", "radar", true),
              toggle("Show Distance", "radarDistance"),
              toggle("Visible Check", "radarVisible", true),
              choice("Shape", "radarShape", "Circle", ["Square", "Circle"])
            ),
          ],
          [
            card("Radar Sliders", slider("Range", "radarRange", 250, 1, 300, METERS), slider("Size", "radarSize", 220, 100, 500)),
            card(
              "Radar Position",
              slider("Position X", "radarX", 25, 0, 1500, { unit: "px" }),
              slider("Position Y", "radarY", 75, 0, 1200, { unit: "px" })
            ),
          ],
        ],
      },
    ],
  },
  {
    group: "Other",
    name: "Lobby",
    icon: Users,
    tabs: [{ name: "Lobby Data", icon: Server, wide: true, columns: [[card("Lobby Data", own(LobbyData))]] }],
  },
  {
    group: "Settings",
    name: "Misc",
    icon: Ellipsis,
    tabs: [
      {
        name: "Miscellaneous",
        icon: Ellipsis,
        columns: [
          [
            card(
              "General Settings",
              toggle("V-Sync", "vsync", true, [], help("Locks the overlay to the refresh rate of the monitor.")),
              toggle("Show FPS", "showFps", true),
              toggle("Stream-Proof", "streamProof", false, [], help("Hides the overlay from screen capture.")),
              toggle("Show stats overlay", "stats", true),
              only(ON("stats"), slider("Close range (m)", "statsRange", 100, 10, 500)),
              toggle("Debug Informations", "debug", false, [], { note: { kind: "warning", tip: "For Developers" } }),
              toggle("Performance Mode", "performance", false, [], help("Stops rendering players who are behind you."))
            ),
            card("Subscription", own(Subscription)),
          ],
          [
            card(
              "Crosshair Customization",
              toggle("Enabled", "crosshair", true, ["#ff2323"]),
              toggle("Outlines", "crosshairOutline"),
              toggle("Center Dot", "crosshairDot"),
              slider("Thickness", "crosshairWidth", 0.5, 0.5, 6, TENTH),
              slider("Outline Thickness", "crosshairOutlineWidth", 1, 0.5, 4, TENTH),
              slider("Length", "crosshairLength", 3, 1, 40),
              slider("Gap", "crosshairGap", 3, 0, 30)
            ),
            card("Other", own(MenuKey, { isLast: true }), own(Lines, { lines: ["Overlay: 1920x1080", "Build: demo"] })),
          ],
        ],
      },
    ],
  },
  {
    group: "Settings",
    name: "Configs",
    icon: Folder,
    tabs: [
      {
        name: "Config",
        icon: Folder,
        columns: [[card("Config Actions", own(ConfigActions))], [card("Config List", own(ConfigList))]],
      },
    ],
  },
];

const PURPLE = "#868bc5";
const LILAC = "#929bd9";
const POLICE = "#5aaaff";
const ROBBER = "#ff3c3c";
const CIVILIAN = "#dcdcdc";
const YELLOW = "#ffd66e";
const ROLE_FILTER = (id, police, robber, civilian) => [
  toggle("Police", `${id}Police`, true, [police]),
  toggle("Robber", `${id}Robber`, true, [robber]),
  toggle("Civilian", `${id}Civilian`, true, [civilian]),
];
const warning = (name, id, tint) => [
  toggle(name, id, true, [tint]),
  ...only(ON(id), slider("Range distance", `${id}Range`, 50, 1, 500, METERS)),
];

// From slate.cpp of the Rob Run project.
const ROB_RUN_PAGES = [
  {
    group: "General",
    name: "Aimbot",
    icon: ArrowIcon,
    tabs: [
      {
        name: "General",
        icon: ArrowIcon,
        columns: [
          [
            card(
              "Aimbot",
              toggle("Enable Aimbot", "aimbot", true, [], { keyId: "aimKey" }),
              slider("FOV", "fovSize", 10, 1, 15, { ...TENTH, unit: " deg" }),
              slider("Smooth", "smoothness", 2.5, 1, 15, TENTH),
              toggle("Show FOV", "showFov", true, [LILAC]),
              toggle("Fill FOV", "fillFov", false, ["#9783d1"]),
              toggle("Stick to Target", "stick", true),
              toggle("Skip Knocked", "skipKnocked", true),
              choice("Aimbot Priority", "priority", "Closest to crosshair", ["Closest to crosshair", "Closest distance"]),
              choice("Aimbot Method", "method", "Mouse Method WINAPI", ["Mouse Method WINAPI"]),
              slider("Max Distance", "maxDistance", 120, 10, 500, METERS)
            ),
          ],
          [
            card(
              "Target Line",
              toggle("Enabled", "line", true, [LILAC]),
              toggle("Target Closest", "lineClosest", true, ["#ffffff"]),
              slider("Thickness", "lineThickness", 1, 0.5, 5, TENTH),
              choice("Position", "linePosition", "Center", ["Bottom", "Center", "Top"])
            ),
            card(
              "FOV Arrows",
              toggle("Enable", "arrows", false, [LILAC]),
              toggle("Outline", "arrowsOutline", true),
              toggle("Close Distance", "closeDistance", false, [ROBBER]),
              only(ON("closeDistance"), slider("Close Distance (m)", "closeRange", 10, 1, 500, METERS))
            ),
            card(
              "Weapon",
              toggle("Recoil Reducer", "recoil"),
              only(ON("recoil"), slider("Reduce Strength", "recoilStrength", 1, 0, 2.5, HUNDREDTH))
            ),
          ],
        ],
      },
    ],
  },
  {
    group: "General",
    name: "Visuals",
    icon: Eye,
    tabs: [
      {
        name: "ESP",
        icon: Eye,
        columns: [
          [
            card(
              "Rendering",
              toggle("Enabled", "esp", true),
              toggle("Box", "box", true, [PURPLE]),
              toggle("Fill Box", "boxFill", true, [PURPLE]),
              slider("Box Width", "boxWidth", 2, 2, 15, { unit: " px" }),
              slider("Box Outlines", "boxOutlines", 1.5, 0, 5, TENTH),
              slider("Box Thickness", "boxThickness", 1.5, 0.5, 3, TENTH),
              choice("Box Type", "boxType", "2D", ["2D", "Corner"]),
              slider("Render Distance", "espDistance", 250, 0, 250, METERS)
            ),
            card(
              "Filters",
              toggle("Show Police", "showPolice", true),
              toggle("Show Robbers", "showRobbers", true),
              toggle("Show Civilians", "showCivilians", true)
            ),
          ],
          [
            card(
              "Other Visuals",
              toggle("Name", "name", true, [PURPLE]),
              toggle("Distance", "distance", true, ["#ffffff"]),
              toggle("Weapon", "weapon", true, [PURPLE]),
              toggle("Show ADS", "ads", false, ["#ffc73c"]),
              toggle("Armor", "armor", true, ["#ffffff"]),
              toggle("Crouch", "crouch", true, ["#ffffff"]),
              toggle("Clan Tag", "clanTag", false, ["#adadad"]),
              toggle("Vehicle State", "vehicleState", true, ["#e0e0e0"]),
              toggle("Role", "role", true, [POLICE, ROBBER, CIVILIAN]),
              toggle("Show Self", "showSelf"),
              toggle("Show Dead", "showDead"),
              toggle("Self Velocity", "velocity", false, ["#ccf2ff"]),
              toggle("Text Outlines", "textOutline", true),
              slider("Text Size", "textSize", 1, 0.7, 1.3, TENTH),
              choice("Weapon Display", "weaponDisplay", "Text", ["Text", "Image"]),
              only(
                (values) => values.weaponDisplay === "Image",
                toggle("Outline", "weaponOutline", true),
                toggle("Static weapons color", "weaponStatic", false, ["#ffffff"])
              )
            ),
            card(
              "Global Colors",
              toggle("Robber", "globalRobber", false, [ROBBER]),
              toggle("Police", "globalPolice", false, [POLICE]),
              toggle("Civilian", "globalCivilian", false, [CIVILIAN])
            ),
          ],
        ],
      },
      {
        name: "Radar",
        icon: MapIcon,
        columns: [
          [
            card(
              "Radar Configuration",
              toggle("Enabled", "radar"),
              toggle("Show Distance", "radarDistance", true),
              toggle("Show Dead", "radarDead"),
              choice("Shape", "radarShape", "Square", ["Square", "Circle"])
            ),
            card("Radar Role Filter", ROLE_FILTER("radar", POLICE, "#ff4444", "#808080")),
          ],
          [
            card("Radar Sliders", slider("Range", "radarRange", 250, 10, 500, METERS), slider("Size", "radarSize", 200, 100, 500)),
            card(
              "Radar Position",
              slider("Position X", "radarX", 20, 0, 3000, { unit: "px" }),
              slider("Position Y", "radarY", 200, 0, 2000, { unit: "px" })
            ),
          ],
        ],
      },
      {
        name: "Warnings",
        icon: TriangleAlert,
        columns: [
          [
            card(
              "Warnings",
              toggle("Enabled", "warnings", true, [], { keyId: "warnKey" }),
              toggle("Always Display", "warnAlways"),
              toggle("Text Outlines", "warnOutline", true)
            ),
            card(
              "Position",
              slider("Position X", "warnX", -1, -1, 3840, { format: (value) => (value < 0 ? "Auto" : `${value} px`) }),
              slider("Position Y", "warnY", 72, 0, 2160, { unit: " px" }),
              slider("Text Size", "warnSize", 1, 0.5, 2, { ...HUNDREDTH, unit: "x" })
            ),
          ],
          [
            card(
              "Roles",
              warning("Police", "warnPolice", "#6392ff"),
              warning("Robbers", "warnRobbers", "#ff4444"),
              warning("Civilian", "warnCivilian", "#808080")
            ),
          ],
        ],
      },
      {
        name: "Lobby and Team",
        icon: Users,
        wide: true,
        notice: "Showing nearest players within 25m. Team players are ignored.",
        columns: [
          [
            // Made-up players
            card(
              "Nearest Players",
              toggle("Player 1  |  robber  |  6m", "near1", false, [ROBBER]),
              toggle("Player 2  |  robber  |  9m", "near2", true, [ROBBER]),
              toggle("Player 3  |  police  |  14m", "near3", false, [POLICE]),
              toggle("Player 4  |  civilian  |  21m", "near4", false, [CIVILIAN])
            ),
          ],
        ],
      },
    ],
  },
  {
    group: "World",
    name: "World",
    icon: Globe,
    tabs: [
      {
        name: "Vehicles",
        icon: Car,
        columns: [
          [
            card(
              "Vehicles",
              toggle("Vehicle Marks", "vehicles", false, [YELLOW]),
              slider("Render Distance", "espDistance", 250, 0, 250, METERS),
              choice("Vehicle Display", "vehicleDisplay", "Text", ["Text", "Image"]),
              only((values) => values.vehicleDisplay === "Image", toggle("Outline", "vehicleOutline", true)),
              toggle("Ignore Empty", "vehicleEmpty"),
              toggle("Hide Player(s) ESP in Vehicle", "vehicleHide")
            ),
            card(
              "Vehicle Data",
              toggle("Show Distance", "vehicleDistance", true, [YELLOW]),
              toggle("Self Speed", "selfSpeed"),
              toggle("Player Speed", "playerSpeed"),
              toggle("Vehicle Player Count", "playerCount"),
              only(
                ON("playerCount"),
                toggle("Vehicle Role Count", "roleCount"),
                ...only(ON("roleCount"), toggle("Use Role Colors", "roleColors"))
              )
            ),
            card(
              "Vehicle Filters",
              toggle("Show Normal Vehicles", "normalVehicles", true),
              toggle("Show Police Vehicles", "policeVehicles", true)
            ),
          ],
          [card("Vehicle Filter", own(VehicleFilter))],
        ],
      },
      {
        name: "World",
        icon: Globe,
        columns: [
          [
            card(
              "Loot",
              toggle("Loose Loot", "loot"),
              toggle("Loot Nodes", "lootNodes"),
              toggle("Containers", "containers"),
              toggle("Doors", "doors"),
              toggle("Dropped Loot", "droppedLoot"),
              toggle("Vehicle Loot", "vehicleLoot"),
              toggle("Loot Value", "lootValue"),
              slider("Max Distance", "lootDistance", 0, 0, 2000, METERS)
            ),
            card(
              "World Colors",
              tint("Loose Loot", "lootTint", "#ebebeb"),
              tint("Loot Node", "lootNodeTint", "#c99bff"),
              tint("Container", "containerTint", "#ffbe5c"),
              tint("Door", "doorTint", "#c8c8c8"),
              tint("Dropped Loot", "droppedLootTint", "#6fe891"),
              tint("Vehicle Loot", "vehicleLootTint", "#69b2ff"),
              tint("Vehicle", colorId("vehicles", 0), YELLOW),
              tint("Vehicle Chams", "vehicleChamsTint", YELLOW),
              tint("Player Chams", "playerChamsTint", ROBBER)
            ),
          ],
          [
            card(
              "Rarity Filters",
              ["None", "Common", "Uncommon", "Rare", "Epic", "Legendary", "Exotic"].map((name) => toggle(name, `rarity${name}`))
            ),
            card(
              "Rarity Colors",
              tint("Common", "commonTint", "#e6e6e6"),
              tint("Uncommon", "uncommonTint", "#6fe891"),
              tint("Rare", "rareTint", "#69b2ff"),
              tint("Epic", "epicTint", "#d39bff"),
              tint("Legendary", "legendaryTint", "#ffbe5c"),
              tint("Exotic", "exoticTint", "#ff7195")
            ),
          ],
        ],
      },
    ],
  },
  {
    group: "Settings",
    name: "Misc",
    icon: Ellipsis,
    tabs: [
      {
        name: "General",
        icon: Ellipsis,
        columns: [
          [
            card(
              "Miscellaneous",
              toggle("VSync", "vsync", true),
              toggle("Stream Proof", "streamProof"),
              toggle("Performance Mode", "performance"),
              toggle("Connection Status", "connection", true)
            ),
            card("Subscription", own(Subscription)),
          ],
          [
            card("Other", own(MenuKey), own(Lines, { lines: ["Overlay: 1920x1080", "Driver: demo (randomized)"] }), own(Unload)),
            card(
              "Crosshair Customization",
              toggle("Enable", "crosshair", false, ["#ffffff"]),
              choice("Type", "crosshairType", "Cross", ["Cross", "Dot", "Circle", "Cross + Dot"]),
              slider("Thickness", "crosshairWidth", 1.5, 0.5, 5, TENTH),
              slider("Length", "crosshairLength", 8, 1, 30),
              slider("Gap", "crosshairGap", 4, 0, 20),
              toggle("Outline", "crosshairOutline", true, ["#000000"]),
              toggle("Dot", "crosshairDot", false, ["#ffffff"]),
              only(ON("crosshairDot"), slider("Dot Size", "crosshairDotSize", 2, 0.5, 8, TENTH)),
              toggle("T-Shape", "crosshairT")
            ),
          ],
        ],
      },
      {
        name: "Traces",
        icon: Route,
        columns: [
          [
            card(
              "Shooting Traces",
              toggle("Shot Trace", "shot", false, ["#ff912b"]),
              only(
                ON("shot"),
                toggle("Show Self-shoots", "shotSelf"),
                toggle("Ignore Other", "shotIgnore"),
                slider("Trace Duration", "shotTime", 1500, 200, 4000, { unit: " ms" }),
                slider("Trace Length", "shotLength", 100, 5, 500, METERS),
                slider("Trace Thickness", "shotThickness", 1.6, 0.5, 5, { ...TENTH, unit: " px" }),
                toggle("Rainbow Mode", "shotRainbow"),
                toggle("Shooting Weapon Name", "shotWeapon", true),
                ...only(ON("shotWeapon"), choice("Shooting Weapon Display", "shotDisplay", "Text", ["Text", "Icon"]))
              )
            ),
          ],
          [
            card(
              "Walking Traces",
              toggle("Walking Trace", "walk", false, ["#92d1ff"]),
              only(
                ON("walk"),
                toggle("Show Self Walking", "walkSelf"),
                toggle("Ignore Other", "walkIgnore"),
                slider("Walk Duration", "walkTime", 5000, 500, 15000, { unit: " ms" }),
                slider("Walk Thickness", "walkThickness", 1.4, 0.5, 5, { ...TENTH, unit: " px" })
              )
            ),
          ],
        ],
      },
    ],
  },
  {
    group: "Settings",
    name: "Configs",
    icon: Folder,
    tabs: [
      {
        name: "Configuration",
        icon: Settings,
        columns: [[card("Config Actions", own(ConfigActions))], [card("Config List", own(ConfigList))]],
      },
    ],
  },
];

const SNOW = "#ffffff";
const IRIS = "#9d9dff";
const SAND = "#cfcf75";
const PIXELS = { unit: "px" };

const ARC_RAIDERS_PAGES = [
  {
    group: "General",
    name: "Aimbot",
    icon: ArrowIcon,
    tabs: [
      {
        name: "General",
        icon: ArrowIcon,
        columns: [
          [
            card(
              "Aimbot Configuration",
              toggle("Enable Aimbot", "aimbot", true, [], { keyId: "aimKey" }),
              slider("FOV", "fovSize", 175, 10, 600),
              slider("Smoothing", "smoothness", 5, 0, 30, TENTH),
              toggle("Show FOV", "showFov", true, [SNOW]),
              toggle("Fill FOV", "fillFov", false, [IRIS]),
              toggle("Stick to Target", "stick", true),
              choice("Target Bone", "target", "Head", ["Head", "Neck", "Chest", "Pelvis", "Closest"]),
              choice("Aim Priority", "priority", "Distance + Crosshair", ["Distance", "Crosshair", "Distance + Crosshair"]),
              slider("Max Distance", "maxDistance", 200, 10, 1000, METERS)
            ),
          ],
          [
            card(
              "ARCs",
              toggle("Aimbot at ARCs", "arcAimbot", true, [], { keyId: "arcKey" }),
              toggle("Target Line", "arcLine", true, [SAND]),
              slider("Line Thickness", "arcLineThickness", 1.5, 0.5, 6, TENTH),
              slider("Max Distance", "arcDistance", 150, 10, 1000, METERS)
            ),
            card("Target Line", toggle("Target Line", "line", true, [SNOW]), slider("Thickness", "lineThickness", 1.5, 0.5, 6, TENTH)),
            card(
              "Indicators",
              toggle("FOV Arrows", "arrows", true, [SNOW]),
              toggle("Close Range Warning", "closeWarning", true, [IRIS]),
              slider("Close Range Distance", "closeRange", 40, 1, 100, METERS)
            ),
          ],
        ],
      },
    ],
  },
  {
    group: "General",
    name: "Visuals",
    icon: Eye,
    tabs: [
      {
        name: "ESP",
        icon: Eye,
        columns: [
          [
            card(
              "ESP Style",
              toggle("Box", "box", false, ["#8c8cff"]),
              only(ON("box"), toggle("Fill", "boxFill", false, ["#00ff78"])),
              toggle("Skeleton", "skeleton", true, [SNOW]),
              toggle("Box Outline", "boxOutline", true),
              toggle("Skeleton Outline", "skeletonOutline", true),
              slider("Box Thickness", "boxThickness", 2, 0.5, 5, TENTH),
              slider("Skeleton Thickness", "skeletonThickness", 2, 0.5, 5, TENTH),
              slider("Box Width Scale", "boxWidth", 1.25, 0.5, 2, HUNDREDTH),
              slider("ESP Render Distance", "espDistance", 350, 10, 1000, METERS)
            ),
            card(
              "Display Options",
              choice("Box Type", "boxType", "Corner", ["2D", "Corner"]),
              choice("Skeleton Type", "skeletonType", "Normal", ["Normal"])
            ),
          ],
          [
            card(
              "Main Configuration",
              toggle("Name", "name", true, [SNOW]),
              toggle("Distance", "distance", true, [SNOW]),
              toggle("Held Item", "heldItem", true, [SNOW]),
              toggle("Show ARCs", "showArcs", true, [SAND])
            ),
            card(
              "HP Configuration",
              only((values) => !values.hpSummary, toggle("Health", "health", true), toggle("Shield", "shield", true)),
              toggle("Summarize both", "hpSummary", false, [SNOW]),
              choice("HP Type", "hpType", "Bars", ["Bars", "Text"])
            ),
            card("Filters", toggle("Ignore Team", "ignoreTeam", true)),
          ],
        ],
      },
      {
        name: "Radar",
        icon: Compass,
        columns: [
          [
            card(
              "Radar Configuration",
              toggle("Enabled", "radar", true),
              toggle("Show Distance", "radarDistance", true),
              toggle("Show Players", "radarPlayers", true, [IRIS]),
              toggle("Show ARCs", "radarArcs", true, ["#cece74"]),
              toggle("Show FOV", "radarFov", true, ["#b8b8ff"]),
              choice("Shape", "radarShape", "Circle", ["Square", "Circle"])
            ),
          ],
          [
            card("Radar Sliders", slider("Range", "radarRange", 350, 1, 1000, METERS), slider("Size", "radarSize", 250, 100, 500)),
            card("Radar Position", slider("Position X", "radarX", 25, 0, 1500, PIXELS), slider("Position Y", "radarY", 75, 0, 1200, PIXELS)),
          ],
        ],
      },
    ],
  },
  {
    group: "Other",
    name: "World",
    icon: Globe,
    tabs: [
      {
        name: "Main",
        icon: Ellipsis,
        columns: [
          [
            card(
              "World",
              toggle("Enable World", "world", true),
              toggle("Dropped Items", "droppedItems", false, [SNOW]),
              toggle("Raider Stock", "raiderStock", true, [SNOW]),
              toggle("Show Dead Players", "deadPlayers", true, ["#00ff85"]),
              slider("World Distance", "worldDistance", 250, 10, 1000, METERS)
            ),
          ],
          [],
        ],
      },
    ],
  },
  {
    group: "Settings",
    name: "Misc",
    icon: Ellipsis,
    tabs: [
      {
        name: "Settings",
        icon: Ellipsis,
        columns: [
          [
            card(
              "Misc",
              toggle("VSync", "vsync", true),
              toggle("Performance Mode", "performance", true),
              toggle("Overlay Information", "overlayInfo", true),
              toggle("Text Outline", "textOutline", true),
              slider("Font Size", "fontSize", 15, 10, 32)
            ),
          ],
          [
            card(
              "Crosshair",
              toggle("Enabled", "crosshair", true, [IRIS]),
              toggle("Outline", "crosshairOutline", true),
              choice("Type", "crosshairType", "Cross", ["Cross", "Dot", "Circle", "Cross + Dot"]),
              slider("Size", "crosshairLength", 4, 2, 30),
              slider("Thickness", "crosshairWidth", 1.5, 0.5, 5, TENTH),
              slider("Gap", "crosshairGap", 2, 0, 20)
            ),
          ],
        ],
      },
    ],
  },
  {
    group: "Settings",
    name: "Configs",
    icon: Folder,
    tabs: [
      {
        name: "Config",
        icon: Folder,
        columns: [[card("Config Actions", own(ConfigActions))], [card("Config List", own(ConfigList))]],
      },
    ],
  },
];

/** The values a menu starts with, by option. */
function collectStart(pages, extra) {
  const start = { ...extra };
  for (const item of pages.flatMap(({ tabs }) => tabs.flatMap(({ columns }) => columns.flat().flatMap(({ items }) => items)))) {
    if (item.type === "own") continue;
    start[item.id] = item.start;
    item.colors?.forEach((color, index) => {
      start[colorId(item.id, index)] = color;
    });
  }
  return start;
}

const weaponStart = Object.fromEntries(
  WEAPONS.flatMap((name) => [[`${name}Smoothness`, 3], [`${name}Fov`, 100], [`${name}Bone`, "Closest"]])
);

// `film`: a link, and a short piece of it that lives on our site and plays when the link does not work.
// The first one is shown first.
export const GAMES = [
  {
    id: "arc-raiders",
    name: "Arc Raiders",
    icon: "/images/guide-icons/arc-raiders.png",
    build: "Steam SDK:27291732 December 15 2026",
    film: { src: ARC_RAIDERS_SHOWCASE_URL, spare: "/images/video/arc-raiders-loop.webm", poster: "/images/video/arc-raiders-loop.webp" },
    fovUnit: 0.669, // measured in the film
    pages: ARC_RAIDERS_PAGES,
    start: collectStart(ARC_RAIDERS_PAGES, { aimKey: "M5", arcKey: "M4" }),
  },
  {
    id: "fortnite",
    name: "Fortnite",
    icon: "/images/guide-icons/fortnite.png",
    build: "++Fortnite+Release-44.00CL-61084164",
    film: { src: FORTNITE_SHOWCASE_URL, spare: "/images/video/fortnite-loop.webm", poster: "/images/video/fortnite-loop.webp" },
    pages: FORTNITE_PAGES,
    start: collectStart(FORTNITE_PAGES, { aimKey: "M5", menuKey: "INS", weaponConfig: false, weaponPicked: WEAPONS[0], ...weaponStart }),
  },
  {
    id: "call-of-duty",
    name: "Call of Duty",
    icon: "/images/guide-icons/call-of-duty.png",
    build: "steam timestamp 0x6B0296AE (SDK26884249)",
    pages: CALL_OF_DUTY_PAGES,
    start: collectStart(CALL_OF_DUTY_PAGES, { aimKey: "M5", menuKey: "INS", lobbyData: false }),
  },
  {
    id: "rob-run",
    name: "Rob Run",
    icon: "/images/guide-icons/rob-run.png",
    picture: "/images/video/rob-run.webp",
    fovUnit: 10.8, // one degree, in thousandths of the width of the picture
    pages: ROB_RUN_PAGES,
    start: collectStart(ROB_RUN_PAGES, { aimKey: "M5", warnKey: "None", menuKey: "INS", ...vehicleStart }),
  },
];
