# ExamGuard

ExamGuard is a web-based programming assessment platform for university computer science courses. It is intended to let lecturers create timed coding tests and automatically grade student submissions, while keeping untrusted code execution away from the web application and host system.

> **Project status:** API foundation, authentication, lecturer assessment management, and the student timed-attempt flow are implemented. The React client, queue, Docker execution worker, automated grading, and gradebook are not implemented yet.

## Current Implementation

The server currently provides:

- Express application startup and MongoDB connection.
- Health, authentication, lecturer, and student API routes.
- JWT authentication and lecturer/student role authorization.
- Lecturer-owned assessment, question, and test-case management.
- Published-assessment discovery for students.
- Server-calculated attempt windows and unique student/assessment attempts.
- Student attempt readback with questions and public test cases only.
- Per-question draft saving with ownership and expiry checks.
- Centralized validation, 404 handling, and error responses.

The API does not yet execute Python, run hidden test cases, calculate grades, or provide a browser client.

## MVP Goal

Build a working Python-first assessment flow that supports:

- Questions with public and hidden test cases.
- Student sign-in and timed assessment sessions.
- An in-browser code editor and Python submissions.
- Asynchronous execution in isolated containers with resource limits.
- Automatic grading and a lecturer-facing gradebook.

The initial milestone is planned for two weeks. Keep the first implementation focused on this end-to-end flow before adding optional or research features.

## Users

- **Lecturer or teaching assistant:** creates assessments, questions, test cases, and reviews scores.
- **Student:** starts an available assessment, writes and tests code, and submits before time expires.

## Scope

### In the MVP

1. Lecturer and student accounts with role-based access.
2. Assessment and question management.
3. Public and hidden Python test cases.
4. Browser editor, draft saving, and submission.
5. A queue-backed worker that runs each submission in a restricted container.
6. Per-test-case results, total score, and a gradebook.
7. API verification through Postman.

### Later milestones

These are in the wider project proposal, not prerequisites for the first MVP:

- Structural similarity detection and side-by-side review using Tree-sitter and Winnowing.
- C++ and JavaScript execution.
- CSV export and assessment analytics.
- Comparison of plagiarism-detection results against JPlag.

## Proposed Technology

| Area                    | Technology           | Responsibility                                                                                |
| ----------------------- | -------------------- | --------------------------------------------------------------------------------------------- |
| Web client              | React                | Lecturer and student views, assessment flow, editor integration                               |
| Code editor             | Monaco Editor        | In-browser editing for Python answers                                                         |
| API                     | Node.js and Express  | Authentication, authorization, validation, and REST endpoints                                 |
| Backend pattern         | MVC                  | Models represent persisted data; controllers handle HTTP requests; views are the React client |
| Database                | MongoDB              | Users, assessments, questions, test cases, attempts, and results                              |
| Job queue               | BullMQ and Redis     | Buffer execution jobs and limit worker concurrency                                            |
| Execution               | Docker on Linux      | Run student code in short-lived, resource-restricted containers                               |
| API testing             | Postman              | Exercise endpoints and role-specific workflows                                                |
| Development environment | WSL Linux on Windows | Run project tooling and Linux-based container workflows                                       |

The API uses MVC at the server boundary. React is the presentation layer; it is not an Express server-side template view. Keep domain logic in services rather than embedding it in route handlers or controllers.

## Architecture

```mermaid
flowchart LR
    Browser[React client and Monaco] -->|HTTPS / REST| API[Express API]
    API --> DB[(MongoDB)]
    API -->|enqueue run| Redis[(Redis / BullMQ)]
    Redis --> Worker[Execution worker]
    Worker -->|create restricted job container| Docker[Docker on isolated Linux host]
    Worker -->|persist result| DB
    Browser -->|poll result status| API
```

### Request and execution flow

1. A lecturer creates an assessment, questions, and test cases through the client.
2. A student starts an assessment. The server records the start and end times and provides the questions and public examples.
3. The student edits code in the browser. Drafts are saved against the student's attempt.
4. A public run or final submission is validated by the API. The API stores the submission and enqueues an execution job; it does not execute student code itself.
5. A worker claims the job and runs the code in a fresh container. Public runs receive public test cases; final submissions are evaluated against the configured hidden cases as well.
6. The worker stores bounded output and per-case outcomes, calculates the score, and marks the job complete.
7. The student sees permitted feedback. The lecturer can view the gradebook and more detailed results according to their role.

### Implemented backend layout

