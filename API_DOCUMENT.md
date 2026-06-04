# Quiz Online API Document

This document describes the REST API implemented by the current Spring Boot
backend as of June 4, 2026.

## 1. Base URL

```http
http://localhost:8383
```

The configured frontend development origin is:

```http
http://localhost:3000
```

## 2. Common Response Format

Most endpoints return an `ApiResponse<T>` wrapper:

```json
{
  "code": "SUCCESS",
  "message": "Success",
  "data": {}
}
```

For responses without a payload:

```json
{
  "code": "SUCCESS",
  "message": "Success",
  "data": null
}
```

The current implementation does not include a numeric `status` property in the
response body. HTTP status is returned through the HTTP response itself.

### Success Codes

| Code | Message | HTTP Status |
|---|---|---|
| `SUCCESS` | Success | `200 OK` |
| `CREATED` | Created successfully | `201 Created` |
| `UPDATED` | Updated successfully | `200 OK` |
| `DELETED` | Deleted successfully | `200 OK` |

### Common Error Response

```json
{
  "code": "INVALID_REQUEST",
  "message": "Invalid request data",
  "data": null
}
```

JWT filter errors currently use a different response shape:

```json
{
  "message": "Access token has expired"
}
```

## 3. Authentication

Protected APIs require:

```http
Authorization: Bearer {accessToken}
```

Public endpoints:

```http
POST /auth/register
POST /auth/login
POST /auth/refresh-token
POST /auth/logout
GET  /auth/verify-email
```

Protected endpoint groups:

```http
/users/**
/exams/**
/exams/{examId}/questions/**
```

### Token Storage Contract

- Access token: returned in JSON and stored by the frontend in `localStorage`.
- Refresh token: sent only as an HttpOnly Secure cookie.
- The frontend uses Axios with `withCredentials: true`.
- The backend stores only a SHA-256 hash of the refresh token.
- Login and refresh both replace the user's previous refresh token.

Refresh cookie attributes:

```text
Name: refreshToken
HttpOnly: true
Secure: true
SameSite: Strict
Path: /auth
Max-Age: REFRESH_TOKEN_EXPIRATION_DAYS
```

The cookie and database refresh-token expiration both use
`REFRESH_TOKEN_EXPIRATION_DAYS`.

## 4. Authentication APIs

### 4.1 Register

Creates a new inactive `STUDENT` account and sends an email verification link.

```http
POST /auth/register
Content-Type: application/json
```

Request:

```json
{
  "name": "Nguyen Van A",
  "email": "student@example.com",
  "phoneNumber": "0912345678",
  "password": "123456"
}
```

Validation:

| Field | Required | Rule |
|---|---|---|
| `name` | Yes | Not blank |
| `email` | Yes | Valid email, not blank |
| `phoneNumber` | Yes | Vietnamese mobile format: starts with `0` or `+84`, then `3`, `5`, `7`, `8`, or `9`, followed by 8 digits |
| `password` | Yes | Not blank, minimum 6 characters |

Success:

```http
201 Created
```

```json
{
  "code": "CREATED",
  "message": "Created successfully",
  "data": null
}
```

Notes:

- Registration always assigns role `STUDENT`.
- The account cannot log in until email verification succeeds.
- The email verification token expires after 15 minutes.
- Registering again with an inactive email updates that inactive account and sends
  a new verification token.

### 4.2 Verify Email

```http
GET /auth/verify-email?token={token}
```

Query:

| Name | Required | Description |
|---|---|---|
| `token` | Yes | Verification token from email |

Behavior:

- Valid token: redirects to `{BASE_URL_FE}/verify-email/success`.
- Invalid or expired token: redirects to `{BASE_URL_FE}/verify-email/failed`.

### 4.3 Login

Authenticates an active account, creates an access token, and sets the refresh
cookie.

```http
POST /auth/login
Content-Type: application/json
```

Request:

```json
{
  "email": "student@example.com",
  "password": "123456"
}
```

Success:

```http
200 OK
Set-Cookie: refreshToken=...; Path=/auth; Max-Age={configured seconds}; Secure; HttpOnly; SameSite=Strict
```

```json
{
  "code": "SUCCESS",
  "message": "Success",
  "data": {
    "accessToken": "jwt_access_token",
    "refreshTokenExpiryDate": "2026-07-04T10:00:00"
  }
}
```

The raw refresh token is not returned in the JSON body.

### 4.4 Refresh Access Token

Uses the `refreshToken` cookie, rotates it, and returns a new access token.

```http
POST /auth/refresh-token
Cookie: refreshToken={rawRefreshToken}
```

No request body is used.

Success:

```http
200 OK
Set-Cookie: refreshToken=...; Path=/auth; Max-Age={configured seconds}; Secure; HttpOnly; SameSite=Strict
```

```json
{
  "code": "SUCCESS",
  "message": "Success",
  "data": {
    "accessToken": "new_jwt_access_token",
    "refreshTokenExpiryDate": "2026-07-04T10:30:00"
  }
}
```

