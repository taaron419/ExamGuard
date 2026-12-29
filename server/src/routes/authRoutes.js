const express = require("express");
const { body } = require("express-validator");

const authController = require("../controllers/authController");
const authenticate = require("../middleware/authenticate");
const validateRequest = require("../middleware/validateRequest");

const router = express.Router();

router.post(
  "/login",
  [
    body("email").isEmail().normalizeEmail(),
    body("password").isString().isLength({ min: 8 }),
  ],
  validateRequest,
  authController.login,
);

router.get("/me", authenticate, authController.getCurrentUser);

module.exports = router;
