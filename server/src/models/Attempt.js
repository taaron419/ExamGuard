const mongoose = require("mongoose");

const draftSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Question",
      required: true,
    },
    code: { type: String, default: "", maxlength: 50000 },
  },
  { _id: false, timestamps: true },
);

const attemptSchema = new mongoose.Schema(
  {
    assessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Assessment",
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    startedAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ["active", "submitted", "expired"],
      default: "active",
    },
    drafts: { type: [draftSchema], default: [] },
  },
  { timestamps: true },
);

attemptSchema.index({ assessment: 1, student: 1 }, { unique: true });

module.exports = mongoose.model("Attempt", attemptSchema);
