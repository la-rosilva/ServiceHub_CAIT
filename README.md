# ServiceHub

**GitHub:** [la-rosilva/ServiceHub_CAIT](https://github.com/la-rosilva/ServiceHub_CAIT)

ServiceHub is a service-request management application. Users submit and track
support requests, agents work on requests assigned to them, and administrators
manage agents and assignments. The Angular frontend communicates with a Spring
Boot REST API, which stores application data in MySQL.

## Features

- **Users:** Register and sign in, create categorized requests with priorities,
  follow their request status, comment, attach files, and view notifications.
- **Agents:** View assigned requests, update their status, and collaborate with
  users through comments and attachments.
- **Administrators:** View requests, create or deactivate agents, and assign or
  reassign requests.
- **Request tracking:** Status and assignment history are recorded. Users see
  their own requests; agents see assigned requests; administrators can view all
  requests.

## Technology

| Technology | Purpose |
|---|---|
| Angular 22, TypeScript, RxJS | Browser-based frontend and API communication |
| Java 25, Spring Boot 4.2 | REST API and application services |
| Spring Security, JWT | Authentication and role-based API access |
| Spring Data JPA, Hibernate | Database persistence and entity mapping |
| MySQL 8 | Relational application data |
| Node.js, `mysql2`, `bcryptjs` | Database schema and demo-data seeding |

## Architecture and workflow

```mermaid
flowchart LR
    Browser["Angular frontend<br/>localhost:4200"]
    API["Spring Boot REST API<br/>localhost:8080"]
    DB[("MySQL<br/>servicehub")]
    Files["Attachment files<br/>backend/uploads/attachments"]

    Browser -->|"HTTP / JSON<br/>Bearer token"| API
    API -->|"JPA / JDBC"| DB
    API -->|"stores and reads"| Files
```

The user signs in through the frontend, which sends authenticated API requests
to the backend using a bearer token. The backend applies role and request-access
rules, reads or updates MySQL, and stores uploaded attachments on disk. Request
updates can also create notifications and history entries.

## Prerequisites

- Java Development Kit (JDK) 25
- Node.js and npm (the frontend declares npm 11)
- MySQL 8.x, running locally or reachable by the application
- Windows PowerShell for the commands below

## Setup and run

Run each service in a separate PowerShell terminal from the project root.

### 1. Configure the database

Create `database\.env` as a local configuration file. Use your own MySQL
account details; do not commit credentials.

```dotenv
DB_HOST=localhost
DB_PORT=3306
DB_NAME=servicehub
DB_USER=YOUR_MYSQL_USER
DB_PASSWORD=YOUR_MYSQL_PASSWORD
JWT_SECRET=YOUR_BASE64_RANDOM_KEY
JWT_EXPIRATION=PT1H
```

`JWT_SECRET` must be a Base64-encoded key that decodes to at least 32 bytes.
Keep it private and use the same value between backend restarts. The backend
uses `DB_URL` for a custom JDBC URL; if you change the database host, port, or
name, set `DB_URL` to match. `SERVICEHUB_ATTACHMENTS_DIR` can override the
attachment directory; its default is `uploads/attachments` under `backend`.

Install the seeder dependencies and prepare the schema with demo data:

```powershell
Set-Location .\database
npm ci
npm run seed
```

> **Warning:** `npm run seed` applies `schema.sql`, which drops and recreates
> the project tables. Use only on a development database or back up any data
> you need to keep.

### 2. Start the backend

```powershell
Set-Location .\backend
.\mvnw.cmd spring-boot:run
```

The backend reads `database\.env` when started from the `backend` folder.
Hibernate validates the schema; it does not create or modify tables.

### 3. Start the frontend

In another PowerShell terminal, from the project root:

```powershell
Set-Location .\frontend
npm ci
npm start
```

Open [http://localhost:4200](http://localhost:4200). The frontend is configured
to call the API at `http://localhost:8080`. Register a user account in the app,
or sign in with a locally provisioned account to access agent or administrator
features.

### Useful endpoints and checks

- API health: `http://localhost:8080/actuator/health`
- Interactive API docs: `http://localhost:8080/swagger-ui/index.html`
- OpenAPI document: `http://localhost:8080/v3/api-docs`

Run backend tests with `.\mvnw.cmd test` from `backend`, or frontend tests with
`npm test` from `frontend`.

## Project layout

| Folder | Contents |
|---|---|
| `frontend/src/app/pages` | Login, registration, requests, request details, agents, and notifications |
| `frontend/src/app/components` | Shared layout and status/priority UI components |
| `backend/src/main/java/.../controller` | REST API endpoints |
| `backend/src/main/java/.../service` | Business logic and request workflows |
| `backend/src/main/java/.../entity` | JPA entities for persisted data |
| `database/schema.sql` | MySQL schema |
| `database/seed.js` | Schema setup and demo-data seeding |
| `backend/uploads/attachments` | Default location for uploaded files |

Important database tables include `roles`, `users`, `categories`,
`service_requests`, `status_history`, `assignment_history`,
`request_comments`, `attachments`, and `notifications`.
