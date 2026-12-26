"use client";

import {
  type IconProps,
  icon,
  iconMistake,
  icons,
  rootAttributes,
} from "@openlinkos/livery-spec/runtime";
import { inDevelopment, report, useLivery } from "../../foundation/index.ts";

export function Icon({ name, label, ref }: IconProps) {
  const { grid, draw, glyphs } = useLivery().icons;
  if (!Object.hasOwn(icons, name)) {
    // The types say it as well, but a name can come from data. The page goes on without the icon.
    if (inDevelopment) report(iconMistake(name) ?? "");
    return null;
  }
  return (
    <svg
      {...rootAttributes(icon, { directional: "directional" in icons[name] })}
      ref={ref}
      viewBox={`0 0 ${grid} ${grid}`}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : "true"}
    >
      {glyphs[name].map((shape) => {
        const { d, draw: how = draw, opacity } = typeof shape === "string" ? { d: shape } : shape;
        return (
          <path
            key={d}
            d={d}
            fill={how === "fill" ? "currentColor" : "none"}
            stroke={how === "stroke" ? "currentColor" : "none"}
            opacity={opacity}
          />
        );
      })}
    </svg>
  );
}