```text
server/
  src/
    app.js
    server.js
    config/
      database.js
    models/
      User.js
      Assessment.js
      Question.js
      TestCase.js
      Attempt.js
    routes/
      healthRoutes.js
      authRoutes.js
      assessmentRoutes.js
      studentRoutes.js
    controllers/
      healthController.js
      authController.js
      assessmentController.js
      studentController.js
    middleware/
      authenticate.js
      authorize.js
      validateRequest.js
      asyncHandler.js
      errorHandler.js
      notFoundHandler.js
  scripts/
    seedUsers.js
client/
  src/
    components/
    pages/
    services/
    hooks/
```

This is a suggested starting layout, not a requirement to create every directory immediately. Keep Express routes thin: routes map URLs to middleware and controllers; controllers translate HTTP input and output; services implement assessment, grading, and queue workflows; models own database schemas and persistence.

## Core Data Concepts

These are logical entities. Field names and schema details can be finalized during implementation.

- **User:** identity, password hash or external identity, and role (`lecturer` or `student`). Never store plaintext passwords.
- **Assessment:** title, instructions, availability window, duration, status, and creator.
- **Question:** assessment reference, prompt, language, points, starter code, and ordering.
- **TestCase:** question reference, input, expected output, visibility (`public` or `hidden`), and optional points/weight. Hidden inputs and expected outputs must not be sent to student-facing endpoints.
- **Attempt:** student and assessment references, start/end timestamps, status, and saved question drafts.
- **Submission:** attempt and question references, source code, language, submission time, execution status, and grading summary.
- **TestResult:** submission and test-case references, pass/fail or execution status, duration, bounded output, and awarded points. Student-facing responses should omit hidden test data.

Use server-side checks for assessment timing and ownership. Do not rely on a browser clock, a disabled button, or client-supplied role/score values as an authorization or grading decision.

## API Outline

The exact routes are to be established with the implementation. A possible REST surface is:

| Method | Example route                                 | Purpose                                                |
| ------ | --------------------------------------------- | ------------------------------------------------------ |
| `POST` | `/api/auth/login`                             | Authenticate a user                                    |
| `GET`  | `/api/assessments`                            | List assessments available to the signed-in user       |
| `POST` | `/api/assessments`                            | Create an assessment (lecturer)                        |
| `GET`  | `/api/assessments/:assessmentId`              | Read assessment details permitted for the current role |
| `POST` | `/api/assessments/:assessmentId/questions`    | Add a question (lecturer)                              |
| `POST` | `/api/attempts`                               | Start an attempt for an available assessment           |
| `PUT`  | `/api/attempts/:attemptId/drafts/:questionId` | Save a student's draft                                 |
| `POST` | `/api/submissions`                            | Queue a public run or final submission                 |
| `GET`  | `/api/submissions/:submissionId`              | Read execution status and permitted results            |
| `GET`  | `/api/assessments/:assessmentId/gradebook`    | Read assessment results (lecturer)                     |

Return an accepted response for queued work (commonly HTTP `202`) with an identifier the client can use to request status. Validate request bodies and ownership on the server. These routes are design suggestions, not existing endpoints.

## Grading Behavior

- Each test case has a defined score or weight; a question score is derived from its cases and capped at the question's points.
- The server, not the browser, calculates and stores scores.
- Output comparison rules (for example, exact match with normalized line endings) should be documented and applied consistently.
- Results distinguish a wrong answer from compile/runtime failure, timeout, memory limit, and infrastructure failure.
- Public runs may return public-case details. Final submissions must not disclose hidden inputs or expected outputs. A student-facing summary can report hidden cases passed without exposing their contents.
- Re-running a submission should create an auditable execution record rather than silently changing an earlier result.

## Sandboxed Execution Requirements

Student source code is untrusted. Treat the execution worker and the Docker control plane as privileged infrastructure.

- Do not execute student code inside the Express API process.
- Use a dedicated Linux worker, preferably isolated from the web/API host. Access to the Docker daemon is powerful and must never be exposed to student code.
- Create a fresh container per execution and remove it after collecting results.
- Run as a non-root user, disable networking, use a read-only root filesystem, drop unnecessary capabilities, and set CPU, memory, process, wall-clock, and output limits.
- Do not mount the application source, host home directory, database credentials, Redis credentials, or Docker socket into the student container.
- Pass source and test input through controlled job data; bound all captured output and execution time.
- Restrict worker concurrency and queue size. Handle expired, retried, and failed jobs explicitly.
- Keep secrets out of images, logs, source control, and student-visible errors.
- Validate the isolation with deliberate timeout, memory, process, filesystem, and network tests before using real student submissions.

