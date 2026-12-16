# ServiceHub — Database

Everything related to the MySQL database for the **ServiceHub — Service Request
Management** platform.

## Contents

| File | Purpose |
|------|---------|
| `schema.sql` | MySQL DDL — creates the `servicehub` database and all tables, keys and indexes. |
| `seed.js` | Node.js script that (optionally) applies the schema and inserts demo data. |
| `ER-diagram.md` | Entity-relationship diagram (Mermaid) and relationship notes. |
| `package.json` | Node dependencies and scripts. |
| `.env.example` | Template for DB connection settings. |

## Prerequisites

- MySQL 8.x running locally (or reachable over the network)
- Node.js 16+ and npm

## Setup

```bash
# from the database/ folder
cp .env.example .env      # Windows: copy .env.example .env
# edit .env with your MySQL user / password

npm install
```

## Running the seed

```bash
# creates schema AND inserts demo data (default)
npm run seed

# only insert data, assuming the schema already exists
npm run seed:data-only
```

The script runs inside a transaction and rolls back on any error.
For local MySQL (`localhost`, `127.0.0.1`, or `::1`), the seed script allows
RSA public-key retrieval for `caching_sha2_password` authentication. For a
remote database, configure TLS or a trusted server public key instead.

## Demo accounts

All demo users share the password **`Password@123`** (stored as a BCrypt hash,
compatible with Spring Security's `BCryptPasswordEncoder`).

| Email | Role |
|-------|------|
| `admin@servicehub.dev` | ADMIN |
| `gary@servicehub.dev` | AGENT |
| `nina@servicehub.dev` | AGENT |
| `raj@servicehub.dev` | AGENT |
| `uma@servicehub.dev` | USER |
| `victor@servicehub.dev` | USER |
| `wendy@servicehub.dev` | USER |

## Applying the schema manually (without Node)

```bash
mysql -u root -p < schema.sql
```
