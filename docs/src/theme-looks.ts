import type { CreateThemeOptions } from "carbon-components-svelte/src/Theme/create-theme.js";
import type { CarbonTheme } from "carbon-components-svelte/tokens";

type Font = {
  text: string;
  /** None for the font that Carbon has already. */
  family: string | undefined;
  /** Weights in `public/assets/theme-fonts/`: an app has to load it. */
  files?: Record<string, string>;
};

export const fonts = {
  sans: { text: "IBM Plex Sans", family: undefined },
  serif: { text: "IBM Plex Serif", family: "'IBM Plex Serif', serif" },
  system: { text: "System", family: "system-ui, sans-serif" },
  verdana: { text: "Verdana", family: "Verdana, sans-serif" },
  georgia: { text: "Georgia", family: "Georgia, serif" },
  b612: {
    text: "B612",
    family: "B612",
    files: { 400: "b612-400", 700: "b612-700" },
  },
  barlow: {
    text: "Barlow Semi Condensed",
    family: "Barlow Semi Condensed",
    files: {
      400: "barlow-semi-condensed-400",
      600: "barlow-semi-condensed-600",
    },
  },
  barlowCondensed: {
    text: "Barlow Condensed",
    family: "Barlow Condensed",
    files: { 400: "barlow-condensed-400", 600: "barlow-condensed-600" },
  },
  chakra: {
    text: "Chakra Petch",
    family: "Chakra Petch",
    files: { 400: "chakra-petch-400", 600: "chakra-petch-600" },
  },
  figtree: {
    text: "Figtree",
    family: "Figtree",
    files: { "400 600": "figtree" },
  },
  hanken: {
    text: "Hanken Grotesk",
    family: "Hanken Grotesk",
    files: { "400 600": "hanken-grotesk" },
  },
  oxanium: {
    text: "Oxanium",
    family: "Oxanium",
    files: { "400 600": "oxanium" },
  },
  saira: {
    text: "Saira Semi Condensed",
    family: "Saira Semi Condensed",
    files: { 400: "saira-semi-condensed-400", 600: "saira-semi-condensed-600" },
  },
  shareTech: {
    text: "Share Tech",
    family: "Share Tech",
    files: { 400: "share-tech-400" },
  },
} satisfies Record<string, Font>;

export type FontKey = keyof typeof fonts;

/** Lets the page use the fonts. A browser loads one once a text has it. */
export function addFonts() {
  for (const { family, files } of Object.values<Font>(fonts)) {
    for (const [weight, file] of Object.entries(files ?? {})) {
      document.fonts.add(
        new FontFace(
          String(family),
          `url(/assets/theme-fonts/${file}.woff2) format("woff2")`,
          { weight, display: "swap" },
        ),
      );
    }
  }
}

export type Look = {
  name: string;
  theme: CarbonTheme;
  brand: string;
  neutral: string;
  mark: string;
  font?: FontKey;
  heading?: FontKey;
  options: Omit<CreateThemeOptions, "theme" | "brand" | "neutral" | "mark">;
  /** The options in a dark theme, when they differ. */
  dark?: Look["options"];
};

/** The words and sizes that Tactile has in light and dark. */
const tactile = {
  corners: {
    control: 12,
    container: 16,
    overlay: 16,
    small: 10,
    mark: 5,
    tag: 6,
    switcher: 9,
    notification: 12,
    groove: 4,
    shape: "squircle",
  },
  buttons: "centered",
  tabs: "fill",
  tags: {
    edge: "inset 0 0 0 1px color-mix(in srgb, currentcolor 22%, transparent)",
  },
} satisfies Look["options"];

const tactileButton = {
  fill: "linear-gradient(180deg, #206cfe 0%, #0f62fe 100%)",
  edge: "#0b52d6",
  shadow:
    "inset 0 1px 0 #ffffff60, inset 0 -1px 0 #00000026, 0 1px 2px #00000046",
};

const tactileWell =
  "inset 0 1px 2px rgb(20 28 40 / 0.208), inset 0 0 1px rgb(20 28 40 / 0.16)";

const tactileKnob =
  "0 1px 2px rgb(0 0 0 / 0.56), inset 0 -1px 0 rgb(0 0 0 / 0.128)";

const tactileRaised =
  "inset 0 1px 0 rgb(255 255 255 / 0.4), 0 1px 1px rgb(20 28 40 / 0.288)";

