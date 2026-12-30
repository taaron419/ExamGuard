const express = require("express");
const { body, param } = require("express-validator");

const studentController = require("../controllers/studentController");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const validateRequest = require("../middleware/validateRequest");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.use(authenticate, authorize("student"));

router.get(
  "/assessments",
  asyncHandler(studentController.listAvailableAssessments),
);

router.post(
  "/assessments/:assessmentId/attempts",
  [param("assessmentId").isMongoId()],
  validateRequest,
  asyncHandler(studentController.startAttempt),
);

router.get(
  "/attempts/:attemptId",
  [param("attemptId").isMongoId()],
  validateRequest,
  asyncHandler(studentController.getAttempt),
);

router.put(
  "/attempts/:attemptId/drafts/:questionId",
  [
    param("attemptId").isMongoId(),
    param("questionId").isMongoId(),
    body("code").isString().isLength({ max: 50000 }),
  ],
  validateRequest,
  asyncHandler(studentController.saveDraft),
);

module.exports = router;
