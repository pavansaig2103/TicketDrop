function responseEnvelope(_req, res, next) {
  res.locals.ok = (data, meta = null, status = 200) =>
    res.status(status).json({ success: true, data, meta, error: null });
  next();
}
function errorHandler(err, _req, res, _next) {
  const status =
    err.status ||
    (err.name === "ZodError" ? 400 : err.code === 11000 ? 409 : 500);
  console.error(err.message);
  res.status(status).json({
    success: false,
    data: null,
    meta: null,
    error: {
      message: status === 500 ? "Request failed" : err.message,
      details: err.name === "ZodError" ? err.issues : undefined,
    },
  });
}

export { responseEnvelope, errorHandler };
