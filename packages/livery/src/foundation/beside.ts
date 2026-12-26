/**
 * Where a surface stands beside its trigger: under it, from the same start, or wherever there is
 * room. The layer has to be on the element that Base UI places. The surface is inside that, where
 * `z-index` compares it with nothing.
 */
export const beside = {
  align: "start",
  sideOffset: 4,
  collisionPadding: 8,
  style: { zIndex: "var(--lv-layer-overlay)" },
} as const;
