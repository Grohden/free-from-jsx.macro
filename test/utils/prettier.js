const path = require("path");
const prettier = require("prettier");

const configByDir = new Map();

async function getConfig(dir) {
  if (!configByDir.has(dir)) {
    configByDir.set(dir, await prettier.resolveConfig(dir));
  }
  return configByDir.get(dir);
}

module.exports = async (
  code,
  {
    cwd = process.cwd(),
    filename = path.join(cwd, "macro-test.js"),
    config,
  } = {},
) => {
  return prettier.format(code, {
    filepath: filename,
    ...(config ?? (await getConfig(cwd))),
  });
};
