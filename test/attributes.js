const plugin = require("babel-plugin-macros");
const { assert } = require("chai");
const transform = require("./utils/babel-transform");

describe("Attributes", function() {
  it("supports spread props", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = props => myMacro(Foo({ ...props, a: 1 }))`,
      output: `
        export const Component = (props) => <Foo {...props} a={1} />;`,
    });

    assert.equal(actual, expected);
  });

  it("supports string literal keys such as data and aria attributes", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(
          Foo({ 'data-testid': 'x', 'aria-label': 'Close' })
        )`,
      output: `
        export const Component = () => <Foo data-testid="x" aria-label="Close" />;`,
    });

    assert.equal(actual, expected);
  });

  it("keeps literal values literal and wraps expressions", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = handler => myMacro(
          Foo({ disabled: true, onClick: handler, style: { color: 'red' } })
        )`,
      output: `
        export const Component = (handler) => (
          <Foo
            disabled={true}
            onClick={handler}
            style={{
              color: "red",
            }}
          />
        );`,
    });

    assert.equal(actual, expected);
  });

  it("transforms component calls inside attribute values", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(Foo({ icon: Icon() }))`,
      output: `
        export const Component = () => <Foo icon={<Icon />} />;`,
    });

    assert.equal(actual, expected);
  });
});
