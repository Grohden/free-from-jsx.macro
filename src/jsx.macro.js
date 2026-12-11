const { MacroError } = require("babel-plugin-macros");

// Lowercase calls whose name is in this set become intrinsic DOM elements
// (`div({...})` -> `<div ... />`). Every other lowercase call is left alone
// and treated as a regular function call.
const INTRINSIC_ELEMENTS = new Set([
  // HTML
  "a",
  "abbr",
  "address",
  "area",
  "article",
  "aside",
  "audio",
  "b",
  "base",
  "bdi",
  "bdo",
  "blockquote",
  "body",
  "br",
  "button",
  "canvas",
  "caption",
  "cite",
  "code",
  "col",
  "colgroup",
  "data",
  "datalist",
  "dd",
  "del",
  "details",
  "dfn",
  "dialog",
  "div",
  "dl",
  "dt",
  "em",
  "embed",
  "fieldset",
  "figcaption",
  "figure",
  "footer",
  "form",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "head",
  "header",
  "hgroup",
  "hr",
  "html",
  "i",
  "iframe",
  "img",
  "input",
  "ins",
  "kbd",
  "label",
  "legend",
  "li",
  "link",
  "main",
  "map",
  "mark",
  "menu",
  "meta",
  "meter",
  "nav",
  "noscript",
  "object",
  "ol",
  "optgroup",
  "option",
  "output",
  "p",
  "param",
  "picture",
  "pre",
  "progress",
  "q",
  "rp",
  "rt",
  "ruby",
  "s",
  "samp",
  "script",
  "section",
  "select",
  "slot",
  "small",
  "source",
  "span",
  "strong",
  "style",
  "sub",
  "summary",
  "sup",
  "table",
  "tbody",
  "td",
  "template",
  "textarea",
  "tfoot",
  "th",
  "thead",
  "time",
  "title",
  "tr",
  "track",
  "u",
  "ul",
  "var",
  "video",
  "wbr",
  // SVG
  "svg",
  "animate",
  "animateMotion",
  "animateTransform",
  "circle",
  "clipPath",
  "defs",
  "desc",
  "ellipse",
  "feBlend",
  "feColorMatrix",
  "feComponentTransfer",
  "feComposite",
  "feConvolveMatrix",
  "feDiffuseLighting",
  "feDisplacementMap",
  "feDistantLight",
  "feDropShadow",
  "feFlood",
  "feFuncA",
  "feFuncB",
  "feFuncG",
  "feFuncR",
  "feGaussianBlur",
  "feImage",
  "feMerge",
  "feMergeNode",
  "feMorphology",
  "feOffset",
  "fePointLight",
  "feSpecularLighting",
  "feSpotLight",
  "feTile",
  "feTurbulence",
  "filter",
  "foreignObject",
  "g",
  "image",
  "line",
  "linearGradient",
  "marker",
  "mask",
  "metadata",
  "path",
  "pattern",
  "polygon",
  "polyline",
  "radialGradient",
  "rect",
  "stop",
  "switch",
  "symbol",
  "text",
  "textPath",
  "tspan",
  "use",
  "view",
]);

const VALID_ATTRIBUTE_NAME = /^[A-Za-z_$][A-Za-z0-9_$-]*$/;
const UNSAFE_JSX_TEXT = /[{}<>&\n\r\t]/;