/** Whole themes, with values that no single word stands for. */
export const looks = {
  bakery: {
    name: "Bakery",
    theme: "white",
    brand: "#c2412d",
    neutral: "#8a7a6a",
    mark: "#a83422",
    font: "figtree",
    options: {
      corners: "round",
      depth: "raised",
      buttons: "icon-first",
      tabs: "fill",
      size: "roomy",
      motion: "soft",
      gap: 12,
      chart: {
        radius: 6,
      },
      font: {
        weight: 600,
      },
      tokens: {
        background: "#fbf7f1",
        layer: "#ffffff",
        "layer-01": "#ffffff",
        field: "#ffffff",
        "field-01": "#ffffff",
      },
    },
  },
  dawn: {
    name: "Dawn",
    theme: "white",
    brand: "#1f3a8f",
    neutral: "#5a6690",
    mark: "#2446ad",
    font: "hanken",
    options: {
      corners: {
        control: 10,
        container: 14,
        overlay: 12,
        small: 8,
        mark: 4,
      },
      size: {
        sizes: [24, 32, 40, 48, 64],
        pad: 16,
      },
      buttons: "centered",
      fields: "outlined",
      gap: 12,
      table: {
        edge: "0",
      },
      chart: {
        radius: 7,
        shadow: "0 2px 6px color-mix(in srgb, currentcolor 35%, transparent)",
        sheen: "linear-gradient(90deg, #ffffff24 0%, #ffffff00 100%)",
      },
      surfaces: {
        page: "linear-gradient(180deg, #1b2c6b 0%, #3f66b8 24%, #86aee2 46%, #cfdfee 62%, #fbe6cd 80%, #ffbd80 100%)",
        bar: {
          fill: "#1b2c6b",
          edge: "#ffffff24",
        },
        panel: {
          fill: "#ffffff",
          edge: "0",
          shadow: "0 1px 2px #141d4214, 0 10px 28px -8px #141d4247",
        },
        selected: {
          fill: "#fff8ef",
          edge: "2px solid #ffb066",
          shadow: "0 12px 32px -8px #ffb06699",
        },
        "button-secondary": {
          fill: "#dde7f8",
          edge: "0",
          text: "#1f3a8f",
        },
        "button-primary": {
          fill: "#1f3a8f",
          edge: "0",
          shadow: "0 8px 20px -8px #141d428c",
        },
      },
      tags: {
        red: {
          fill: "#fde2dc",
          text: "#8f1d16",
        },
        blue: {
          fill: "#dde7f8",
          text: "#1f3a8f",
        },
        green: {
          fill: "#dcefe2",
          text: "#1b5233",
        },
        gray: {
          fill: "#e6e9f1",
          text: "#3b4468",
        },
      },
      switcher: {
        selected: "#1f3a8f",
        text: "#ffffff",
        line: "#b9c5de",
      },
      font: {
        weight: 600,
      },
      tokens: {
        layer: "#f1f5fc",
        "layer-01": "#f1f5fc",
        "layer-hover": "#e6edf9",
        "layer-selected": "#dde7f8",
        field: "#ffffff",
        "field-01": "#ffffff",
        "field-hover": "#f1f5fc",
        "border-subtle": "#d7dfee",
        "border-subtle-selected": "#d3d9e6",
        "border-strong": "#7682a3",
        "text-primary": "#141d42",
        "text-secondary": "#4b567c",
        "text-helper": "#56618a",
        "text-placeholder": "#5f6a91",
        "--ccs-header-text": "#ffffff",
        "--ccs-header-text-quiet": "#cfdaf5",
        "--ccs-header-mark": "#ffc48a",
        "--ccs-header-line": "#ffffff38",
        "--ccs-header-hover": "#ffffff1a",
        "--ccs-header-focus": "#ffffff",
        "--ccs-panel-color": "#ffffff",
        "--ccs-panel-lift": "#1f3a8f14",
        "--ccs-button-lift": "#6f93e63d",
        "--ccs-button-primary-shadow-active": "inset 0 2px 5px #0a1440cc",
        "--ccs-button-secondary-shadow-active": "inset 0 2px 4px #1f3a8f59",
      },
    },
  },
  workshop: {
    name: "Workshop",
    theme: "white",
    brand: "#f2b705",
    neutral: "#7c7d72",
    mark: "#17594a",
    font: "barlow",
    heading: "barlowCondensed",
    options: {
      corners: {
        control: 6,
        container: 5,
        overlay: 5,
        small: 4,
        mark: 2,
      },
      size: {
        sizes: [24, 32, 40, 48, 64],
        pad: 16,
      },
      buttons: "centered",
      choices: "brand",
      fields: "outlined",
      gap: 10,
      chart: {
        radius: 2,
        edge: "color-mix(in srgb, currentcolor 70%, #000000)",
        shadow: "inset 0 1px 0 #ffffff80",
        sheen: "linear-gradient(180deg, #ffffff40 0%, #ffffff00 100%)",
      },
      surfaces: {
        page: "linear-gradient(90deg, #a9afab 0%, #bbc1bd 26%, #aab0ac 52%, #c0c5c1 78%, #abb1ad 100%)",
        bar: {
          fill: "linear-gradient(180deg, #1f6a59 0%, #17594a 50%, #134c3f 100%)",
          edge: "#f7edd3",
        },
        panel: {
          fill: "linear-gradient(180deg, #f6f7f5 0%, #e9ece9 100%)",
          edge: "#8b928d",
          shadow:
            "inset 0 1px 0 #ffffff, inset 0 -1px 0 #c4c9c5, 0 1px 2px #00000040",
        },
        selected: {
          fill: "linear-gradient(168deg, #2a7a67 0%, #1b6353 34%, #17594a 35%, #134c3f 100%)",
          edge: "#0f3d32",
          shadow:
            "inset 0 0 0 4px #17594a, inset 0 0 0 6px #f7edd3, 0 2px 4px #00000059",
          text: "#fff8e6",
        },
        "button-primary": {
          fill: "linear-gradient(168deg, #ffd34a 0%, #f7c21c 34%, #f2b705 35%, #e5ab00 100%)",
          edge: "#171b19",
          shadow:
            "inset 0 0 0 3px #f2b705, inset 0 0 0 4px #171b19, 0 2px 4px #00000059",
        },
        "button-secondary": {
          fill: "linear-gradient(180deg, #fdf7e7 0%, #f4e9cc 100%)",
          edge: "#171b19",
          shadow:
            "inset 0 0 0 3px #f9f1da, inset 0 0 0 4px #171b19, 0 2px 4px #00000059",
          text: "#171b19",
        },
      },
      tags: {
        red: {
          fill: "#bf2318",
          text: "#fff8e6",
        },
        blue: {
          fill: "#cfdcf0",
          text: "#0b3a8c",
        },
        green: {
          fill: "#cfe5d6",
          text: "#0f4034",
        },
        gray: {
          fill: "#d2d6d2",
          text: "#2f3532",
        },
      },
      switcher: {
        selected: "#17594a",
        text: "#fff8e6",
        line: "#8b928d",
      },
      font: {
        weight: 600,
      },
      tokens: {
        background: "#f0f2ef",
        layer: "#e4e7e4",
        "layer-01": "#e4e7e4",
        "layer-hover": "#d5d9d5",
        "layer-selected": "#cdd6d1",
        field: "#fbfcfa",
        "field-01": "#fbfcfa",
        "field-hover": "#ffffff",
        "border-subtle": "#bcc1bc",
        "border-strong": "#6d746f",
        "text-primary": "#171b19",
        "text-secondary": "#3f4643",
        "text-helper": "#464d4a",
        "text-placeholder": "#525955",
        "text-error": "#a3180f",
        focus: "#0b3a8c",
        "button-primary-text": "#171b19",
        "button-primary-hover": "#ffd34a",
        "--ccs-header-text": "#fff8e6",
        "--ccs-header-text-quiet": "#e6e6d2",
        "--ccs-header-mark": "#f2b705",
        "--ccs-header-line": "#f7edd366",
        "--ccs-header-hover": "#ffffff1f",
        "--ccs-header-focus": "#ffffff",
        "--ccs-panel-color": "#f0f2ef",
        "--ccs-table-row": "transparent",
        "--ccs-panel-lift": "#0000000f",
        "--ccs-button-lift": "#b86e0033",
        "--ccs-button-primary-shadow-active":
          "inset 0 4px 4px #000000a6, inset 0 0 0 3px #f2b705, inset 0 0 0 4px #171b19",
        "--ccs-button-secondary-shadow-active":
          "inset 0 4px 4px #00000073, inset 0 0 0 3px #f9f1da, inset 0 0 0 4px #171b19",
      },
    },
  },
  night: {
    name: "Night city",
    theme: "g100",
    brand: "#e6f53c",
    neutral: "#5d8a96",
    mark: "#4ff0ff",
    font: "saira",
    heading: "chakra",
    options: {
      corners: {
        control: 8,
        container: "0 14px 0 0",
        button: "0 12px",
        overlay: 0,
        small: 0,
        shape: "bevel",
      },
      gap: 8,
      buttons: "centered",
      choices: "brand",
      fields: "outlined",
      chart: {
        radius: "0 6px 0 0",
        edge: "color-mix(in srgb, currentcolor 50%, #ffffff)",
        shadow: "0 0 12px color-mix(in srgb, currentcolor 35%, transparent)",
        sheen: "linear-gradient(180deg, #00000000 0%, #00000052 100%)",
      },
      surfaces: {
        page: "radial-gradient(120% 90% at 62% 0%, #0b1c24 0%, #05090c 62%)",
        bar: {
          fill: "#05090c",
          edge: "#1c3a44",
        },
        panel: {
          fill: "linear-gradient(180deg, #0b181e 0%, #070f13 100%)",
          edge: "#1f424d",
        },
        selected: {
          fill: "linear-gradient(180deg, #2b2f0c 0%, #12170c 100%)",
          edge: "#e6f53c",
          shadow: "0 0 18px #e6f53c33, inset 0 0 24px #e6f53c14",
        },
        "button-primary": {
          fill: "linear-gradient(180deg, #f0fc6a 0%, #dcec22 100%)",
          edge: "#f6ffa0",
          shadow: "0 0 24px #e6f53c59",
        },
        "button-secondary": {
          fill: "#0a1a20",
          edge: "#4ff0ff",
          text: "#c8faff",
        },
      },
      tags: {
        red: {
          fill: "#4a0d17",
          text: "#ffb3bb",
        },
        blue: {
          fill: "#0d3a42",
          text: "#a5f7ff",
        },
        green: {
          fill: "#0f3b2a",
          text: "#8df5c0",
        },
        gray: {
          fill: "#1c3038",
          text: "#cfe3e9",
        },
        edge: "inset 0 0 0 1px color-mix(in srgb, currentcolor 55%, transparent)",
      },
      switcher: {
        selected: "#4ff0ff",
        text: "#05090c",
        line: "#1f424d",
      },
      font: {
        weight: 600,
      },
      tokens: {
        background: "#05090c",
        layer: "#0a1419",
        "layer-01": "#0a1419",
        "layer-hover": "#10212a",
        "layer-selected": "#122a33",
        field: "#0a1419",
        "field-01": "#0a1419",
        "field-hover": "#10212a",
        "border-subtle": "#1c3a44",
        "border-subtle-selected": "#24454f",
        "border-strong": "#5b8996",
        "text-primary": "#eafcff",
        "text-secondary": "#a3c6cf",
        "text-helper": "#8fb3bd",
        "text-placeholder": "#8fb3bd",
        "text-error": "#ff7d8a",
        "support-error": "#ff4d5e",
        focus: "#ffffff",
        "button-primary-text": "#0a0d02",
        "button-primary-hover": "#f2fd72",
        "--ccs-radius-tag": "0 6px",
        "--ccs-header-mark": "#e6f53c",
        "--ccs-panel-color": "#081115",
        "--ccs-table-row": "transparent",
        "--ccs-panel-lift": "#4ff0ff1a",
        "--ccs-button-lift": "#a5f7ff33",
        "--ccs-button-primary-shadow-active": "inset 0 2px 6px #0a0d02b3",
        "--ccs-button-secondary-shadow-active": "inset 0 0 12px #4ff0ff80",
      },
    },
  },
  deck: {
    name: "Flight deck",
    theme: "g100",
    brand: "#3ddc84",
    neutral: "#808589",
    mark: "#5fd4ff",
    font: "b612",
    options: {
      corners: {
        control: 6,
        container: 7,
        overlay: 6,
        small: 4,
        mark: 2,
      },
      gap: 8,
      buttons: "centered",
      fields: "outlined",
      chart: {
        radius: 3,
        edge: "color-mix(in srgb, currentcolor 45%, #ffffff)",
        shadow: "0 0 10px color-mix(in srgb, currentcolor 45%, transparent)",
        sheen: "linear-gradient(180deg, #ffffff80 0%, #ffffff00 100%)",
      },
      surfaces: {
        page: "linear-gradient(90deg, #6a6f73 0%, #7d8286 22%, #6c7175 45%, #84898d 68%, #6b7074 100%)",
        bar: {
          fill: "linear-gradient(180deg, #5a5f63 0%, #43474a 100%)",
          edge: "#1d1f21",
          shadow: "inset 0 1px 0 #ffffff38",
        },
        panel: {
          fill: "linear-gradient(180deg, #14171a 0%, #0b0c0d 28%, #0b0c0d 100%)",
          edge: "#1a1c1e",
          shadow:
            "inset 0 2px 5px #000000, 0 1px 0 #ffffff40, 0 0 0 1px #2b2e30",
        },
        selected: {
          fill: "linear-gradient(180deg, #123021 0%, #0d2318 100%)",
          edge: "#3ddc84",
          shadow: "inset 0 2px 5px #000000b3, 0 0 14px #3ddc8440",
        },
        "button-primary": {
          fill: "linear-gradient(180deg, #86f5b4 0%, #3ddc84 42%, #25bd69 100%)",
          edge: "#0f5a30",
          shadow:
            "inset 0 1px 0 #ffffffb3, inset 0 -2px 0 #178a4b, 0 3px 0 #0d4726, 0 5px 8px #00000080",
        },
        "button-secondary": {
          fill: "linear-gradient(180deg, #575d61 0%, #4a4f53 46%, #3f4447 100%)",
          edge: "#26292b",
          shadow:
            "inset 0 1px 0 #ffffff5c, inset 0 -2px 0 #2a2d2f, 0 3px 0 #202325, 0 5px 8px #00000080",
          text: "#ffffff",
        },
      },
      tags: {
        red: {
          fill: "#3a0f08",
          text: "#ffb8a8",
        },
        blue: {
          fill: "#0e3444",
          text: "#b8ecff",
        },
        green: {
          fill: "#0f3a22",
          text: "#8ff5b8",
        },
        gray: {
          fill: "#2c3033",
          text: "#dfe3e6",
        },
        edge: "inset 0 0 0 1px color-mix(in srgb, currentcolor 55%, transparent)",
      },
      switcher: {
        selected: "#3ddc84",
        text: "#03170b",
        line: "#4a4f53",
      },
      font: {
        weight: 700,
      },
      tokens: {
        background: "#0b0c0d",
        layer: "#16181a",
        "layer-01": "#16181a",
        "layer-hover": "#1f2225",
        "layer-selected": "#24282b",
        field: "#0b0c0d",
        "field-01": "#0b0c0d",
        "field-hover": "#16181a",
        "border-subtle": "#2c3033",
        "border-subtle-selected": "#363d41",
        "border-strong": "#7d858b",
        "text-primary": "#f3f5f6",
        "text-secondary": "#c3c9cd",
        "text-helper": "#b3babf",
        "text-placeholder": "#b3babf",
        "text-error": "#ffb14a",
        "support-error": "#ff5a3c",
        focus: "#ffffff",
        "button-primary-text": "#03170b",
        "button-primary-hover": "#5be89b",
        "--ccs-radius-tag": "3px",
        "--ccs-header-text": "#ffffff",
        "--ccs-header-text-quiet": "#e3e7e9",
        "--ccs-header-mark": "#3ddc84",
        "--ccs-panel-color": "#0b0c0d",
        "--ccs-table-row": "transparent",
        "--ccs-panel-lift": "#ffffff14",
        "--ccs-button-lift": "#ffffff1f",
        "--ccs-button-primary-shadow-active": "inset 0 3px 5px #03170bb3",
        "--ccs-button-secondary-shadow-active": "inset 0 3px 5px #000000b3",
      },
    },
  },
  lock: {
    name: "Sea lock",
    theme: "white",
    brand: "#12151c",
    neutral: "#6b7280",
    mark: "#12151c",
    font: "oxanium",
    options: {
      corners: {
        control: 8,
        container: "14px 0",
        button: "14px 0",
        overlay: 0,
        tag: 5,
        shape: "bevel",
      },
      gap: 12,
      buttons: "centered",
      choices: "brand",
      depth: "flat",
      fields: "outlined",
      table: "open",
      surfaces: {
        panel: {
          fill: "#ffffff",
          edge: "1.5px solid #12151c",
        },
        selected: {
          fill: "#12151c",
          edge: "1.5px solid #12151c",
          text: "#ffffff",
        },
        "button-secondary": {
          fill: "#ffffff",
          edge: "1.5px solid #12151c",
          text: "#12151c",
        },
      },
      font: {
        weight: 500,
      },
      tokens: {
        layer: "#ffffff",
        "layer-01": "#ffffff",
        "layer-hover": "#f1f3f6",
        "layer-selected": "#e6e9ee",
        field: "#ffffff",
        "field-01": "#ffffff",
        "field-hover": "#f1f3f6",
        "border-subtle": "#d5d9e0",
        "border-strong": "#6b7280",
        "text-primary": "#12151c",
        "text-secondary": "#555c69",
        "text-helper": "#555c69",
        "button-primary-hover": "#363c49",
        "--ccs-table-row": "transparent",
        "--ccs-table-head": "transparent",
        "--ccs-panel-lift": "#6b72801f",
        "--ccs-button-lift": "#6b728026",
        "--ccs-button-primary-shadow-active": "inset 0 2px 4px #000000b3",
        "--ccs-button-secondary-shadow-active": "inset 0 2px 3px #12151c59",
      },
    },
  },
  freighter: {
    name: "Freighter",
    theme: "g100",
    brand: "#ffb648",
    neutral: "#a58a63",
    mark: "#ffb648",
    font: "shareTech",
    options: {
      buttons: "centered",
      choices: "brand",
      depth: "flat",
      gap: 12,
      fields: "outlined",
      table: {
        edge: "2px solid #b87a2c",
        line: "transparent",
      },
      surfaces: {
        panel: {
          fill: "transparent",
          edge: "2px solid #7d5019",
        },
        selected: {
          fill: "#6b4312",
          edge: "2px solid #ffe4b5",
          text: "#fff3dc",
        },
        "button-secondary": {
          fill: "transparent",
          edge: "2px solid #b87a2c",
          text: "#ffb648",
        },
      },
      tags: {
        red: {
          fill: "#ffe4b5",
          text: "#140a02",
        },
        blue: {
          fill: "#6b4312",
          text: "#fff3dc",
        },
        green: {
          fill: "#2e1907",
          text: "#ffb648",
        },
        gray: {
          fill: "#2e1907",
          text: "#dc9839",
        },
      },
      switcher: {
        selected: "#ffb648",
        text: "#140a02",
        line: "#7d5019",
      },
      font: {
        weight: 400,
      },
      tokens: {
        "button-danger-primary": "#b5401a",
        background: "#140a02",
        layer: "#1f1004",
        "layer-01": "#1f1004",
        "layer-hover": "#2e1907",
        "layer-selected": "#3a2009",
        field: "#140a02",
        "field-01": "#140a02",
        "field-hover": "#1f1004",
        "border-subtle": "#5a3510",
        "border-strong": "#b87a2c",
        "text-primary": "#ffb648",
        "text-secondary": "#dc9839",
        "text-helper": "#d18f35",
        "text-placeholder": "#d18f35",
        "text-error": "#ffe4b5",
        "support-error": "#ffe4b5",
        "support-warning": "#ffe4b5",
        "support-success": "#ffb648",
        "icon-primary": "#ffb648",
        "icon-secondary": "#b87a2c",
        focus: "#fff3dc",
        "button-primary-text": "#140a02",
        "button-primary-hover": "#ffc97a",
        "--ccs-focus-offset": "3px",
        "--ccs-table-row": "transparent",
        "--ccs-table-head": "transparent",
        "--ccs-panel-color": "#140a02",
        "--ccs-panel-lift": "#ffb6481a",
        "--ccs-button-lift": "#ffb6481f",
        "--ccs-button-primary-shadow-active": "inset 0 2px 5px #6b4312cc",
        "--ccs-button-secondary-shadow-active": "inset 0 0 10px #ffb64873",
      },
    },
  },
  control: {
    name: "Control room",
    theme: "g100",
    brand: "#3ddc84",
    neutral: "#808589",
    mark: "#5fd4ff",
    options: {
      font: { weight: 600 },
      depth: "flat",
      corners: { control: 3, small: 2 },
      size: { sizes: [24, 24, 36, 40, 48], pad: 12, header: 32, mark: 12 },
      table: { line: "transparent", pad: 8 },
      surfaces: {
        bar: { fill: "#45494d", edge: "0" },
        "button-primary": {
          fill: "linear-gradient(180deg, #5ce89b 0%, #36cf7a 100%)",
          edge: "#178048",
          shadow: "inset 0 1px 0 #ffffffa6, inset 0 -2px 0 #178048",
        },
        "button-secondary": {
          fill: "linear-gradient(180deg, #5e6468 0%, #4d5357 100%)",
          edge: "#292d30",
          shadow: "inset 0 1px 0 #ffffff59, inset 0 -2px 0 #292d30",
        },
      },
      tokens: {
        background: "#0c0d0e",
        layer: "#16181a",
        "layer-hover": "#1f2225",
        "layer-selected": "#24282b",
        field: "#0c0d0e",
        "field-hover": "#16181a",
        "border-subtle": "#26292c",
        "border-subtle-selected": "#3f474c",
        "border-strong": "#6f777d",
        "text-primary": "#f3f5f6",
        "text-secondary": "#b9c0c4",
        "text-helper": "#a4acb1",
        "text-error": "#ffb14a",
        "support-error": "#ff5a3c",
        focus: "#ffffff",
        "button-primary-text": "#03170b",
        "button-primary-hover": "#5be89b",
        "layer-selected-inverse": "#f3f5f6",
        "--ccs-header-text": "#ffffff",
        "--ccs-header-text-quiet": "#d5dadd",
        "--ccs-header-mark": "#ffffff",
        "--ccs-table-head": "#24282b",
        "--ccs-button-lift": "#ffffff1f",
        "--ccs-button-primary-shadow-active": "inset 0 2px 4px #03170bb3",
        "--ccs-button-secondary-shadow-active": "inset 0 2px 4px #000000b3",
      },
    },
  },
  tactile: {
    name: "Tactile",
    theme: "white",
    brand: "#0f62fe",
    neutral: "",
    mark: "",
    options: {
      ...tactile,
      fields: { kind: "outlined", shadow: tactileWell, focus: "#ffffff" },
      surfaces: {
        panel: {
          fill: "#ffffff",
          edge: "#dde0e4",
          shadow:
            "0 1px 2px rgb(20 28 40 / 0.105), 0 3px 8px -2px rgb(20 28 40 / 0.12)",
        },
        selected: {
          fill: "#f0f5ff",
          edge: "#0f62fe",
          shadow: "inset 0 0 0 1px #0f62fe",
        },
        "button-primary": tactileButton,
        "button-secondary": {
          fill: "linear-gradient(180deg, #ffffff 0%, #f4f5f7 100%)",
          edge: "#c3c8ce",
          shadow: "inset 0 -1px 0 #00000010, 0 1px 2px #00000026",
          text: "#161616",
        },
      },
      switcher: {
        selected: "#ffffff",
        shadow:
          "0 0 0 1px rgb(20 28 40 / 0.07), 0 1px 2px rgb(20 28 40 / 0.288)",
        tray: "#e9ecef",
        trayShadow: tactileWell,
      },
      choices: {
        color: "#0f62fe",
        shadow: tactileRaised,
        disabled: "#c3c8ce",
        offEdge: "#868b92",
        offFill: "#f2f4f6",
        offShadow: tactileWell,
        radioFill: "#0f62fe",
        radioDot: "#ffffff",
        toggleFill: "#868b92",
        toggleShadow: "inset 0 1px 2px rgb(0 0 0 / 0.448)",
        toggleKnobShadow: tactileKnob,
      },
      notifications: {
        edge: 0,
        line: 0.14,
        disc: "#ffffff",
        discShadow: "0 1px 2px rgb(20 28 40 / 0.14)",
      },
      progress: {
        fill: "#e3e6ea",
        shadow:
          "inset 0 1px 2px rgb(20 28 40 / 0.25), inset 0 0 1px rgb(20 28 40 / 0.192)",
        barShadow: "inset 0 1px 0 rgb(255 255 255 / 0.48)",
        track: 6,
        handle: {
          size: 20,
          fill: "linear-gradient(180deg, #ffffff, #f1f3f5)",
          shadow: "0 0 0 1px #868b92, 0 1px 3px rgb(20 28 40 / 0.48)",
        },
      },
      tokens: {
        background: "#ffffff",
        layer: "#ffffff",
        "layer-01": "#ffffff",
        "layer-selected": "#f0f5ff",
        "layer-selected-hover": "#e5eeff",
        "layer-selected-inverse": "#0f62fe",
        field: "#f2f4f6",
        "field-01": "#f2f4f6",
        "field-02": "#f2f4f6",
        "field-hover": "#eaedf0",
        "border-subtle": "#dde0e4",
        "button-secondary-hover": "#eceff2",
        "button-disabled": "#e9ecef",
        "--ccs-field-edge-color": "#868b92",
        "--ccs-focus-offset": "-1px",
        "--ccs-table-row": "transparent",
        "--ccs-table-head": "#f7f8fa",
        "--ccs-panel-lift": "#0000000a",
        "--ccs-button-lift": "#0000000a",
        "--ccs-button-primary-shadow-active":
          "inset 0 2px 3px #00000059, inset 0 -1px 0 #ffffff1f",
        "--ccs-button-secondary-shadow-active": "inset 0 2px 3px #0000002e",
      },
    },
    dark: {
      ...tactile,
      fields: {
        kind: "outlined",
        shadow: "inset 0 1px 2px #00000099",
        focus: "#0c0e10",
      },
      surfaces: {
        panel: {
          fill: "#292c30",
          edge: "#3a3e43",
          shadow:
            "inset 0 1px 0 rgb(255 255 255 / 0.09), 0 2px 6px rgb(0 0 0 / 0.525)",
        },
        selected: {
          fill: "#1d2a44",
          edge: "#78a9ff",
          shadow: "inset 0 0 0 1px #78a9ff",
        },
        "button-primary": tactileButton,
        "button-secondary": {
          fill: "linear-gradient(180deg, #363a3f 0%, #2e3135 100%)",
          edge: "#4a4f55",
          shadow: "inset 0 1px 0 #ffffff20, 0 1px 2px #0000009f",
          text: "#f4f4f4",
        },
      },
      switcher: {
        selected: "#3a3f45",
        shadow: "inset 0 1px 0 #ffffff1a, 0 1px 2px #00000099",
        tray: "#111315",
        trayShadow: "inset 0 1px 2px #000000b3, inset 0 0 0 1px #2c3035",
      },
      choices: {
        color: "#4589ff",
        shadow: tactileRaised,
        disabled: "#4a4f55",
        offEdge: "#737981",
        offFill: "#111315",
        offShadow: "inset 0 1px 2px #000000b3",
        radioFill: "#4589ff",
        radioDot: "#0b0d10",
        toggleFill: "#5b6168",
        toggleShadow: "inset 0 1px 2px rgb(0 0 0 / 0.448)",
        toggleKnobShadow: tactileKnob,
      },
      notifications: { edge: 0, line: 0.14, disc: "#00000040" },
      progress: {
        fill: "#0c0e10",
        shadow: "inset 0 1px 2px #000000b3",
        barShadow: "inset 0 1px 0 rgb(255 255 255 / 0.48)",
        track: 6,
        handle: {
          size: 20,
          fill: "linear-gradient(180deg, #e8eaec, #c6cace)",
          shadow: "0 0 0 1px #000000, 0 1px 3px rgb(20 28 40 / 0.48)",
        },
      },
      tokens: {
        background: "#1b1d20",
        layer: "#292c30",
        "layer-01": "#292c30",
        "layer-selected": "#1d2a44",
        "layer-selected-hover": "#23324f",
        "layer-selected-inverse": "#4589ff",
        field: "#111315",
        "field-01": "#111315",
        "field-02": "#111315",
        "field-hover": "#0c0e10",
        "border-subtle": "#3a3e43",
        "border-strong": "#737981",
        "button-tertiary": "#a6c8ff",
        "button-secondary-hover": "#3d4247",
        "button-disabled": "#2a2d31",
        "--ccs-field-edge-color": "#737981",
        "--ccs-focus-offset": "-1px",
        "--ccs-table-row": "transparent",
        "--ccs-table-head": "#212428",
        "--ccs-panel-lift": "#ffffff14",
        "--ccs-button-lift": "#00000033",
        "--ccs-button-primary-shadow-active":
          "inset 0 2px 3px #00000059, inset 0 -1px 0 #ffffff1f",
        "--ccs-button-secondary-shadow-active": "inset 0 2px 3px #00000099",
      },
    },
  },
} satisfies Record<string, Look>;

export type LookKey = keyof typeof looks;
