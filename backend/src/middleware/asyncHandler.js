/** Converts rejected async controller promises into Express error middleware calls. */
function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export { asyncHandler };
