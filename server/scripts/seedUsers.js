require("dotenv").config({
  path: require("path").join(__dirname, "..", ".env"),
});

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const User = require("../src/models/User");

const requiredEnvironment = [
  "MONGODB_URI",
  "SEED_LECTURER_EMAIL",
  "SEED_LECTURER_PASSWORD",
  "SEED_STUDENT_EMAIL",
  "SEED_STUDENT_PASSWORD",
];

const missingEnvironment = requiredEnvironment.filter(
  (name) => !process.env[name] || process.env[name].startsWith("replace-with-"),
);

if (missingEnvironment.length > 0) {
  throw new Error(
    `Missing or placeholder seed configuration: ${missingEnvironment.join(", ")}`,
  );
}

const seedUser = async ({ name, email, password, role }) => {
  const passwordHash = await bcrypt.hash(password, 12);
  await User.findOneAndUpdate(
    { email: email.toLowerCase() },
    { name, email: email.toLowerCase(), passwordHash, role },
    { upsert: true, new: true, runValidators: true },
  );
};

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  await seedUser({
    name: "ExamGuard Lecturer",
    email: process.env.SEED_LECTURER_EMAIL,
    password: process.env.SEED_LECTURER_PASSWORD,
    role: "lecturer",
  });

  await seedUser({
    name: "ExamGuard Student",
    email: process.env.SEED_STUDENT_EMAIL,
    password: process.env.SEED_STUDENT_PASSWORD,
    role: "student",
  });

  console.log("Development users seeded");
  await mongoose.disconnect();
};

seed().catch(async (error) => {
  console.error("Unable to seed users", error);
  await mongoose.disconnect();
  process.exit(1);
});
