const errorHandler = (err, req, res, next) => {
  const status = Number.isInteger(err.status) ? err.status : 500;

  if (process.env.NODE_ENV !== "test") {
    console.error(err);
  }

  res.status(status).json({
    error: {
      code: err.code || "INTERNAL_ERROR",
      message: status === 500 ? "An unexpected error occurred" : err.message,
    },
  });
};

module.exports = errorHandler;
