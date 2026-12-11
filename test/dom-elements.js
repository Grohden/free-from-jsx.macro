const plugin = require("babel-plugin-macros");
const { assert } = require("chai");
const transform = require("./utils/babel-transform");

describe("DOM elements", function() {
  it("transforms known lowercase tags into intrinsic elements", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(
          div({ id: 'root', children: ['Hello'] })
        )`,
      output: `
        export const Component = () => <div id="root">Hello</div>;`,
    });

    assert.equal(actual, expected);
  });

  it("transforms nested DOM elements", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(
          section({ children: [span({ children: 'Hi' })] })
        )`,
      output: `
        export const Component = () => (
          <section>
            <span key={0}>Hi</span>
          </section>
        );`,
    });

    assert.equal(actual, expected);
  });

  it("leaves lowercase calls that are not tags alone", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(
          Wrapper({ content: myCall({ value: 1 }) })
        )`,
      output: `
        export const Component = () => (
          <Wrapper
            content={myCall({
              value: 1,
            })}
          />
        );`,
    });

    assert.equal(actual, expected);
  });

  it("transforms member expression components", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(UI.Button({ children: 'Go' }))`,
      output: `
        export const Component = () => <UI.Button>Go</UI.Button>;`,
    });

    assert.equal(actual, expected);
  });

  it("transforms deeply nested member expression components", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(UI.Forms.Button())`,
      output: `
        export const Component = () => <UI.Forms.Button />;`,
    });

    assert.equal(actual, expected);
  });

  it("leaves member expressions with a lowercase root alone", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(
          Wrapper({ content: utils.render() })
        )`,
      output: `
        export const Component = () => <Wrapper content={utils.render()} />;`,
    });

    assert.equal(actual, expected);
  });

  it("allows overriding the intrinsic element list through config", async () => {
    const { actual, expected } = await transform({
      plugin,
      pluginOptions: { ffj: { intrinsicElements: ["myCall"] } },
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(
          myCall({ children: [div()] })
        )`,
      output: `
        export const Component = () => <myCall>{div()}</myCall>;`,
    });

    assert.equal(actual, expected);
  });
});
