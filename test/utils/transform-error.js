const transform = require("./babel-transform");

// Runs the transform and returns the error it threw, or `null` when it passed.
module.exports = async (options) => {
  try {
    await transform(options);
  } catch (error) {
    return error;
  }

  return null;
};
