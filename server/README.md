# ExamGuard API

This is the Express API foundation for the ExamGuard MVP.

## WSL setup

```bash
cd ~/projects/ExamGuard/server
npm install
cp .env.example .env
npm run dev
```

MongoDB must be available locally or through `MONGODB_URI` in `.env`. For a separate MongoDB container:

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

## Available scripts

- `npm run dev`: start the API with Node's watch mode.
- `npm start`: start the API normally.
- `npm run check`: check JavaScript entry-point syntax.

## Foundation structure

- `src/app.js`: Express middleware and route registration.
- `src/server.js`: environment loading, MongoDB startup, HTTP listener, and shutdown.
- `src/config/database.js`: Mongoose database connection.
- `src/routes`: Express route modules.
- `src/controllers`: HTTP request handlers.
- `src/middleware`: not-found and error handling.
