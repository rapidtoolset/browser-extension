/**
 * PostCSS for the Bootstrap stylesheet (index.scss), a copy of rapid-tool-set's
 * src/styles/bootstrap/postcss.config.mjs where only this comment differs.
 * wxt.config.ts runs it for the files in this folder only: the popup's own
 * styles (../extension) are written with logical properties where the
 * direction matters.
 *
 * One stylesheet for both directions. Bootstrap's Sass writes left and right,
 * and its own right-to-left build is a second stylesheet made with RTLCSS.
 * Here RTLCSS only tells which declarations depend on the direction:
 * - swapped properties (margin-left ↔ margin-right) become logical ones
 *   (margin-inline-start), which follow each element's direction;
 * - values with no logical form (transforms, background positions, floats,
 *   four-sided shorthands) get a copy for right-to-left pages right after
 *   their rule, with the same specificity: `:where([dir="rtl"] *)`, which the
 *   website's build doesn't expand into a list of languages as it would
 *   `:dir(rtl)`.
 * Bootstrap's RTLCSS comments (`rtl:begin:ignore`, `rtl:raw:`…) are honored
 * the same way, so Sass must keep comments (its expanded style, in wxt.config.ts).
 */
import postcss from "postcss";
import rtlcss from "rtlcss";

const LOGICAL_PROPERTIES = {
  "margin-left": "margin-inline-start",
  "margin-right": "margin-inline-end",
  "padding-left": "padding-inline-start",
  "padding-right": "padding-inline-end",
  left: "inset-inline-start",
  right: "inset-inline-end",
  "border-left": "border-inline-start",
  "border-right": "border-inline-end",
  "border-left-width": "border-inline-start-width",
  "border-right-width": "border-inline-end-width",
  "border-left-style": "border-inline-start-style",
  "border-right-style": "border-inline-end-style",
  "border-left-color": "border-inline-start-color",
  "border-right-color": "border-inline-end-color",
  "border-top-left-radius": "border-start-start-radius",
  "border-top-right-radius": "border-start-end-radius",
  "border-bottom-left-radius": "border-end-start-radius",
  "border-bottom-right-radius": "border-end-end-radius",
};

const LOGICAL_TEXT_ALIGN = { left: "start", right: "end" };

const RTL = ':where([dir="rtl"] *)';

/** `.a > .b::after` → `.a > .b:where([dir="rtl"] *)::after`: the last compound selector, before a pseudo-element */
export function rtlSelector(selector) {
  let depth = 0;
  let compoundStart = 0;
  for (let i = 0; i < selector.length; i++) {
    const char = selector[i];
    if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    else if (depth === 0 && " >+~".includes(char)) compoundStart = i + 1;
  }
  let insertAt = selector.length;
  depth = 0;
  for (let i = compoundStart; i < selector.length; i++) {
    const char = selector[i];
    if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    else if (depth === 0 && char === ":" && selector[i + 1] === ":") {
      insertAt = i;
      break;
    }
  }
  return selector.slice(0, insertAt) + RTL + selector.slice(insertAt);
}

const isKeyframes = (node) =>
  node.parent?.type === "atrule" && /keyframes$/i.test(node.parent.name);

/**
 * Applies RTLCSS's block comments, then removes them so RTLCSS can't change
 * the sheet's structure: rules between `rtl:begin:ignore` (or `remove`) and
 * its `end` stay as they are in both directions, and `rtl:raw:` CSS is added
 * for right-to-left pages only.
 * @returns {Set<import("postcss").Rule>} the rules to leave alone
 */
function applyBlockDirectives(root) {
  const keep = new Set();
  const containers = [root];
  root.walkAtRules((atRule) => {
    if (atRule.nodes) containers.push(atRule);
  });
  for (const container of containers) {
    let skipping = false;
    for (const node of [...container.nodes]) {
      if (node.type === "comment") {
        const text = node.text.trim();
        if (/^rtl:begin:(ignore|remove)$/.test(text)) {
          skipping = true;
          node.remove();
        } else if (/^rtl:end:(ignore|remove)$/.test(text)) {
          skipping = false;
          node.remove();
        } else if (text.startsWith("rtl:raw:")) {
          const raw = postcss.parse(text.slice("rtl:raw:".length));
          raw.walkRules((rule) => {
            rule.selectors = rule.selectors.map(rtlSelector);
            keep.add(rule);
          });
          node.replaceWith(raw.nodes);
        }
      } else if (skipping && node.type === "rule") {
        keep.add(node);
      }
    }
  }
  return keep;
}

const rtlLogical = () => ({
  postcssPlugin: "bootstrap-rtl-logical",
  Once(root) {
    const keep = applyBlockDirectives(root);
    const flipped = postcss([rtlcss()]).process(root.clone(), {
      from: undefined,
    }).root;

    const ltrDeclarations = [];
    const rtlDeclarations = [];
    root.walkDecls((declaration) => ltrDeclarations.push(declaration));
    flipped.walkDecls((declaration) => rtlDeclarations.push(declaration));
    if (ltrDeclarations.length !== rtlDeclarations.length) {
      throw new Error("RTLCSS changed the number of declarations");
    }

    /** @type {Map<import("postcss").Rule, import("postcss").Declaration[]>} */
    const rtlCopies = new Map();
    ltrDeclarations.forEach((ltr, index) => {
      const rtl = rtlDeclarations[index];
      const rule = ltr.parent;
      if (rule.type !== "rule" || keep.has(rule) || isKeyframes(rule)) return;
      if (ltr.prop === rtl.prop && ltr.value === rtl.value) return;

      if (ltr.prop !== rtl.prop) {
        const logical = LOGICAL_PROPERTIES[ltr.prop];
        if (!logical || ltr.value !== rtl.value) {
          throw new Error(
            `No logical property for "${ltr.prop}: ${ltr.value}" in ${rule.selector}`,
          );
        }
        ltr.prop = logical;
      } else if (ltr.prop === "text-align" && LOGICAL_TEXT_ALIGN[ltr.value]) {
        ltr.value = LOGICAL_TEXT_ALIGN[ltr.value];
      } else {
        if (!rtlCopies.has(rule)) rtlCopies.set(rule, []);
        rtlCopies.get(rule).push(rtl.clone({ important: ltr.important }));
      }
    });

    for (const [rule, declarations] of rtlCopies) {
      rule.after(
        postcss.rule({
          selector: rule.selectors.map(rtlSelector).join(",\n"),
          nodes: declarations,
        }),
      );
    }
  },
});
rtlLogical.postcss = true;

export default { plugins: [rtlLogical()] };
