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
    isHidden: { type: Boolean, default: false },
    visibility: { type: String, enum: ["public", "hidden"] },
    points: { type: Number, required: true, min: 1 },
  },
  { timestamps: true },
);

testCaseSchema.pre("validate", function synchronizeVisibility() {
  if (typeof this.isHidden === "boolean") {
    this.visibility = this.isHidden ? "hidden" : "public";
  } else if (this.visibility) {
    this.isHidden = this.visibility === "hidden";
  }
});

module.exports = mongoose.model("TestCase", testCaseSchema);
