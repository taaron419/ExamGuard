const Assessment = require("../models/Assessment");
const Question = require("../models/Question");
const TestCase = require("../models/TestCase");

const findOwnedAssessment = async (assessmentId, userId) => {
  const assessment = await Assessment.findOne({
    _id: assessmentId,
    createdBy: userId,
  });

  if (!assessment) {
    const error = new Error("Assessment not found");
    error.status = 404;
    error.code = "ASSESSMENT_NOT_FOUND";
    throw error;
  }

  return assessment;
};

const listAssessments = async (req, res) => {
  const assessments = await Assessment.find({ createdBy: req.user.sub }).sort({
    createdAt: -1,
  });
  res.status(200).json({ assessments });
};

const createAssessment = async (req, res) => {
  const assessment = await Assessment.create({
    ...req.body,
    createdBy: req.user.sub,
  });

  res.status(201).json({ assessment });
};

const getAssessment = async (req, res) => {
  const assessment = await findOwnedAssessment(
    req.params.assessmentId,
    req.user.sub,
  );
  const questions = await Question.find({ assessment: assessment.id }).sort({
    order: 1,
  });
  res.status(200).json({ assessment, questions });
};

const updateAssessment = async (req, res) => {
  const assessment = await findOwnedAssessment(
    req.params.assessmentId,
    req.user.sub,
  );

  Object.assign(assessment, req.body);
  await assessment.save();

  res.status(200).json({ assessment });
};

const deleteAssessment = async (req, res) => {
  const assessment = await findOwnedAssessment(
    req.params.assessmentId,
    req.user.sub,
  );
  const questionIds = await Question.distinct("_id", {
    assessment: assessment.id,
  });

  await TestCase.deleteMany({ question: { $in: questionIds } });
  await Question.deleteMany({ assessment: assessment.id });
  await assessment.deleteOne();

  res.status(204).send();
};

const publishAssessment = async (req, res) => {
  const assessment = await findOwnedAssessment(
    req.params.assessmentId,
    req.user.sub,
  );

  assessment.status = "published";
  await assessment.save();

  res.status(200).json({ assessment });
};

const unpublishAssessment = async (req, res) => {
  const assessment = await findOwnedAssessment(
    req.params.assessmentId,
    req.user.sub,
  );

  assessment.status = "draft";
  await assessment.save();

  res.status(200).json({ assessment });
};

const createQuestion = async (req, res) => {
  await findOwnedAssessment(req.params.assessmentId, req.user.sub);

  const question = await Question.create({
    ...req.body,
    assessment: req.params.assessmentId,
  });

  res.status(201).json({ question });
};

const listQuestions = async (req, res) => {
  await findOwnedAssessment(req.params.assessmentId, req.user.sub);
  const questions = await Question.find({
    assessment: req.params.assessmentId,
  }).sort({ order: 1 });
  res.status(200).json({ questions });
};

const updateQuestion = async (req, res) => {
  const question = await Question.findById(req.params.questionId);

  if (!question) {
    const error = new Error("Question not found");
    error.status = 404;
    error.code = "QUESTION_NOT_FOUND";
    throw error;
  }

  await findOwnedAssessment(question.assessment, req.user.sub);

  if (question.assessment.toString() !== req.params.assessmentId) {
    const error = new Error("Question does not belong to this assessment");
    error.status = 404;
    error.code = "QUESTION_NOT_FOUND";
    throw error;
  }

  Object.assign(question, req.body);
  await question.save();

  res.status(200).json({ question });
};

const deleteQuestion = async (req, res) => {
  const question = await Question.findById(req.params.questionId);

  if (!question) {
    const error = new Error("Question not found");
    error.status = 404;
    error.code = "QUESTION_NOT_FOUND";
    throw error;
  }

  await findOwnedAssessment(question.assessment, req.user.sub);

  if (question.assessment.toString() !== req.params.assessmentId) {
    const error = new Error("Question does not belong to this assessment");
    error.status = 404;
    error.code = "QUESTION_NOT_FOUND";
    throw error;
  }

  await TestCase.deleteMany({ question: question.id });
  await question.deleteOne();

  res.status(204).send();
};

const findOwnedQuestion = async (req) => {
  const assessment = await findOwnedAssessment(
    req.params.assessmentId,
    req.user.sub,
  );
  const question = await Question.findById(req.params.questionId);

  if (!question) {
    const error = new Error("Question not found");
    error.status = 404;
    error.code = "QUESTION_NOT_FOUND";
    throw error;
  }

  if (question.assessment.toString() !== assessment.id) {
    const error = new Error("Question does not belong to this assessment");
    error.status = 404;
    error.code = "QUESTION_NOT_FOUND";
    throw error;
  }

  return question;
};

const createTestCase = async (req, res) => {
  const question = await findOwnedQuestion(req);
  const isHidden =
    typeof req.body.isHidden === "boolean"
      ? req.body.isHidden
      : req.body.visibility === "hidden";

  const testCase = await TestCase.create({
    input: req.body.input || "",
    expectedOutput: req.body.expectedOutput,
    isHidden,
    visibility: isHidden ? "hidden" : "public",
    points: req.body.points,
    question: question.id,
  });

  res.status(201).json({ testCase });
};

const listTestCases = async (req, res) => {
  const question = await findOwnedQuestion(req);
  const testCases = await TestCase.find({ question: question.id }).sort({
    createdAt: 1,
  });
  res.status(200).json({ testCases });
};

const findOwnedTestCase = async (req) => {
  const testCase = await TestCase.findById(req.params.testCaseId);

  if (!testCase) {
    const error = new Error("Test case not found");
    error.status = 404;
    error.code = "TEST_CASE_NOT_FOUND";
    throw error;
  }

  const question = await findOwnedQuestion(req);

  if (testCase.question.toString() !== question.id) {
    const error = new Error("Test case does not belong to this question");
    error.status = 404;
    error.code = "TEST_CASE_NOT_FOUND";
    throw error;
  }

  return testCase;
};

const updateTestCase = async (req, res) => {
  const testCase = await findOwnedTestCase(req);
  const updates = { ...req.body };

  if (typeof updates.isHidden === "boolean") {
    updates.visibility = updates.isHidden ? "hidden" : "public";
  } else if (updates.visibility) {
    updates.isHidden = updates.visibility === "hidden";
  }

  Object.assign(testCase, updates);
  await testCase.save();
  res.status(200).json({ testCase });
};

const deleteTestCase = async (req, res) => {
  const testCase = await findOwnedTestCase(req);
  await testCase.deleteOne();
  res.status(204).send();
};

module.exports = {
  listAssessments,
  createAssessment,
  getAssessment,
  updateAssessment,
  deleteAssessment,
  publishAssessment,
  unpublishAssessment,
  createQuestion,
  listQuestions,
  updateQuestion,
  deleteQuestion,
  createTestCase,
  listTestCases,
  updateTestCase,
  deleteTestCase,
};