Frontend behavior:

- A protected request returning `401` triggers one shared refresh request.
- Concurrent failed requests wait for the same refresh operation.
- After refresh succeeds, the frontend retries each original request.
- If refresh fails, the frontend removes the access token and returns to login.

### 4.5 Logout

Revokes the current refresh token and clears its HttpOnly cookie. The operation is
idempotent, so it also succeeds when the cookie is missing.

```http
POST /auth/logout
Cookie: refreshToken={rawRefreshToken}
```

Success:

```http
200 OK
Set-Cookie: refreshToken=; Path=/auth; Max-Age=0; Secure; HttpOnly; SameSite=Strict
```

## 5. User APIs

All user APIs require an access token.

### 5.1 Get Current User

```http
GET /users/me
Authorization: Bearer {accessToken}
```

Success:

```json
{
  "code": "SUCCESS",
  "message": "Success",
  "data": {
    "email": "student@example.com",
    "name": "Nguyen Van A",
    "phoneNumber": "0912345678",
    "role": "STUDENT"
  }
}
```

Possible roles are `ADMIN`, `STUDENT`, and `TEACHER`.

### 5.2 Change Password

```http
PUT /users/me/password
Authorization: Bearer {accessToken}
Content-Type: application/json
```

Request:

```json
{
  "oldPassword": "old_password",
  "newPassword": "new_password",
  "confirmPassword": "new_password"
}
```

Validation:

- All fields are required and must not be blank.
- `oldPassword` must match the current password.
- `confirmPassword` must match `newPassword`.
- `newPassword` must differ from the current password.

Success:

```json
{
  "code": "UPDATED",
  "message": "Updated successfully",
  "data": null
}
```

After a successful password change, all refresh tokens for the user are revoked.

## 6. Exam APIs

All exam APIs require authentication. Every operation is scoped to the authenticated
user through `examId` and user ownership.

The backend currently does not restrict these endpoints to `TEACHER` role.

### Exam Request

```json
{
  "title": "Java Basic Quiz",
  "duration": 30,
  "examCode": "JAVA-BASIC-01"
}
```

Validation:

| Field | Required | Rule |
|---|---|---|
| `title` | Yes | Not blank |
| `duration` | Yes | Positive number |
| `examCode` | Yes | Not blank |

### Exam Response

```json
{
  "id": 1,
  "title": "Java Basic Quiz",
  "duration": 30.0,
  "createdAt": "2026-06-04T10:00:00",
  "updatedAt": null,
  "examCode": "JAVA-BASIC-01"
}
```

### 6.1 List Current User's Exams

```http
GET /exams
Authorization: Bearer {accessToken}
```

Success:

```json
{
  "code": "SUCCESS",
  "message": "Success",
  "data": [
    {
      "id": 1,
      "title": "Java Basic Quiz",
      "duration": 30.0,
      "createdAt": "2026-06-04T10:00:00",
      "updatedAt": null,
      "examCode": "JAVA-BASIC-01"
    }
  ]
}
```

### 6.2 Get Exam Detail

```http
GET /exams/{examId}
Authorization: Bearer {accessToken}
```

Returns one owned exam using the Exam Response shape.

### 6.3 Create Exam

```http
POST /exams
Authorization: Bearer {accessToken}
Content-Type: application/json
```

Use the Exam Request body.

Success:

```http
201 Created
```

```json
{
  "code": "CREATED",
  "message": "Created successfully",
  "data": {
    "id": 1,
    "title": "Java Basic Quiz",
    "duration": 30.0,
    "createdAt": "2026-06-04T10:00:00",
    "updatedAt": null,
    "examCode": "JAVA-BASIC-01"
  }
}
```

### 6.4 Update Exam

```http
PUT /exams/{examId}
Authorization: Bearer {accessToken}
Content-Type: application/json
```

Use the Exam Request body. The response code is `UPDATED`, and `updatedAt` is set
to the current backend time.

### 6.5 Delete Exam

```http
DELETE /exams/{examId}
Authorization: Bearer {accessToken}
```

Success:

```json
{
  "code": "DELETED",
  "message": "Deleted successfully",
  "data": null
}
```

Deleting an exam cascades to its questions.

## 7. Question APIs

All question APIs require authentication and ownership of the parent exam.

There is currently no endpoint to list or get questions.

### Question Request

```json
{
  "questionText": "Java is a programming language?",
  "answer1": "True",
  "answer2": "False",
  "answer3": "Maybe",
  "answer4": "None",
  "correctAnswer": 1
}
```

Validation:

| Field | Required | Rule |
|---|---|---|
| `questionText` | Yes | Not blank |
| `answer1` | Yes | Not blank |
| `answer2` | Yes | Not blank |
| `answer3` | Yes | Not blank |
| `answer4` | Yes | Not blank |
| `correctAnswer` | Yes | Integer from 1 to 4 |

### Question Response

```json
{
  "id": 1,
  "questionText": "Java is a programming language?",
  "answer1": "True",
  "answer2": "False",
  "answer3": "Maybe",
  "answer4": "None",
  "correctAnswer": 1
}
```

