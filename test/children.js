const plugin = require("babel-plugin-macros");
const { assert } = require("chai");
const transform = require("./utils/babel-transform");

describe("Children", function() {
  it("turns a string children prop into a text child", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(Text({ children: 'Hello World' }))`,
      output: `
        export const Component = () => <Text>Hello World</Text>;`,
    });

    assert.equal(actual, expected);
  });

  it("turns a children array into multiple children with automatic keys", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(
          Wrapper({ children: [Foo(), Bar()] })
        )`,
      output: `
        export const Component = () => (
          <Wrapper>
            <Foo key={0} />
            <Bar key={1} />
          </Wrapper>
        );`,
    });

    assert.equal(actual, expected);
  });

  it("keeps an explicit key and only fills in the missing ones", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(
          Wrapper({ children: [Foo({ key: 'a' }), Bar()] })
        )`,
      output: `
        export const Component = () => (
          <Wrapper>
            <Foo key="a" />
            <Bar key={1} />
          </Wrapper>
        );`,
    });

    assert.equal(actual, expected);
  });

  it("does not add a key to a single child", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(Wrapper({ children: Foo() }))`,
      output: `
        export const Component = () => (
          <Wrapper>
            <Foo />
          </Wrapper>
        );`,
    });

    assert.equal(actual, expected);
  });

  it("leaves dynamic children as an expression", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = items => myMacro(Wrapper({ children: items }))`,
      output: `
        export const Component = (items) => <Wrapper>{items}</Wrapper>;`,
    });

    assert.equal(actual, expected);
  });

  it("falls back to an expression for strings that are unsafe as JSX text", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(Text({ children: 'a & b' }))`,
      output: `
        export const Component = () => <Text>{"a & b"}</Text>;`,
    });

    assert.equal(actual, expected);
  });

  it("flattens nested children arrays", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(
          Wrapper({ children: [[Foo()], [Bar(), Baz()]] })
        )`,
      output: `
        export const Component = () => (
          <Wrapper>
            <Foo key={0} />
            <Bar key={1} />
            <Baz key={2} />
          </Wrapper>
        );`,
    });

    assert.equal(actual, expected);
  });

  it("treats null children as no children", async () => {
    const { actual, expected } = await transform({
      plugin,
      filename: __filename,
      // language=JavaScript
      code: `
        import myMacro from '../index.macro.js'

        export const Component = () => myMacro(Wrapper({ children: null }))`,
      output: `
        export const Component = () => <Wrapper />;`,
    });

    assert.equal(actual, expected);
  });
});
