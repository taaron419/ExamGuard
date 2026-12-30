# ExamGuard API

This is the Express API for the ExamGuard MVP. It uses Node.js, Express, MongoDB/Mongoose, JWT authentication, and an MVC-style server organization.

## Current implementation

Working API areas:

- Health check.
- Lecturer/student login and authenticated-user lookup.
- Lecturer-owned assessment, question, and test-case management.
- Student discovery of available published assessments.
- Timed attempt creation and resumption.
- Student attempt readback with questions and public test cases only.
- Student draft saving with ownership and expiry checks.

Not implemented yet:

- Python submission execution.
- Redis/BullMQ queue and worker.
- Docker sandbox.
- Hidden-test evaluation and automatic grading.
- Lecturer gradebook.
- React/Monaco client.

## WSL setup

```bash
cd ~/projects/ExamGuard/server
npm install
cp .env.example .env
```

Edit `.env` and replace every `replace-with-*` value. Set `JWT_SECRET` to a long random value and use development-only credentials for the seed users.

The seed script does not contain hard-coded passwords or create users when `.env` is not configured. `npm run seed:users` reads `SEED_LECTURER_EMAIL`, `SEED_LECTURER_PASSWORD`, `SEED_STUDENT_EMAIL`, and `SEED_STUDENT_PASSWORD`, hashes the passwords, and creates or updates one lecturer and one student account. Re-running the script updates the matching accounts.

Start MongoDB, seed the development users, and start the API:

```bash
npm run seed:users
npm run dev
```

The seed command intentionally fails if required seed values are missing or still begin with `replace-with-`. MongoDB must be available locally or through `MONGODB_URI` in `.env`. For a separate MongoDB container:

```bash
docker run --name examguard-mongo -d -p 27017:27017 mongo:8
```

Do not run the database command until Docker Desktop and WSL integration are configured.

## Postman health check

Start the API, then send:

```text
GET http://localhost:3000/api/health
```

Expected response:

```json
{
  "status": "ok",
  "service": "examguard-api"
}
```

## Postman setup

Use these fixed local URLs and Postman variables:

- API base: `http://localhost:3000/api`
- `lecturerToken`: saved from the lecturer login response
- `studentToken`: saved from the student login response

Do not change the host or port. Run `POST http://localhost:3000/api/auth/login` and save the returned `token` into `lecturerToken` or `studentToken`. Send authenticated requests with:

```text
Authorization: Bearer {{lecturerToken}}
```

or:

```text
Authorization: Bearer {{studentToken}}
```

## Implemented endpoints

These endpoints are registered in the current Express application. The listed route is relative to `http://localhost:3000/api`.

