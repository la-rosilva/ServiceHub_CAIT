# ServiceHub — Entity Relationship Diagram

The diagram below uses [Mermaid](https://mermaid.js.org/) ER syntax and renders
directly in GitHub / Kiro markdown preview.

```mermaid
erDiagram
    ROLES ||--o{ USERS : "has"
    USERS ||--o{ SERVICE_REQUESTS : "raises (requester)"
    USERS ||--o{ SERVICE_REQUESTS : "handles (agent)"
    CATEGORIES ||--o{ SERVICE_REQUESTS : "classifies"
    SERVICE_REQUESTS ||--o{ STATUS_HISTORY : "tracks"
    SERVICE_REQUESTS ||--o{ ASSIGNMENT_HISTORY : "tracks"
    SERVICE_REQUESTS ||--o{ REQUEST_COMMENTS : "has"
    SERVICE_REQUESTS ||--o{ ATTACHMENTS : "has"
    SERVICE_REQUESTS ||--o{ NOTIFICATIONS : "generates"
    REQUEST_COMMENTS ||--o{ ATTACHMENTS : "may include"
    USERS ||--o{ REQUEST_COMMENTS : "authors"
    USERS ||--o{ NOTIFICATIONS : "receives"

    ROLES {
        int id PK
        varchar name
        varchar description
    }

    USERS {
        bigint id PK
        varchar full_name
        varchar email
        varchar password_hash
        int role_id FK
        boolean is_active
        datetime created_at
    }

    CATEGORIES {
        int id PK
        varchar name
        varchar description
        int default_sla_hours
        boolean is_active
    }

    SERVICE_REQUESTS {
        bigint id PK
        varchar reference_no
        varchar title
        text description
        int category_id FK
        enum priority
        enum status
        bigint requester_id FK
        bigint assigned_agent_id FK
        datetime due_at
        datetime resolved_at
        datetime closed_at
        datetime created_at
    }

    STATUS_HISTORY {
        bigint id PK
        bigint request_id FK
        varchar old_status
        varchar new_status
        bigint changed_by FK
        datetime changed_at
    }

    ASSIGNMENT_HISTORY {
        bigint id PK
        bigint request_id FK
        bigint from_agent_id FK
        bigint to_agent_id FK
        bigint assigned_by FK
        datetime assigned_at
    }

    REQUEST_COMMENTS {
        bigint id PK
        bigint request_id FK
        bigint author_id FK
        text body
        boolean is_internal
        datetime created_at
    }

    ATTACHMENTS {
        bigint id PK
        bigint request_id FK
        bigint comment_id FK
        varchar file_name
        varchar file_path
        bigint uploaded_by FK
    }

    NOTIFICATIONS {
        bigint id PK
        bigint user_id FK
        bigint request_id FK
        varchar message
        boolean is_read
        datetime created_at
    }
```

## Relationship summary

| Relationship | Type | Notes |
|--------------|------|-------|
| roles → users | 1 : N | Each user has exactly one role |
| users → service_requests (requester) | 1 : N | A user can raise many requests |
| users → service_requests (agent) | 1 : N | An agent can be assigned many requests |
| categories → service_requests | 1 : N | Each request belongs to one category |
| service_requests → status_history | 1 : N | Full audit trail of status changes |
| service_requests → assignment_history | 1 : N | Full audit trail of reassignments |
| service_requests → request_comments | 1 : N | Threaded collaboration |
| service_requests → attachments | 1 : N | Files on a request |
| service_requests → notifications | 1 : N | Events raised to users |
