const jwt = require("jsonwebtoken");

const authenticate = (req, res, next) => {
  const token = req.cookies && req.cookies.examguard_token;

  if (!token) {
    return res.status(401).json({
      error: { code: "UNAUTHENTICATED", message: "Authentication required" },
    });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (error) {
    return res.status(401).json({
      error: {
        code: "INVALID_TOKEN",
        message: "The access token is invalid or expired",
      },
    });
  }
};

module.exports = authenticate;