| Method   | Full local URL                                                                       | Access          | Purpose                                                       |
| -------- | ------------------------------------------------------------------------------------ | --------------- | ------------------------------------------------------------- |
| `GET`    | `http://localhost:3000/api/health`                                                   | Public          | Confirm API process is running.                               |
| `POST`   | `http://localhost:3000/api/auth/login`                                               | Public          | Authenticate a seeded lecturer or student and receive JWT.    |
| `GET`    | `http://localhost:3000/api/auth/me`                                                  | Authenticated   | Return JWT claims for the current user.                       |
| `GET`    | `http://localhost:3000/api/assessments`                                              | Lecturer        | List assessments owned by the lecturer.                       |
| `POST`   | `http://localhost:3000/api/assessments`                                              | Lecturer        | Create an assessment.                                         |
| `GET`    | `http://localhost:3000/api/assessments/:assessmentId`                                | Lecturer, owner | Read an assessment and its questions.                         |
| `PATCH`  | `http://localhost:3000/api/assessments/:assessmentId`                                | Lecturer, owner | Update an assessment.                                         |
| `DELETE` | `http://localhost:3000/api/assessments/:assessmentId`                                | Lecturer, owner | Delete an assessment, its questions, and test cases.          |
| `POST`   | `http://localhost:3000/api/assessments/:assessmentId/questions`                      | Lecturer, owner | Create a Python question.                                     |
| `GET`    | `http://localhost:3000/api/assessments/:assessmentId/questions`                      | Lecturer, owner | List questions for an owned assessment.                       |
| `PATCH`  | `http://localhost:3000/api/assessments/:assessmentId/questions/:questionId`          | Lecturer, owner | Partially update a question.                                  |
| `PUT`    | `http://localhost:3000/api/assessments/:assessmentId/questions/:questionId`          | Lecturer, owner | Update a question with the same supported fields.             |
| `DELETE` | `http://localhost:3000/api/assessments/:assessmentId/questions/:questionId`          | Lecturer, owner | Delete a question and all of its test cases.                  |
| `POST`   | `http://localhost:3000/api/assessments/questions/:questionId/test-cases`             | Lecturer, owner | Create a public or hidden test case.                          |
| `GET`    | `http://localhost:3000/api/assessments/questions/:questionId/test-cases`             | Lecturer, owner | List all test cases for an owned question.                    |
| `PATCH`  | `http://localhost:3000/api/assessments/questions/:questionId/test-cases/:testCaseId` | Lecturer, owner | Partially update a test case.                                 |
| `PUT`    | `http://localhost:3000/api/assessments/questions/:questionId/test-cases/:testCaseId` | Lecturer, owner | Update a test case with the same supported fields.            |
| `DELETE` | `http://localhost:3000/api/assessments/questions/:questionId/test-cases/:testCaseId` | Lecturer, owner | Delete a test case.                                           |
| `GET`    | `http://localhost:3000/api/student/assessments`                                      | Student         | List currently available published assessments.               |
| `POST`   | `http://localhost:3000/api/student/assessments/:assessmentId/attempts`               | Student         | Start or resume a timed attempt.                              |
| `GET`    | `http://localhost:3000/api/student/attempts/:attemptId`                              | Student, owner  | Read attempt, questions, starter code, and public test cases. |
| `PUT`    | `http://localhost:3000/api/student/attempts/:attemptId/drafts/:questionId`           | Student, owner  | Save or update code for one question.                         |

`POST /auth/login` request:

```json
{
  "email": "lecturer@example.com",
  "password": "replace-with-a-development-password"
}
```

Use the returned JWT in authenticated requests. A valid token does not grant another role's access.

### Lecturer assessment flow

1. `POST /assessments` creates an assessment.
2. Save `_id` from the response as `assessmentId`.
3. `POST /assessments/:assessmentId/questions` creates a Python question.
4. Save `_id` from the question response as `questionId`.
5. `POST /assessments/questions/:questionId/test-cases` creates public and hidden cases.
6. `GET /assessments/:assessmentId` reads the assessment and questions.
7. `GET /assessments/questions/:questionId/test-cases` lists all cases to the lecturer.

Example assessment body:

```json
{
  "title": "Python Fundamentals",
  "instructions": "Solve every question using Python.",
  "startsAt": "2026-12-30T09:00:00Z",
  "endsAt": "2026-12-30T11:00:00Z",
  "durationMinutes": 90,
  "status": "draft"
}
```

Example question body:

```json
{
  "title": "Add Two Numbers",
  "prompt": "Read two integers and print their sum.",
  "language": "python",
  "points": 10,
  "starterCode": "a, b = map(int, input().split())\nprint(a + b)",
  "order": 1
}
```

Example test-case body:

```json
{
  "input": "2 3\n",
  "expectedOutput": "5",
  "visibility": "public",
  "points": 5
}
```

Do not use the seed lecturer password in shared or production environments.

An assessment can contain multiple questions. Repeat `POST /assessments/:assessmentId/questions` with a different question `order` value to create another question. The question `order` must be unique within the assessment.

To update an existing question, use either:

```http
PATCH http://localhost:3000/api/assessments/:assessmentId/questions/:questionId
Authorization: Bearer {{lecturerToken}}
Content-Type: application/json

{
  "title": "Updated title",
  "points": 15
}
```

