const express = require("express");
const { body, param } = require("express-validator");

const assessmentController = require("../controllers/assessmentController");
const authenticate = require("../middleware/authenticate");
const authorize = require("../middleware/authorize");
const validateRequest = require("../middleware/validateRequest");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();

router.use(authenticate, authorize("lecturer"));

router.get("/", asyncHandler(assessmentController.listAssessments));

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
  asyncHandler(assessmentController.createAssessment),
);

router.get(
  "/:assessmentId",
  [param("assessmentId").isMongoId()],
  validateRequest,
  asyncHandler(assessmentController.getAssessment),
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
  asyncHandler(assessmentController.updateAssessment),
);

router.delete(
  "/:assessmentId",
  [param("assessmentId").isMongoId()],
  validateRequest,
  asyncHandler(assessmentController.deleteAssessment),
);

router.patch(
  "/:assessmentId/publish",
  [param("assessmentId").isMongoId()],
  validateRequest,
  asyncHandler(assessmentController.publishAssessment),
);

router.patch(
  "/:assessmentId/unpublish",
  [param("assessmentId").isMongoId()],
  validateRequest,
  asyncHandler(assessmentController.unpublishAssessment),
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
  asyncHandler(assessmentController.createQuestion),
);

router.get(
  "/:assessmentId/questions",
  [param("assessmentId").isMongoId()],
  validateRequest,
  asyncHandler(assessmentController.listQuestions),
);

const questionUpdateValidation = [
  param("assessmentId").isMongoId(),
  param("questionId").isMongoId(),
  body("title").optional().trim().isLength({ min: 3, max: 150 }),
  body("prompt").optional().trim().isLength({ min: 1, max: 20000 }),
  body("language").optional().equals("python"),
  body("points").optional().isInt({ min: 1, max: 1000 }),
  body("starterCode").optional().isString().isLength({ max: 50000 }),
  body("order").optional().isInt({ min: 1 }),
];

router.patch(
  "/:assessmentId/questions/:questionId",
  questionUpdateValidation,
  validateRequest,
  asyncHandler(assessmentController.updateQuestion),
);

router.put(
  "/:assessmentId/questions/:questionId",
  questionUpdateValidation,
  validateRequest,
  asyncHandler(assessmentController.updateQuestion),
);

router.delete(
  "/:assessmentId/questions/:questionId",
  [param("assessmentId").isMongoId(), param("questionId").isMongoId()],
  validateRequest,
  asyncHandler(assessmentController.deleteQuestion),
);

router.post(
  "/:assessmentId/questions/:questionId/test-cases",
  [
    param("assessmentId").isMongoId(),
    param("questionId").isMongoId(),
    body("input").optional().isString().isLength({ max: 100000 }),
    body("expectedOutput").isString().isLength({ min: 0, max: 100000 }),
    body("isHidden").optional().isBoolean(),
    body("visibility").optional().isIn(["public", "hidden"]),
    body("points").isInt({ min: 1, max: 1000 }),
  ],
  validateRequest,
  asyncHandler(assessmentController.createTestCase),
);

router.get(
  "/:assessmentId/questions/:questionId/test-cases",
  [param("assessmentId").isMongoId(), param("questionId").isMongoId()],
  validateRequest,
  asyncHandler(assessmentController.listTestCases),
);

const testCaseUpdateValidation = [
  param("assessmentId").isMongoId(),
  param("questionId").isMongoId(),
  param("testCaseId").isMongoId(),
  body("input").optional().isString().isLength({ max: 100000 }),
  body("expectedOutput").optional().isString().isLength({ max: 100000 }),
  body("isHidden").optional().isBoolean(),
  body("visibility").optional().isIn(["public", "hidden"]),
  body("points").optional().isInt({ min: 1, max: 1000 }),
];

router.patch(
  "/:assessmentId/questions/:questionId/test-cases/:testCaseId",
  testCaseUpdateValidation,
  validateRequest,
  asyncHandler(assessmentController.updateTestCase),
);

router.put(
  "/:assessmentId/questions/:questionId/test-cases/:testCaseId",
  testCaseUpdateValidation,
  validateRequest,
  asyncHandler(assessmentController.updateTestCase),
);

router.delete(
  "/:assessmentId/questions/:questionId/test-cases/:testCaseId",
  [
    param("assessmentId").isMongoId(),
    param("questionId").isMongoId(),
    param("testCaseId").isMongoId(),
  ],
  validateRequest,
  asyncHandler(assessmentController.deleteTestCase),
);

module.exports = router;
