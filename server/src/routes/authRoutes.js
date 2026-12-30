const express = require("express");
const { body } = require("express-validator");

const authController = require("../controllers/authController");
const authenticate = require("../middleware/authenticate");
const validateRequest = require("../middleware/validateRequest");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.post(
  "/login",
  [
    body("email").isEmail().normalizeEmail(),
    body("password").isString().isLength({ min: 8 }),
  ],
  validateRequest,
  asyncHandler(authController.login),
);

router.get("/me", authenticate, asyncHandler(authController.getCurrentUser));
router.post("/logout", authenticate, asyncHandler(authController.logout));

module.exports = router;
