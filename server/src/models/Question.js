const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    assessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Assessment",
      required: true,
    },
    title: { type: String, required: true, trim: true },
    prompt: { type: String, required: true },
    language: {
      type: String,
      enum: ["python"],
      default: "python",
      required: true,
    },
    points: { type: Number, required: true, min: 1 },
    starterCode: { type: String, default: "" },
    order: { type: Number, required: true, min: 1 },
  },
  { timestamps: true },
);

questionSchema.index({ assessment: 1, order: 1 }, { unique: true });

module.exports = mongoose.model("Question", questionSchema);