Docker configuration is one layer of defense, not a guarantee that arbitrary code is harmless. Do not expose this service publicly or use it for real exams until the threat model and isolation have been reviewed and the containment tests pass.

## Configuration

Keep machine-specific values in environment variables and provide a committed `.env.example` with placeholders only. Likely configuration includes:

| Variable                     | Purpose                                    |
| ---------------------------- | ------------------------------------------ |
| `PORT`                       | Express listening port                     |
| `MONGODB_URI`                | MongoDB connection string                  |
| `REDIS_URL`                  | Redis connection for BullMQ                |
| `JWT_SECRET` or equivalent   | Signing secret if using JWT authentication |
| `CLIENT_ORIGIN`              | Allowed browser origin for CORS            |
| `EXECUTION_IMAGE`            | Pinned Python runner image                 |
| `EXECUTION_TIMEOUT_MS`       | Maximum wall-clock time per run            |
| `EXECUTION_MEMORY_MB`        | Memory limit per run                       |
| `EXECUTION_CPU_LIMIT`        | CPU quota per run                          |
| `EXECUTION_MAX_PROCESSES`    | Process limit per run                      |
| `EXECUTION_MAX_OUTPUT_BYTES` | Captured output limit                      |

Use one authentication approach consistently and document its session/token behavior. Do not commit real secrets or copy production credentials into WSL development files.

## Development on WSL

Use a Linux filesystem path inside WSL for active development where possible (for example, `~/projects/ExamGuard`) rather than a mounted Windows path, especially when using Linux containers and file watchers. Ensure Docker is available to the WSL distribution through the chosen setup.

Check the local tools from your WSL terminal; these commands are for you to run:

```bash
node --version
npm --version
docker --version
docker info
```

The server foundation is now present under `server/`. See [server/README.md](server/README.md) for the current WSL setup commands and Postman health check. Client, worker, and database containers have not been added until their MVP sequence steps are implemented.

## Testing

### Postman

Use a Postman collection with a local environment containing the fixed base URL `http://localhost:3000/api` and test-user credentials. Keep secrets in the local environment, not in an exported collection.

Cover at least these flows:

- Login as lecturer and student; verify role-restricted endpoints reject the wrong role.
- Create an assessment, question, public case, and hidden case as lecturer.
- Start an available attempt as a student; reject a second attempt if the assessment policy disallows it.
- Save a draft and submit it; verify the response identifies queued work.
- Poll a queued submission through pending, running, and completed/error states.
- Check correct and incorrect answers, syntax/runtime errors, timeout, and bounded output.
- Verify hidden test inputs and expected outputs never appear in student responses.
- Verify students cannot read other students' attempts and lecturers can only access assessments they own or are authorized to manage.

### Additional automated checks

Postman covers API behavior, but it does not replace unit, integration, or sandbox tests. Add focused tests for score calculation, assessment timing, authorization, queue transitions, and container limits. Use synthetic submissions and test data during development.

## Two-Week MVP Sequence

A practical order for the milestone:

1. **Foundation:** repository structure, Express app, database connection, environment validation, error handling, and health check.
2. **Assessment setup:** authentication/roles, assessment and question models, lecturer endpoints, and Postman coverage.
3. **Student flow:** assessment access, timed attempts, editor integration, draft saving, and submission persistence.
4. **Execution:** Redis/BullMQ queue, isolated Python worker, resource limits, status polling, and containment tests.
5. **Grading:** hidden-case evaluation, score calculation, student feedback, and lecturer gradebook.
6. **Hardening and demo:** authorization checks, failure handling, end-to-end Postman run, and concise setup documentation.

Prioritize a secure, demonstrable Python path end to end over adding more languages or similarity analysis during this milestone.

## Evaluation and Data Handling

The wider proposal sets evaluation targets for grading agreement, copy detection, sandbox containment, load, and usability. These are targets, not achieved results. Copy-detection evaluation belongs to a later milestone if structural similarity is outside the initial MVP.

Use purpose-written or volunteer-provided sample code for evaluation. Use real student code only with permission, remove identifying information, and document how test data is stored and deleted.

## Current Limitations

- Python is the only planned execution language for the MVP.
- Similarity detection, AI-generated-code detection, C++, JavaScript, CSV export, and analytics are outside the first milestone.
- Similarity flags, if added later, should support instructor review and must not be presented as proof of misconduct.
- This README is a design baseline. Update it when implementation choices or behavior change.
