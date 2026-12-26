/** One rule of the style sheets in the document, with the cascade layer it is in. */
export interface LayeredRule {
  /** Empty for a rule outside every layer. */
  readonly layer: string;
  readonly rule: CSSStyleRule;
  /** The media and container queries around it, each with its `@media` or `@container`. */
  readonly conditions: readonly string[];
}

/** Every rule that has a selector, whatever it is nested in. */
export function styleRules(): LayeredRule[] {
  const found: LayeredRule[] = [];
  const join = (outer: string, inner: string | null) => [outer, inner].filter(Boolean).join(".");
  const walk = (rules: CSSRuleList, layer: string, conditions: readonly string[]): void => {
    for (const rule of rules) {
      if (rule instanceof CSSImportRule) {
        if (rule.styleSheet)
          walk(rule.styleSheet.cssRules, join(layer, rule.layerName), conditions);
      } else if (rule instanceof CSSLayerBlockRule) {
        walk(rule.cssRules, join(layer, rule.name), conditions);
      } else if (rule instanceof CSSStyleRule) {
        found.push({ layer, rule, conditions });
        walk(rule.cssRules, layer, conditions);
      } else if (rule instanceof CSSMediaRule || rule instanceof CSSContainerRule) {
        const kind = rule instanceof CSSMediaRule ? "@media" : "@container";
        walk(rule.cssRules, layer, [...conditions, `${kind} ${rule.conditionText}`]);
      } else if (rule instanceof CSSGroupingRule) {
        walk(rule.cssRules, layer, conditions);
      }
    }
  };
  for (const sheet of document.styleSheets) walk(sheet.cssRules, "", []);
  return found;
}

/** Every `@keyframes` in the document, with the layer that it is in. */
export function keyframes(): { readonly layer: string; readonly rule: CSSKeyframesRule }[] {
  const found: { layer: string; rule: CSSKeyframesRule }[] = [];
  const join = (outer: string, inner: string | null) => [outer, inner].filter(Boolean).join(".");
  const walk = (rules: CSSRuleList, layer: string): void => {
    for (const rule of rules) {
      if (rule instanceof CSSKeyframesRule) found.push({ layer, rule });
      else if (rule instanceof CSSImportRule) {
        if (rule.styleSheet) walk(rule.styleSheet.cssRules, join(layer, rule.layerName));
      } else if (rule instanceof CSSLayerBlockRule) walk(rule.cssRules, join(layer, rule.name));
      else if (rule instanceof CSSGroupingRule) walk(rule.cssRules, layer);
    }
  };
  for (const sheet of document.styleSheets) walk(sheet.cssRules, "");
  return found;
}

/** Every `@font-face` in the document. */
export const fontFaces = (): CSSFontFaceRule[] => every(CSSFontFaceRule);

/** Every `@property` in the document. */
export const registered = (): CSSPropertyRule[] => every(CSSPropertyRule);

/** Every rule of one kind, whatever it is nested in. */
function every<Rule extends CSSRule>(kind: new (...given: never[]) => Rule): Rule[] {
  const found: Rule[] = [];
  const walk = (rules: CSSRuleList): void => {
    for (const rule of rules) {
      if (rule instanceof kind) found.push(rule);
      else if (rule instanceof CSSImportRule) rule.styleSheet && walk(rule.styleSheet.cssRules);
      else if (rule instanceof CSSGroupingRule) walk(rule.cssRules);
    }
  };
  for (const sheet of document.styleSheets) walk(sheet.cssRules);
  return found;
}
