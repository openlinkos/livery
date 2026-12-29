/**
 * The name that a control has of its own. A Field names what stands in it by its label, so two controls in one field
 * would be read alike. A name of its own goes before that of the field.
 */
export const ownName = (label?: string) =>
  label ? { "aria-label": label, "aria-labelledby": undefined } : {};