// Macro that transforms Flutter-like function calls into JSX.
module.exports = ({ references, babel, config }) => {
  const t = babel.types;

  // Babel renamed the JSX builders from `jSXFoo` to `jsxFoo`.
  // Prefer the new name and fall back to the legacy aliases so the macro
  // keeps working on older Babel 7 releases.
  const JSXElement = t.jsxElement || t.JSXElement || t.jSXElement;
  const JSXOpeningElement = t.jsxOpeningElement || t.JSXOpeningElement || t.jSXOpeningElement;
  const JSXClosingElement = t.jsxClosingElement || t.JSXClosingElement || t.jSXClosingElement;
  const JSXIdentifier = t.jsxIdentifier || t.JSXIdentifier || t.jSXIdentifier;
  const JSXMemberExpression = t.jsxMemberExpression || t.JSXMemberExpression || t.jSXMemberExpression;
  const JSXAttribute = t.jsxAttribute || t.JSXAttribute || t.jSXAttribute;
  const JSXSpreadAttribute = t.jsxSpreadAttribute || t.JSXSpreadAttribute || t.jSXSpreadAttribute;
  const JSXExpressionContainer = t.jsxExpressionContainer || t.JSXExpressionContainer || t.jSXExpressionContainer;
  const JSXText = t.jsxText || t.JSXText || t.jSXText;

  const intrinsicElements = new Set(
    Array.isArray(config?.intrinsicElements) ? config.intrinsicElements : INTRINSIC_ELEMENTS,
  );

  // -- element names ---------------------------------------------------------

  const isComponentName = (name) =>
    name.length > 0 && name[0] === name[0].toUpperCase()
    && name[0] !== name[0].toLowerCase();

  // Returns a JSXIdentifier / JSXMemberExpression for a callee that should
  // become an element, or `null` when the callee must stay a function call.
  function makeElementName(callee) {
    if (t.isIdentifier(callee)) {
      const { name } = callee;

      if (isComponentName(name) || intrinsicElements.has(name)) {
        return JSXIdentifier(name);
      }

      return null;
    }

    if (!t.isMemberExpression(callee) || callee.computed) {
      return null;
    }

    const parts = [];
    let current = callee;

    while (t.isMemberExpression(current)) {
      if (current.computed || !t.isIdentifier(current.property)) {
        return null;
      }

      parts.unshift(current.property.name);
      current = current.object;
    }

    if (!t.isIdentifier(current) || !isComponentName(current.name)) {
      return null;
    }

    let name = JSXIdentifier(current.name);
    for (const part of parts) {
      name = JSXMemberExpression(name, JSXIdentifier(part));
    }

    return name;
  }

  // -- props and children ----------------------------------------------------

  function propertyName(prop) {
    if (t.isIdentifier(prop.key)) {
      return prop.key.name;
    }

    if (t.isStringLiteral(prop.key)) {
      return prop.key.value;
    }

    return null;
  }

  function isChildrenKey(key) {
    return (t.isIdentifier(key) && key.name === "children")
      || (t.isStringLiteral(key) && key.value === "children");
  }

  function makeAttribute(prop) {
    if (t.isSpreadElement(prop)) {
      return JSXSpreadAttribute(prop.argument);
    }

    if (t.isObjectMethod(prop)) {
      throw new MacroError("Methods are not supported in component props");
    }

    if (!t.isObjectProperty(prop)) {
      throw new MacroError(
        "Unsupported value in component props: only object properties and spread elements are allowed",
      );
    }

    if (prop.computed) {
      throw new MacroError(
        "Computed attribute names are not supported by JSX; use a spread (`{...{ [key]: value }}`) instead",
      );
    }

    const name = propertyName(prop);

    if (name === null) {
      throw new MacroError("Component props only support identifier or string literal keys");
    }

    if (!VALID_ATTRIBUTE_NAME.test(name)) {
      throw new MacroError(`"${name}" is not a valid JSX attribute name`);
    }

    return JSXAttribute(
      JSXIdentifier(name),
      t.isStringLiteral(prop.value) ? prop.value : JSXExpressionContainer(prop.value),
    );
  }

  // Normalizes a children value into a flat list of `{ node, fromArray }`.
  // `fromArray` is used to decide whether an element needs an automatic key.
  function toChildren(node, fromArray) {
    if (t.isNullLiteral(node) || t.isJSXEmptyExpression(node)) {
      return [];
    }

    if (t.isArrayExpression(node)) {
      return node.elements.flatMap((element) => {
        if (element === null) {
          return [];
        }

        if (t.isSpreadElement(element)) {
          throw new MacroError("Spread elements are not supported in children arrays");
        }

        return toChildren(element, true);
      });
    }

    return [{ node, fromArray }];
  }

  function splitProps(propsNode) {
    const props = [];
    const children = [];
    let sawChildrenProp = false;

    for (const prop of propsNode.properties) {
      if (t.isObjectProperty(prop) && !prop.computed && isChildrenKey(prop.key)) {
        if (sawChildrenProp) {
          throw new MacroError("Duplicate `children` prop");
        }

        sawChildrenProp = true;
        children.push(...toChildren(prop.value, false));
        continue;
      }

      props.push(prop);
    }

    return { props, children, hasChildrenProp: sawChildrenProp };
  }

  function isSafeJSXText(value) {
    return value.length > 0 && value === value.trim() && !UNSAFE_JSX_TEXT.test(value);
  }

  const hasKey = (element) =>
    element.openingElement.attributes.some(
      (attribute) =>
        t.isJSXAttribute(attribute)
        && t.isJSXIdentifier(attribute.name)
        && attribute.name.name === "key",
    );

  // React requires keys for elements rendered from an array. We cannot know
  // the runtime identity, so fall back to the index unless the user provided
  // an explicit `key`.
  function withKey(element, index) {
    if (!hasKey(element)) {
      element.openingElement.attributes.unshift(
        JSXAttribute(JSXIdentifier("key"), JSXExpressionContainer(t.numericLiteral(index))),
      );
    }

    return element;
  }

  function makeChild({ node, fromArray }, index) {
    if (t.isStringLiteral(node) && isSafeJSXText(node.value)) {
      return JSXText(node.value);
    }

    if (t.isCallExpression(node) && makeElementName(node.callee) !== null) {
      const element = buildElement(node);

      return fromArray ? withKey(element, index) : element;
    }

    if (t.isJSXElement(node)) {
      return fromArray ? withKey(node, index) : node;
    }

    return JSXExpressionContainer(node);
  }

  function childrenOf(callNode) {
    const args = callNode.arguments;
    const propsNode = args.length > 0 && t.isObjectExpression(args[0]) ? args[0] : null;
    const positional = propsNode ? args.slice(1) : args;

    if (!propsNode) {
      return { props: [], children: positional.flatMap((arg) => toChildren(arg, false)) };
    }

    const { props, children, hasChildrenProp } = splitProps(propsNode);

    if (hasChildrenProp && positional.length > 0) {
      throw new MacroError(
        "Pass children either through the `children` prop or as positional arguments, not both",
      );
    }

    return {
      props,
      children: hasChildrenProp
        ? children
        : positional.flatMap((arg) => toChildren(arg, false)),
    };
  }

  function buildElement(callNode) {
    const { props, children } = childrenOf(callNode);
    const jsxChildren = children.map(makeChild);
    const attributes = props.map(makeAttribute);

    return JSXElement(
      JSXOpeningElement(
        makeElementName(callNode.callee),
        attributes,
        jsxChildren.length === 0,
      ),
      jsxChildren.length === 0 ? null : JSXClosingElement(makeElementName(callNode.callee)),
      jsxChildren,
    );
  }

  // -- macro entry point -----------------------------------------------------

  const transformVisitor = {
    CallExpression(callPath) {
      if (makeElementName(callPath.node.callee) === null) {
        return;
      }

      callPath.replaceWith(buildElement(callPath.node));
    },
  };

  const unsupportedReference = Object.keys(references).find(
    (name) => name !== "default" && Array.isArray(references[name]) && references[name].length > 0,
  );

  if (unsupportedReference) {
    throw new MacroError(
      `Only the default import is supported (found named import "${unsupportedReference}")`,
    );
  }

  // Process from the end of the file to the start so that nested macro calls
  // are transformed before their parent, keeping every path valid.
  const referencePaths = (references.default || []).slice().sort(
    (a, b) => (b.node.start ?? 0) - (a.node.start ?? 0),
  );

  for (const referencePath of referencePaths) {
    const callPath = referencePath.parentPath;

    if (!callPath.isCallExpression() || callPath.node.callee !== referencePath.node) {
      throw new MacroError("The macro must be called directly, e.g. `ffj(Component({}))`");
    }

    const args = callPath.node.arguments;

    if (args.length !== 1) {
      throw new MacroError(`Macro expects exactly one argument (got ${args.length})`);
    }

    if (!t.isCallExpression(args[0])) {
      throw new MacroError("Macro argument must be a component call, e.g. `ffj(Component({}))`");
    }

    callPath.traverse(transformVisitor);

    // `traverse` may have replaced the argument node, so read it again.
    callPath.replaceWith(callPath.node.arguments[0]);
  }
};
