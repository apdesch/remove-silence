type ThemeColors = Readonly<{
  background: string;
  card: string;
  border: string;
  foreground: string;
  mutedForeground: string;
  muted: string;
  primary: string;
  primaryForeground: string;
  ring: string;
  wave: string;
  waveSilent: string;
  silence: string;
}>;
type Theme = Readonly<{
  id: string;
  label: string;
  light: ThemeColors;
  dark: ThemeColors;
}>;

const THEMES: readonly Theme[] = [
  {
    id: "default",
    label: "Default",
    light: {
      background: "#f8fafc",
      card: "#ffffff",
      border: "#e2e8f0",
      foreground: "#0f172a",
      mutedForeground: "#475569",
      muted: "#f1f5f9",
      primary: "#047857",
      primaryForeground: "#ffffff",
      ring: "#047857",
      wave: "#64748b",
      waveSilent: "#cbd5e1",
      silence: "#e11d48"
    },
    dark: {
      background: "#0a0a0a",
      card: "#171717",
      border: "#262626",
      foreground: "#f5f5f5",
      mutedForeground: "#a3a3a3",
      muted: "#262626",
      primary: "#047857",
      primaryForeground: "#ffffff",
      ring: "#34d399",
      wave: "#a3a3a3",
      waveSilent: "#404040",
      silence: "#fb7185"
    }
  },
  {
    id: "everforest",
    label: "Everforest",
    light: {
      background: "#efebd4",
      card: "#fdf6e3",
      border: "#e0dcc7",
      foreground: "#3c474d",
      mutedForeground: "#5c6a72",
      muted: "#f4f0d9",
      primary: "#8da101",
      primaryForeground: "#232a2e",
      ring: "#8da101",
      wave: "#3586b2",
      waveSilent: "#bdc3af",
      silence: "#d84447"
    },
    dark: {
      background: "#272e33",
      card: "#2d353b",
      border: "#475258",
      foreground: "#d3c6aa",
      mutedForeground: "#9da9a0",
      muted: "#3d484d",
      primary: "#a7c080",
      primaryForeground: "#2d353b",
      ring: "#a7c080",
      wave: "#7fbbb3",
      waveSilent: "#4f585e",
      silence: "#e67e80"
    }
  },
  {
    id: "gruvbox",
    label: "Gruvbox",
    light: {
      background: "#fbf1c7",
      card: "#f9f5d7",
      border: "#d5c4a1",
      foreground: "#3c3836",
      mutedForeground: "#665c54",
      muted: "#ebdbb2",
      primary: "#79740e",
      primaryForeground: "#ffffff",
      ring: "#79740e",
      wave: "#076678",
      waveSilent: "#d5c4a1",
      silence: "#9d0006"
    },
    dark: {
      background: "#282828",
      card: "#3c3836",
      border: "#504945",
      foreground: "#ebdbb2",
      mutedForeground: "#bdae93",
      muted: "#504945",
      primary: "#b8bb26",
      primaryForeground: "#282828",
      ring: "#b8bb26",
      wave: "#83a598",
      waveSilent: "#504945",
      silence: "#fb4934"
    }
  },
  {
    id: "catppuccin",
    label: "Catppuccin",
    light: {
      background: "#eff1f5",
      card: "#e6e9ef",
      border: "#ccd0da",
      foreground: "#4c4f69",
      mutedForeground: "#5c5f77",
      muted: "#dce0e8",
      primary: "#40a02b",
      primaryForeground: "#11111b",
      ring: "#40a02b",
      wave: "#1e66f5",
      waveSilent: "#bcc0cc",
      silence: "#d20f39"
    },
    dark: {
      background: "#1e1e2e",
      card: "#181825",
      border: "#313244",
      foreground: "#cdd6f4",
      mutedForeground: "#a6adc8",
      muted: "#313244",
      primary: "#a6e3a1",
      primaryForeground: "#1e1e2e",
      ring: "#a6e3a1",
      wave: "#89b4fa",
      waveSilent: "#45475a",
      silence: "#f38ba8"
    }
  },
  {
    id: "nord",
    label: "Nord",
    light: {
      background: "#eceff4",
      card: "#e5e9f0",
      border: "#d8dee9",
      foreground: "#2e3440",
      mutedForeground: "#4c566a",
      muted: "#d8dee9",
      primary: "#4b6d97",
      primaryForeground: "#ffffff",
      ring: "#4b6d97",
      wave: "#5e81ac",
      waveSilent: "#c7cfdc",
      silence: "#bf616a"
    },
    dark: {
      background: "#2e3440",
      card: "#3b4252",
      border: "#434c5e",
      foreground: "#eceff4",
      mutedForeground: "#b8c0cc",
      muted: "#434c5e",
      primary: "#88c0d0",
      primaryForeground: "#2e3440",
      ring: "#88c0d0",
      wave: "#81a1c1",
      waveSilent: "#4c566a",
      silence: "#bf616a"
    }
  },
  {
    id: "one-half",
    label: "One Half",
    light: {
      background: "#fafafa",
      card: "#ffffff",
      border: "#e5e5e6",
      foreground: "#383a42",
      mutedForeground: "#5f626c",
      muted: "#f0f0f1",
      primary: "#50a14f",
      primaryForeground: "#1f2329",
      ring: "#50a14f",
      wave: "#0184bc",
      waveSilent: "#d4d4d6",
      silence: "#e45649"
    },
    dark: {
      background: "#282c34",
      card: "#313640",
      border: "#3e4451",
      foreground: "#dcdfe4",
      mutedForeground: "#9da5b4",
      muted: "#3e4451",
      primary: "#98c379",
      primaryForeground: "#282c34",
      ring: "#98c379",
      wave: "#61afef",
      waveSilent: "#4b5263",
      silence: "#e06c75"
    }
  },
  {
    id: "rose-pine",
    label: "Rosé Pine",
    light: {
      background: "#faf4ed",
      card: "#fffaf3",
      border: "#dfdad9",
      foreground: "#575279",
      mutedForeground: "#6e6a86",
      muted: "#f2e9e1",
      primary: "#286983",
      primaryForeground: "#ffffff",
      ring: "#286983",
      wave: "#56949f",
      waveSilent: "#dfdad9",
      silence: "#b4637a"
    },
    dark: {
      background: "#191724",
      card: "#1f1d2e",
      border: "#26233a",
      foreground: "#e0def4",
      mutedForeground: "#908caa",
      muted: "#26233a",
      primary: "#31748f",
      primaryForeground: "#ffffff",
      ring: "#9ccfd8",
      wave: "#9ccfd8",
      waveSilent: "#403d52",
      silence: "#eb6f92"
    }
  },
  {
    id: "windows",
    label: "Windows-like",
    light: {
      background: "#f3f3f3",
      card: "#ffffff",
      border: "#e5e5e5",
      foreground: "#1b1b1b",
      mutedForeground: "#5f5f5f",
      muted: "#ebebeb",
      primary: "#005fb8",
      primaryForeground: "#ffffff",
      ring: "#005fb8",
      wave: "#0067c0",
      waveSilent: "#d1d1d1",
      silence: "#c42b1c"
    },
    dark: {
      background: "#202020",
      card: "#2b2b2b",
      border: "#3a3a3a",
      foreground: "#ffffff",
      mutedForeground: "#c5c5c5",
      muted: "#3a3a3a",
      primary: "#60cdff",
      primaryForeground: "#000000",
      ring: "#60cdff",
      wave: "#4cc2ff",
      waveSilent: "#4a4a4a",
      silence: "#ff99a4"
    }
  },
  {
    id: "macos",
    label: "macOS-like",
    light: {
      background: "#f5f5f7",
      card: "#ffffff",
      border: "#d2d2d7",
      foreground: "#1d1d1f",
      mutedForeground: "#6e6e73",
      muted: "#ececf0",
      primary: "#0066cc",
      primaryForeground: "#ffffff",
      ring: "#0066cc",
      wave: "#007aff",
      waveSilent: "#d2d2d7",
      silence: "#ff3b30"
    },
    dark: {
      background: "#1c1c1e",
      card: "#2c2c2e",
      border: "#3a3a3c",
      foreground: "#f5f5f7",
      mutedForeground: "#a1a1a6",
      muted: "#3a3a3c",
      primary: "#0071e3",
      primaryForeground: "#ffffff",
      ring: "#0a84ff",
      wave: "#0a84ff",
      waveSilent: "#48484a",
      silence: "#ff453a"
    }
  },
  {
    id: "ubuntu",
    label: "Ubuntu-like",
    light: {
      background: "#fafafa",
      card: "#ffffff",
      border: "#e0e0e0",
      foreground: "#3d3d3d",
      mutedForeground: "#666666",
      muted: "#f0f0f0",
      primary: "#c7461b",
      primaryForeground: "#ffffff",
      ring: "#c7461b",
      wave: "#6f6f6f",
      waveSilent: "#d6d6d6",
      silence: "#c7162b"
    },
    dark: {
      background: "#1d1d1d",
      card: "#2c2c2c",
      border: "#3d3d3d",
      foreground: "#f7f7f7",
      mutedForeground: "#b3b3b3",
      muted: "#3d3d3d",
      primary: "#e95420",
      primaryForeground: "#1d1d1d",
      ring: "#e95420",
      wave: "#b3b3b3",
      waveSilent: "#4a4a4a",
      silence: "#f66151"
    }
  }
];

const DEFAULT_THEME_ID = "default";

export type { Theme, ThemeColors };
export { DEFAULT_THEME_ID, THEMES };
