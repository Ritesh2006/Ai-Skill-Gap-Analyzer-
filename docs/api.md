# API Documentation & Contracts

## Standard Response Structure

### Success Response
```json
{
  "success": true,
  "data": {},
  "message": "Operation successful",
  "request_id": "req_123456789"
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "The requested resource could not be found."
  },
  "request_id": "req_123456789"
}
```

## API Endpoint Matrix

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/v1/auth/register` | Register new user | No |
| POST | `/api/v1/auth/login` | Authenticate user & issue JWT | No |
| POST | `/api/v1/auth/refresh` | Refresh JWT access token | Yes |
| GET | `/api/v1/users/me` | Fetch current user profile | Yes |
| POST | `/api/v1/profile/onboarding` | Submit 10-step onboarding data | Yes |
| GET | `/api/v1/profile/dna` | Get computed Career DNA Profile | Yes |
| POST | `/api/v1/resume/upload` | Upload & parse resume PDF/DOCX | Yes |
| GET | `/api/v1/resume/analysis` | Get resume ATS score & feedback | Yes |
| GET | `/api/v1/careers/recommendations` | Get hybrid ML career recommendations | Yes |
| GET | `/api/v1/careers/:id` | Get deep-dive career role details | Yes |
| GET | `/api/v1/skills/gap-analysis` | Compare current skills vs target role | Yes |
| GET | `/api/v1/roadmap` | Get personalized learning roadmap | Yes |
| PATCH | `/api/v1/roadmap/items/:id` | Toggle learning item completion | Yes |
| GET | `/api/v1/jobs` | Search normalized job listings | Yes |
| GET | `/api/v1/jobs/matches` | Get matched jobs with AI fit score | Yes |
| POST | `/api/v1/ai/command` | Multi-agent AI orchestrator query | Yes |
| POST | `/api/v1/interviews` | Create mock interview session | Yes |
| POST | `/api/v1/interviews/:id/answer` | Submit text/speech answer | Yes |
| GET | `/api/v1/interviews/:id/results` | Fetch complete evaluation report | Yes |
| GET | `/api/v1/admin/analytics` | Fetch admin system metrics & traces | Admin |