or the equivalent `PUT` URL and body. The update route checks that the question belongs to the supplied assessment and that the assessment is owned by the authenticated lecturer.

### Student timed-attempt flow

Create a lecturer assessment with `status: "published"`, and choose `startsAt`/`endsAt` values that include the current time. The student account must have the `student` role.

Postman variables:

- `studentToken`: saved from the student login response
- `assessmentId`: saved from the available-assessment response
- `attemptId`: saved from the start/resume-attempt response
- `questionId`: saved from the attempt response

#### 1. Student login

```http
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "student@example.com",
  "password": "replace-with-a-development-password"
}
```

Save `token` to `studentToken`.

#### 2. List available assessments

```http
GET http://localhost:3000/api/student/assessments
Authorization: Bearer {{studentToken}}
```

The response has this shape:

```json
{
  "assessments": [
    {
      "_id": "assessment-id",
      "title": "Python Fundamentals",
      "instructions": "Solve every question using Python.",
      "startsAt": "2026-12-29T09:00:00.000Z",
      "endsAt": "2026-12-29T11:00:00.000Z",
      "durationMinutes": 90
    }
  ]
}
```

Save an assessment `_id` to `assessmentId`.

#### 3. Start or resume an attempt

```http
POST http://localhost:3000/api/student/assessments/{{assessmentId}}/attempts
Authorization: Bearer {{studentToken}}
```

A new attempt returns `201` and `resumed: false`. A later call for the same assessment returns `200` and `resumed: true` while the attempt is active.

Save `attempt._id` to `attemptId`.

The attempt deadline is the earlier of:

- `startedAt + durationMinutes`, or
- the assessment's `endsAt`.

The server calculates both values and rejects a client-provided attempt time.

#### 4. Read the attempt

```http
GET http://localhost:3000/api/student/attempts/{{attemptId}}
Authorization: Bearer {{studentToken}}
```

This returns `attempt` and `questions`. Each question includes its starter code and public test cases. Save a question `_id` to `questionId`.

Hidden test inputs and expected outputs are not returned.

#### 5. Save a draft

```http
PUT http://localhost:3000/api/student/attempts/{{attemptId}}/drafts/{{questionId}}
Authorization: Bearer {{studentToken}}
Content-Type: application/json

{
  "code": "a, b = map(int, input().split())\nprint(a + b)"
}
```

A saved draft returns `200`. Repeating the request updates the existing draft for the same question.

The server rejects saving when:

- the attempt is not owned by the authenticated student;
- the attempt is expired or submitted;
- the question does not belong to the attempt's assessment;
- the code exceeds 50,000 characters.

The attempt response and draft endpoints do not submit code for execution. Submission queue, public-run execution, hidden-test execution, and grading are not implemented yet.

## Not implemented endpoints

The following API areas are still planned and will return `404` until routes are added. Do not include them in current Postman success tests:

- `POST /submissions`: queue a public run or final submission.
- `GET /submissions/:submissionId`: read submission/job status and permitted results.
- Lecturer gradebook and attempt result routes.
- Public-run routes that execute code.
- Hidden-test execution routes.
- Submission result and score routes.
- CSV export and analytics routes.

The React client, Redis/BullMQ queue, worker, Docker sandbox, grading, and gradebook are also not implemented. The README's endpoint table above is the current route inventory, not a complete two-week final API.

## Available scripts

- `npm run dev`: start the API with Node's watch mode.
- `npm start`: start the API normally.
- `npm run seed:users`: create or update development lecturer and student users from `.env`.
- `npm run check`: check JavaScript entry-point syntax.

## Foundation structure

- `src/app.js`: Express middleware and route registration.
- `src/server.js`: environment loading, MongoDB startup, HTTP listener, and shutdown.
- `src/config/database.js`: Mongoose database connection.
- `src/routes`: Express route modules.
- `src/controllers`: HTTP request handlers.
- `src/middleware`: not-found and error handling.
