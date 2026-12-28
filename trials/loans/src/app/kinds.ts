import {
  Anchor,
  Camera,
  Map as Chart,
  Compass,
  Image,
  type LucideIcon,
  Ship,
  Shirt,
} from "lucide-react";
import type { Kind } from "../logic/types";

/** The drawing and the hue of each kind of object. Red is left out, because it says that something is wrong. */
export const kindMarks: Record<Kind, { icon: LucideIcon; hue: number }> = {
  model: { icon: Ship, hue: 230 },
  chart: { icon: Chart, hue: 75 },
  instrument: { icon: Compass, hue: 165 },
  painting: { icon: Image, hue: 300 },
  fitting: { icon: Anchor, hue: 130 },
  textile: { icon: Shirt, hue: 335 },
  photograph: { icon: Camera, hue: 200 },
};
