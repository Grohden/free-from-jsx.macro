const plugin = require("babel-plugin-macros");
const { assert } = require("chai");
const transform = require("./utils/babel-transform");

describe("Arguments", function() {
  it("supports a component without arguments", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(Foo())`,
      output: `
        export const Component = () => <Foo />;`,
    });

    assert.equal(actual, expected);
  });

  it("treats positional arguments as children", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(Foo(Bar(), Baz()))`,
      output: `
        export const Component = () => (
          <Foo>
            <Bar />
            <Baz />
          </Foo>
        );`,
    });

    assert.equal(actual, expected);
  });

  it("treats a string argument as text", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(Foo('Hello'))`,
      output: `
        export const Component = () => <Foo>Hello</Foo>;`,
    });

    assert.equal(actual, expected);
  });

  it("supports props followed by positional children", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(Foo({ a: 1 }, Bar()))`,
      output: `
        export const Component = () => (
          <Foo a={1}>
            <Bar />
          </Foo>
        );`,
    });

    assert.equal(actual, expected);
  });
});
