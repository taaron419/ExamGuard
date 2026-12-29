const mongoose = require("mongoose");

const testCaseSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
      required: true,
    },
    input: { type: String, default: "" },
    expectedOutput: { type: String, required: true },
    visibility: { type: String, enum: ["public", "hidden"], required: true },
    points: { type: Number, required: true, min: 1 },
  },
  { timestamps: true },
);

module.exports = mongoose.model("TestCase", testCaseSchema);
