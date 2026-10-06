import { loadFont as loadDisplay } from "@remotion/google-fonts/Anybody";
import { loadFont as loadSans } from "@remotion/google-fonts/SchibstedGrotesk";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

// Geek Room brand palette (from geekroom.co.in CSS variables)
export const C = {
  ink: "#0D0E0C",
  ink2: "#151714",
  paper: "#EEECE6",
  orange: "#FF5A1F",
  orangeDeep: "#D9430E",
  teal: "#19B3BF",
};

const display = loadDisplay("normal", { weights: ["800", "900"], subsets: ["latin"] });
const sans = loadSans("normal", { weights: ["500", "700"], subsets: ["latin"] });
const mono = loadMono("normal", { weights: ["400", "700"], subsets: ["latin"] });

export const fonts = { display: display.fontFamily, sans: sans.fontFamily, mono: mono.fontFamily };
export const fontsReady = Promise.all([display.waitUntilDone(), sans.waitUntilDone(), mono.waitUntilDone()]);
