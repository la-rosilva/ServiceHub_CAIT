# ServiceHub

Minimal Spring Boot REST API using Java 25 and Maven.

## Run

```powershell
.\mvnw.cmd test
.\mvnw.cmd spring-boot:run
```

## Endpoints

- `http://localhost:8080/swagger-ui/index.html` — interactive API documentation
- `http://localhost:8080/v3/api-docs` — OpenAPI document
- `GET http://localhost:8080/actuator/health` — reports application health

## Database configuration

Set `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, and
`SPRING_DATASOURCE_PASSWORD` in the environment before starting the application.
Hibernate validates entity mappings against the database and does not create or
modify tables.

Uploaded attachments are stored under `uploads/attachments` in the backend's
working directory. Set `SERVICEHUB_ATTACHMENTS_DIR` to use a different
persistent directory. The upload limit is 10 MB per request.

See [database.md](./database.md) for a database schema overview and links to setup instructions.

## Authentication

Set `JWT_SECRET` to a Base64-encoded random key containing at least 32 bytes.
Keep the same secret across application restarts and do not commit it. The
optional `JWT_EXPIRATION` setting accepts an ISO-8601 duration and defaults to
`PT1H`.

- `POST /api/auth/register` creates a `USER` account.
- `POST /api/auth/login` returns an expiring bearer token.
- Send protected requests with `Authorization: Bearer <accessToken>`.
- Logout is client-side: discard the token. The server does not revoke tokens;
  a discarded or stolen token remains valid until it expires.
- Admins can manage agents at `/api/admin/agents`. The database must contain
  the `ADMIN`, `AGENT`, and `USER` roles, and the initial admin account must be
  provisioned through a trusted process. There is no public admin-registration
  endpoint.
- Admins assign or reassign a request with
  `PATCH /api/admin/requests/{id}/assignment` and a JSON body such as
  `{"agentId": 12}`. Assigning the same agent again leaves assignment history
  unchanged. Agents see their assigned requests through `GET /api/requests`.
