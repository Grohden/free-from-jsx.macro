# free-from-jsx.macro

A [babel macro](https://github.com/kentcdodds/babel-plugin-macros) that transforms Flutter-like function calls
into JSX, letting you compose React trees without writing JSX by hand.

> Early but usable: pre-1.0, and tested against Babel 7.16+ and Babel 8.x.

## What it does

Transforms this:

```js
import ffj from "free-from-jsx.macro";

const MyComponent = () =>
  ffj(
    View({
      children: [Text({ children: ["Hello World"] })],
    }),
  );
```

Into this:

```jsx
const MyComponent = () => (
  <View>
    <Text>Hello World</Text>
  </View>
);
```

## Install

```sh
npm install --save-dev babel-plugin-macros free-from-jsx.macro
```

Then enable the macros plugin:

```json
{
  "plugins": ["babel-plugin-macros"]
}
```

## How calls are interpreted

| You write                                   | You get                                                  |
| ------------------------------------------- | -------------------------------------------------------- |
| `Foo()`, `UI.Button()`                      | `<Foo />`, `<UI.Button />`                               |
| `div()`, `span()`, `svg()`, `path()`        | intrinsic elements `<div />`, `<span />`, …              |
| `myCall()` (lowercase, not a known tag)     | left untouched as a function call                        |
| `Foo({ a: 1 })`                             | `<Foo a={1} />`                                          |
| `Foo({ a: 1 }, Child())`                    | `<Foo a={1}><Child /></Foo>`                             |
| `Foo({ children: [A(), B()] })`             | `<Foo><A /><B /></Foo>`                                  |
| `Foo({ ...props, "data-testid": "x" })`     | `<Foo {...props} data-testid="x" />`                     |
| `Foo({ children: "Hello" })`                | `<Foo>Hello</Foo>`                                       |
| `Foo({ children: value })`                  | `<Foo>{value}</Foo>`                                     |

The first argument, when it is an object literal, is the props object. Any remaining arguments become children.
A `children` entry inside the props object is hoisted into real JSX children.

### DOM elements

Lowercase calls whose name is a known HTML or SVG tag become intrinsic elements; everything else starting with a
lowercase letter stays a normal function call:

```js
ffj(div({ id: "app", children: [span({ children: "Hi" })] }));
// -> <div id="app"><span>Hi</span></div>

ffj(Wrapper({ content: myCall({ value: 1 }) }));
// -> <Wrapper content={myCall({ value: 1 })} />
```

> Because SVG tags such as `text`, `path` and `filter` are in the list, a function of yours with one of those names
> would be treated as an element. Rename it or use the `intrinsicElements` config below.

### Children and keys

Strings become text nodes; arrays become sibling JSX children:

```js
ffj(List({ children: [Item({ key: "a" }), Item()] }));
// -> <List><Item key="a" /><Item /></List>
```

Because `children` is emitted as real JSX children rather than as a `children` prop, React treats them as a static
list and does not require keys for them. Dynamic arrays passed through a variable keep their runtime identity, so
React still needs keys on those elements — provide them yourself:

```js
ffj(List({ children: items })); // -> <List>{items}</List>
```

### Attributes

Object keys must be identifiers or string literals (`data-testid`, `aria-label`, …). Computed keys are not
representable in JSX and raise a clear error — use a spread instead. Spread props are supported.

## Configuration

The macro reads an optional config under the `ffj` key. The most useful option is replacing the built-in intrinsic
element list:

```json
{
  "ffj": {
    "intrinsicElements": ["div", "span", "my-custom-tag"]
  }
}
```

Put it in `.babel-plugin-macrosrc.json` (or any file `babel-plugin-macros` reads). Passing a list replaces the
default set entirely, so include every tag you use.

## TypeScript

TS is unhappy with "calling" a class component. You can make a component callable at the type level:

```ts
import React from "react";
import { View as RNView } from "react-native";

type CallableComponent<T extends keyof React.JSX.IntrinsicElements | React.JSXElementConstructor<any>> = (
  props: React.ComponentProps<T>,
) => React.ReactElement | null;

const View = RNView as unknown as CallableComponent<typeof RNView>;
```

> This is still a workaround; the macro erases the call, but the type checker does not know that.

## Errors

Invalid input raises a `MacroError` with the offending location:

- more than one macro argument
- a macro argument that is not a component call
- using the macro without calling it
- named imports (only the default import is supported)
- computed or invalid attribute names
- spreads inside children arrays
- children passed both as a prop and positionally

## Roadmap

- Fragments
- Optional codegen to `createElement` calls instead of JSX
- Better first-class TypeScript types

## Development

Tool versions are pinned with [mise](https://mise.jdx.dev):

```sh
mise install        # installs the Node version in mise.toml / mise.lock
mise run deps       # npm ci
mise run test       # mocha
mise run fmt        # dprint fmt
mise run fmt-check  # dprint check
mise run ci         # fmt-check + tests
```

`mise.toml` requests the Node 24 LTS line and `mise.lock` pins the exact patch, so local runs and CI match.
Babel 8 is ESM-only, so Node 22.12+ is required; the project is developed and tested on Node 24 LTS.

## Motivations

I personally don't like JSX (XML stuff in general), and having worked with Flutter previously I miss how good it is
to compose components in it. While we can do the same composition with JSX, it is just unreadable to have nested
trees of components with JSX that use child slots other than `children`:

```jsx
const MyComponent = () => {
  return (
    <Foo
      title={<Wrap text={<ContextText>Hello World</ContextText>} />}
      content={[
        <SectionStyleProvider style={styles.section}>
          <RedBox topContent={<Wrap text={<ContextText>Hello World</ContextText>} />} />
          <BlueBox bottomContent={<Wrap text={<ContextText>Hello World</ContextText>} />} />
        </SectionStyleProvider>,
      ]}
    />
  );
};
```

With this macro the same tree keeps a flat, call-based shape.

## References and inspirations

- https://www.npmjs.com/package/@ts-delight/fluent-react.macro
- https://github.com/davidyu85/Tersus-JSX/blob/master/src/tersus-jsx.macro.js
