# API Documentation

Base URL (Same-Origin Production): `https://event.pmrgsolutions.in/api/v1`  
Base URL (Local Dev): `http://localhost:8080/api/v1`

For the machine-readable specification, see [openapi.yaml](./openapi.yaml).

## Response Format
All endpoints return a consistent JSON envelope:
```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```
Error responses:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable explanation",
    "details": {}
  }
}
```

## Authentication & CSRF Headers
- All cookie-authenticated mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`) require `X-CSRF-Token` matching the signed `pmrg_csrf_token` cookie (obtained via `GET /api/v1/auth/csrf`).
- Participant sessions use HttpOnly cookies `pmrg_access_token` (15m) and `pmrg_refresh_token` (7d).
- Admin sessions use separate HttpOnly cookies `pmrg_admin_access_token` and `pmrg_admin_refresh_token`.
