const Assessment = require("../models/Assessment");
const Attempt = require("../models/Attempt");
const Question = require("../models/Question");
const TestCase = require("../models/TestCase");

const createHttpError = (status, code, message) => {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
};

const listAvailableAssessments = async (req, res) => {
  const now = new Date();
  const assessments = await Assessment.find({
    status: "published",
    startsAt: { $lte: now },
    endsAt: { $gte: now },
  })
    .select("title instructions startsAt endsAt durationMinutes")
    .sort({ startsAt: 1 });

  res.status(200).json({ assessments });
};

const startAttempt = async (req, res) => {
  const assessment = await Assessment.findById(req.params.assessmentId);

  if (!assessment) {
    throw createHttpError(404, "ASSESSMENT_NOT_FOUND", "Assessment not found");
  }

  const now = new Date();

  if (
    assessment.status !== "published" ||
    now < assessment.startsAt ||
    now > assessment.endsAt
  ) {
    throw createHttpError(
      409,
      "ASSESSMENT_NOT_AVAILABLE",
      "The assessment is not currently available",
    );
  }

  let attempt = await Attempt.findOne({
    assessment: assessment.id,
    student: req.user.sub,
  });

  if (attempt) {
    if (attempt.status === "active" && attempt.endsAt <= now) {
      attempt.status = "expired";
      await attempt.save();
    }

    if (attempt.status === "active") {
      return res.status(200).json({ attempt, resumed: true });
    }

    throw createHttpError(
      409,
      "ATTEMPT_ALREADY_USED",
      "An attempt for this assessment already exists",
    );
  }

  const durationEnd = new Date(
    now.getTime() + assessment.durationMinutes * 60 * 1000,
  );
  const effectiveEnd = new Date(
    Math.min(durationEnd.getTime(), assessment.endsAt.getTime()),
  );

  attempt = await Attempt.create({
    assessment: assessment.id,
    student: req.user.sub,
    startedAt: now,
    endsAt: effectiveEnd,
  });

  return res.status(201).json({ attempt, resumed: false });
};

const getAttempt = async (req, res) => {
  const attempt = await Attempt.findOne({
    _id: req.params.attemptId,
    student: req.user.sub,
  });

  if (!attempt) {
    throw createHttpError(404, "ATTEMPT_NOT_FOUND", "Attempt not found");
  }

  const now = new Date();
  if (attempt.status === "active" && attempt.endsAt <= now) {
    attempt.status = "expired";
    await attempt.save();
  }

  const questions = await Question.find({
    assessment: attempt.assessment,
  }).sort({
    order: 1,
  });

  const publicCasesByQuestion = await TestCase.find({
    question: { $in: questions.map((question) => question.id) },
    $or: [{ isHidden: false }, { visibility: "public" }],
  }).sort({ createdAt: 1 });

  const publicCases = publicCasesByQuestion.reduce((grouped, testCase) => {
    const key = testCase.question.toString();
    grouped[key] = grouped[key] || [];
    grouped[key].push({
      _id: testCase.id,
      input: testCase.input,
      expectedOutput: testCase.expectedOutput,
      points: testCase.points,
    });
    return grouped;
  }, {});

  const safeQuestions = questions.map((question) => ({
    id: question.id,
    title: question.title,
    prompt: question.prompt,
    language: question.language,
    points: question.points,
    starterCode: question.starterCode,
    order: question.order,
    publicTestCases: publicCases[question.id] || [],
  }));

  res.status(200).json({
    attempt,
    questions: safeQuestions,
  });
};

const saveDraft = async (req, res) => {
  const attempt = await Attempt.findOne({
    _id: req.params.attemptId,
    student: req.user.sub,
  });

  if (!attempt) {
    throw createHttpError(404, "ATTEMPT_NOT_FOUND", "Attempt not found");
  }

  if (attempt.status !== "active") {
    throw createHttpError(
      409,
      "ATTEMPT_CLOSED",
      "The attempt is no longer active",
    );
  }

  if (attempt.endsAt <= new Date()) {
    attempt.status = "expired";
    await attempt.save();
    throw createHttpError(409, "ATTEMPT_EXPIRED", "The attempt has expired");
  }

  const question = await Question.findOne({
    _id: req.params.questionId,
    assessment: attempt.assessment,
  });

  if (!question) {
    throw createHttpError(404, "QUESTION_NOT_FOUND", "Question not found");
  }

  const existingDraft = attempt.drafts.find(
    (draft) => draft.question.toString() === question.id,
  );

  if (existingDraft) {
    existingDraft.code = req.body.code;
  } else {
    attempt.drafts.push({ question: question.id, code: req.body.code });
  }

  await attempt.save();

  res.status(200).json({
    draft: {
      question: question.id,
      code: req.body.code,
      updatedAt: new Date(),
    },
  });
};

module.exports = {
  listAvailableAssessments,
  startAttempt,
  getAttempt,
  saveDraft,
};