### 7.1 Create Question

```http
POST /exams/{examId}/questions
Authorization: Bearer {accessToken}
Content-Type: application/json
```

Success uses HTTP `201 Created` and response wrapper code `CREATED`.

### 7.2 Import Questions From Excel

```http
POST /exams/{examId}/questions/import
Authorization: Bearer {accessToken}
Content-Type: multipart/form-data
```

Form data:

| Field | Required | Description |
|---|---|---|
| `file` | Yes | Non-empty `.xlsx` workbook |

The first sheet is used. Row 1 is treated as a header, and data starts at row 2.

| Column A | Column B | Column C | Column D | Column E | Column F |
|---|---|---|---|---|---|
| Question Text | Answer 1 | Answer 2 | Answer 3 | Answer 4 | Correct Answer |

Rules:

- Every required cell must contain a value.
- Correct Answer must parse as an integer from 1 to 4.
- Any parsing or workbook error returns `INVALID_REQUEST`.

Success uses HTTP `201 Created` and response wrapper code `CREATED`. Response data
is an array of Question Response objects.

### 7.3 Update Question

```http
PUT /exams/{examId}/questions/{questionId}
Authorization: Bearer {accessToken}
Content-Type: application/json
```

Uses the Question Request body and returns code `UPDATED`.

### 7.4 Delete Question

```http
DELETE /exams/{examId}/questions/{questionId}
Authorization: Bearer {accessToken}
```

Returns code `DELETED` and `data: null`.

## 8. Error Codes

| Code | HTTP Status | Message |
|---|---|---|
| `INTERNAL_SERVER_ERROR` | 500 | Internal server error |
| `INVALID_REQUEST` | 400 | Invalid request data |
| `DATA_CONFLICT` | 409 | Data conflicts with an existing resource |
| `NOT_FOUND` | 404 | Resource not found |
| `API_NOT_FOUND` | 404 | API endpoint not found |
| `BAD_CREDENTIALS` | 401 | Email or password is incorrect |
| `UNAUTHENTICATED` | 401 | Authentication is required |
| `FORBIDDEN` | 403 | You do not have permission to access this resource |
| `EMAIL_ALREADY_EXISTS` | 409 | Email already exists |
| `INVALID_EMAIL_VERIFICATION_TOKEN` | 400 | Invalid email verification token |
| `EMAIL_VERIFICATION_TOKEN_EXPIRED` | 400 | Email verification token has expired |
| `ACCESS_TOKEN_EXPIRED` | 401 | Access token has expired |
| `INVALID_ACCESS_TOKEN` | 401 | Invalid access token |
| `MISSING_ACCESS_TOKEN` | 401 | Access token is missing |
| `INVALID_REFRESH_TOKEN` | 401 | Invalid refresh token |
| `REFRESH_TOKEN_EXPIRED` | 401 | Refresh token has expired |
| `TOKEN_USER_MISMATCH` | 401 | Access token and refresh token do not belong to the same user |
| `OLD_PASSWORD_INCORRECT` | 400 | Old password is incorrect |
| `PASSWORD_CONFIRMATION_MISMATCH` | 400 | Password confirmation does not match |
| `PASSWORD_UNCHANGED` | 400 | New password must be different from old password |
| `EMAIL_SEND_FAILED` | 500 | Failed to send email |

Not every declared error code is currently emitted by a dedicated handler.

## 9. Frontend Integration

The React frontend uses these API modules:

```text
src/api/authApi.js       register, login, manual refresh, logout
src/api/userApi.js       current user, change password
src/api/examApi.js       exam CRUD
src/api/questionApi.js   question create/import/update/delete
src/api/httpClient.js    base URL, bearer token, refresh and retry interceptors
```

Frontend behavior:

- `VITE_API_BASE_URL` supplies the API base URL.
- API errors are displayed from `err.response.data.message`.
- `GET /users/me` determines whether Student Home or Teacher Dashboard is shown.
- Access token is stored in `localStorage`.
- Refresh token is never read by JavaScript and is sent by the browser cookie.
- Teacher exam and question management uses the protected API.
- Student quiz actions are placeholders because matching backend APIs do not exist.

## 10. Known Contract Gaps

- The common response project rule mentions a numeric `status`, but the implemented
  `ApiResponse` contains only `code`, `message`, and `data`.
- The frontend cannot reload questions because no question list endpoint exists.
- There are no APIs for public exam discovery, joining by exam code, taking an exam,
  submitting answers, or viewing results.
- `ExamResult` and `ExamResultDetail` are scaffolding only: they are not mapped with
  `@Entity` and have no API layer.
- Role-specific pages exist in the frontend, but backend endpoints are not restricted
  by role.

## 11. Environment Configuration

Backend variables:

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

Frontend variable:

```bash
VITE_API_BASE_URL=http://localhost:8383
```

For deployments beyond local development, serve the API over HTTPS so the Secure
refresh cookie is transmitted correctly.
