const express = require("express");
const { body, param } = require("express-validator");

const assessmentController = require("../controllers/assessmentController");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const validateRequest = require("../middleware/validateRequest");

const router = express.Router();

router.use(authenticate, authorize("lecturer"));

router.get("/", assessmentController.listAssessments);

router.post(
  "/",
  [
    body("title").trim().isLength({ min: 3, max: 150 }),
    body("instructions").optional().isString().isLength({ max: 10000 }),
    body("startsAt").isISO8601().toDate(),
    body("endsAt").isISO8601().toDate(),
    body("durationMinutes").isInt({ min: 1, max: 1440 }),
    body("status").optional().isIn(["draft", "published", "closed"]),
  ],
  validateRequest,
  assessmentController.createAssessment,
);

router.get(
  "/:assessmentId",
  [param("assessmentId").isMongoId()],
  validateRequest,
  assessmentController.getAssessment,
);

router.patch(
  "/:assessmentId",
  [
    param("assessmentId").isMongoId(),
    body("title").optional().trim().isLength({ min: 3, max: 150 }),
    body("instructions").optional().isString().isLength({ max: 10000 }),
    body("startsAt").optional().isISO8601().toDate(),
    body("endsAt").optional().isISO8601().toDate(),
    body("durationMinutes").optional().isInt({ min: 1, max: 1440 }),
    body("status").optional().isIn(["draft", "published", "closed"]),
  ],
  validateRequest,
  assessmentController.updateAssessment,
);

router.delete(
  "/:assessmentId",
  [param("assessmentId").isMongoId()],
  validateRequest,
  assessmentController.deleteAssessment,
);

router.post(
  "/:assessmentId/questions",
  [
    param("assessmentId").isMongoId(),
    body("title").trim().isLength({ min: 3, max: 150 }),
    body("prompt").trim().isLength({ min: 1, max: 20000 }),
    body("language").optional().equals("python"),
    body("points").isInt({ min: 1, max: 1000 }),
    body("starterCode").optional().isString().isLength({ max: 50000 }),
    body("order").isInt({ min: 1 }),
  ],
  validateRequest,
  assessmentController.createQuestion,
);

router.get(
  "/:assessmentId/questions",
  [param("assessmentId").isMongoId()],
  validateRequest,
  assessmentController.listQuestions,
);

router.post(
  "/questions/:questionId/test-cases",
  [
    param("questionId").isMongoId(),
    body("input").optional().isString().isLength({ max: 100000 }),
    body("expectedOutput").isString().isLength({ min: 0, max: 100000 }),
    body("visibility").isIn(["public", "hidden"]),
    body("points").isInt({ min: 1, max: 1000 }),
  ],
  validateRequest,
  assessmentController.createTestCase,
);

router.get(
  "/questions/:questionId/test-cases",
  [param("questionId").isMongoId()],
  validateRequest,
  assessmentController.listTestCases,
);

module.exports = router;
