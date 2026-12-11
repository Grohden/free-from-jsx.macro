const plugin = require("babel-plugin-macros");
const { assert } = require("chai");
const transform = require("./utils/babel-transform");

describe("Nesting", function() {
  it("transforms multiple macro calls in the same file", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const First = () => myMacro(Foo())
        export const Second = () => myMacro(Bar())`,
      output: `
        export const First = () => <Foo />;
        export const Second = () => <Bar />;`,
    });

    assert.equal(actual, expected);
  });

  it("transforms a macro call nested inside another macro call", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(
          Wrapper({ content: myMacro(Inner()) })
        )`,
      output: `
        export const Component = () => <Wrapper content={<Inner />} />;`,
    });

    assert.equal(actual, expected);
  });

  it("transforms calls inside function props", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(
          List({ renderItem: () => Item() })
        )`,
      output: `
        export const Component = () => <List renderItem={() => <Item />} />;`,
    });

    assert.equal(actual, expected);
  });

  it("transforms calls inside conditional children", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = ready => myMacro(
          Wrapper({ children: ready ? Ready() : Loading() })
        )`,
      output: `
        export const Component = (ready) => (
          <Wrapper>{ready ? <Ready /> : <Loading />}</Wrapper>
        );`,
    });

    assert.equal(actual, expected);
  });
});
