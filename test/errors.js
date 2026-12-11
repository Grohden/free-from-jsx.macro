const plugin = require("babel-plugin-macros");
const { assert } = require("chai");
const transformError = require("./utils/transform-error");

const base = {
  plugin,
  filename: __filename,
  output: "",
};

const expectError = async (code) => {
  const error = await transformError({ ...base, code });

  assert.isNotNull(error, "expected the macro to throw");
  return error;
};

describe("Errors", function() {
  it("rejects more than one macro argument", async () => {
    const error = await expectError(`
      import myMacro from '../index.macro.js'
      myMacro(Foo(), Bar())`);

    assert.match(error.message, /exactly one argument \(got 2\)/);
  });

  it("rejects an argument that is not a component call", async () => {
    const error = await expectError(`
      import myMacro from '../index.macro.js'
      myMacro(Foo)`);

    assert.match(error.message, /must be a component call/);
  });

  it("rejects using the macro without calling it", async () => {
    const error = await expectError(`
      import myMacro from '../index.macro.js'
      const macro = myMacro`);

    assert.match(error.message, /must be called directly/);
  });

  it("rejects named imports", async () => {
    const error = await expectError(`
      import { ffj } from '../index.macro.js'
      ffj(Foo())`);

    assert.match(error.message, /Only the default import is supported/);
  });

  it("rejects computed attribute names", async () => {
    const error = await expectError(`
      import myMacro from '../index.macro.js'
      myMacro(Foo({ [key]: 1 }))`);

    assert.match(error.message, /Computed attribute names are not supported/);
  });

  it("rejects numeric attribute keys", async () => {
    const error = await expectError(`
      import myMacro from '../index.macro.js'
      myMacro(Foo({ 1: 'a' }))`);

    assert.match(error.message, /identifier or string literal keys/);
  });

  it("rejects invalid JSX attribute names", async () => {
    const error = await expectError(`
      import myMacro from '../index.macro.js'
      myMacro(Foo({ 'bad name': 1 }))`);

    assert.match(error.message, /not a valid JSX attribute name/);
  });

  it("rejects spreads inside children arrays", async () => {
    const error = await expectError(`
      import myMacro from '../index.macro.js'
      myMacro(Foo({ children: [...items] }))`);

    assert.match(error.message, /Spread elements are not supported in children arrays/);
  });

  it("rejects children passed both ways", async () => {
    const error = await expectError(`
      import myMacro from '../index.macro.js'
      myMacro(Foo({ children: [A()] }, B()))`);

    assert.match(error.message, /either through the `children` prop or as positional arguments/);
  });

  it("rejects a duplicate children prop", async () => {
    const error = await expectError(`
      import myMacro from '../index.macro.js'
      myMacro(Foo({ children: [A()], children: [B()] }))`);

    assert.match(error.message, /Duplicate `children` prop/);
  });

  it("rejects children passed both ways even with an empty children array", async () => {
    const error = await expectError(`
      import myMacro from '../index.macro.js'
      myMacro(Foo({ children: [] }, B()))`);

    assert.match(error.message, /either through the `children` prop or as positional arguments/);
  });
});
