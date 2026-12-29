const mongoose = require("mongoose");

const assessmentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    instructions: { type: String, default: "" },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    durationMinutes: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ["draft", "published", "closed"],
      default: "draft",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

assessmentSchema.pre("validate", function validateWindow() {
  if (this.endsAt <= this.startsAt) {
    this.invalidate("endsAt", "endsAt must be after startsAt");
  }
});

module.exports = mongoose.model("Assessment", assessmentSchema);
