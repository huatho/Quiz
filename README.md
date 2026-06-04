# Quiz Online

Full-stack online quiz application with a React frontend and Spring Boot backend.

This document reflects the current codebase as of June 4, 2026. Detailed endpoint
contracts are available in [API_DOCUMENT.md](API_DOCUMENT.md).

## Current Features

### Authentication and Account

- Register a Student account with name, email, Vietnamese phone number, and password.
- Verify an account through an email link.
- Login with a JWT access token.
- Store the access token in frontend `localStorage`.
- Store and rotate the refresh token through an HttpOnly Secure cookie.
- Automatically refresh an expired access token and retry the interrupted request.
- Logout by revoking the current refresh token and clearing its cookie.
- Get the authenticated user's profile.
- Change the authenticated user's password.

### Teacher Experience

- Role-specific Teacher dashboard.
- Create, read, update, and delete owned exams.
- Create, update, and delete questions.
- Import questions from an `.xlsx` file.
- View questions created or imported during the current frontend session.

### Student Experience

- Role-specific Student home page.
- Account summary and learning overview.
- Quiz browsing, attempts, scores, and result APIs are not implemented yet.

## Architecture

```text
Project/
|-- backend/                  Spring Boot REST API
|-- frontend/
|   `-- auth-app/             React + Vite application
|-- API_DOCUMENT.md           Detailed REST API reference
`-- README.md                 Project setup and overview
```

### Frontend

- React 19
- Vite 8
- Tailwind CSS 4
- Axios
- ESLint

The frontend runs at `http://localhost:3000` and reads the API URL from
`VITE_API_BASE_URL`.

### Backend

- Java 17
- Spring Boot 3.5
- Spring Web and Validation
- Spring Security
- Spring Data JPA
- PostgreSQL
- JJWT
- Spring Mail
- Apache POI
- Lombok

The backend runs at `http://localhost:8383`.

## Authentication Flow

1. `POST /auth/login` returns an access token in the response body.
2. The backend sends the raw refresh token as a `refreshToken` cookie with:
   `HttpOnly`, `Secure`, `SameSite=Strict`, and path `/auth`.
3. The frontend stores only the access token in `localStorage`.
4. Axios adds `Authorization: Bearer {accessToken}` to protected requests.
5. When a protected request returns `401`, the frontend calls
   `POST /auth/refresh-token` with credentials enabled.
6. The backend validates the cookie, rotates the refresh token, sends a new cookie,
   and returns a new access token.
7. The frontend saves the new access token and retries the original request.
8. Logout revokes the current refresh token and clears the HttpOnly cookie.

The backend stores only the SHA-256 hash of each refresh token. Creating or rotating
a refresh token deletes the previous token for that user.

## Roles

The backend role enum contains:

- `ADMIN`
- `STUDENT`
- `TEACHER`

New registrations are always assigned `STUDENT`.

The frontend renders different home pages for `STUDENT` and `TEACHER`. An `ADMIN`
account currently receives an unsupported-role view. Backend exam and question
routes currently require authentication and ownership, but do not enforce
role-specific authorization.

## Run Locally

### Prerequisites

- Java 17
- Node.js and npm
- PostgreSQL 16 or compatible
- SMTP credentials for email verification

### Backend

From `backend/`, configure these environment variables:

```bash
JWT_SECRET=replace_with_a_long_secret
JWT_ACCESS_TOKEN_EXPIRATION=900000
REFRESH_TOKEN_EXPIRATION_DAYS=30

MAIL_USERNAME=your_email@gmail.com
MAIL_PASSWORD=your_app_password

BASE_URL_FE=http://localhost:3000
BASE_URL_BE=http://localhost:8383

SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/project_03302026
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=your_database_password
```

Run on Windows:

```bash
cd backend
mvnw.cmd spring-boot:run
```

Run on Linux or macOS:

```bash
cd backend
./mvnw spring-boot:run
```

### Frontend

Create `frontend/auth-app/.env`:

```bash
VITE_API_BASE_URL=http://localhost:8383
```

Then run:

```bash
cd frontend/auth-app
npm install
npm run dev
```

## Docker

The backend folder contains a Dockerfile and Compose configuration for the backend
and PostgreSQL:

```bash
cd backend
docker compose up --build
```

The current Compose file supplies database settings but does not supply all required
JWT, mail, and base URL environment variables. Provide those variables before
starting the backend container.

## Validation and Response Format

Most controller responses use:

```json
{
  "code": "SUCCESS",
  "message": "Success",
  "data": {}
}
```

The current `ApiResponse` implementation does not include a numeric `status` field.
JWT filter errors are also returned as a smaller `{ "message": "..." }` response
instead of the common wrapper.

## Current Limitations

- There is no endpoint to list questions for an exam. The frontend only shows
  questions created or imported during the current browser session.
- Student quiz discovery, exam attempts, submissions, scores, and result APIs are
  not implemented.
- `ExamResult` and `ExamResultDetail` classes exist as early scaffolding but are not
  mapped JPA entities and have no controllers or services.

## Verification Status

Frontend verification:

```bash
npm run lint
npm run build
```

Both commands currently pass.

Backend tests pass when the documented environment variables are configured.
