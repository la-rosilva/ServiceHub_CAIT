"""
ServiceHub - Database Seed Script (Python)
------------------------------------------
Creates the schema (optional) and populates the MySQL database with demo
data: roles, users, categories, service requests, comments, status history
and assignment history.

Usage:
    1. copy .env.example .env   (then edit DB credentials)
    2. pip install -r requirements.txt
    3. python seed.py

Flags:
    --no-schema   Skip running schema.sql (assume tables already exist)
"""

import os
import sys
from datetime import datetime, timedelta

import bcrypt
import mysql.connector
from dotenv import load_dotenv

load_dotenv()

CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": int(os.getenv("DB_PORT", "3306")),
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", ""),
}
DB_NAME = os.getenv("DB_NAME", "servicehub")
RUN_SCHEMA = "--no-schema" not in sys.argv

SCHEMA_PATH = os.path.join(os.path.dirname(__file__), "schema.sql")


# ---------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------
def log(msg):
    print(f"\033[36m[seed]\033[0m {msg}")


def ok(msg):
    print(f"\033[32m[ok]\033[0m   {msg}")


def hash_pw(plain: str) -> str:
    # 10 rounds matches Spring Security's default BCryptPasswordEncoder
    return bcrypt.hashpw(plain.encode(), bcrypt.gensalt(rounds=10)).decode()


def ref_no(seq: int) -> str:
    return f"SR-2026-{seq:06d}"


def days_ago(d: int) -> datetime:
    return datetime.now() - timedelta(days=d)


# ---------------------------------------------------------------------
# Schema runner
# ---------------------------------------------------------------------
def run_schema(cursor):
    if not os.path.exists(SCHEMA_PATH):
        raise FileNotFoundError(f"schema.sql not found at {SCHEMA_PATH}")
    with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
        sql = f.read()
    log("Applying schema.sql ...")
    # Split into individual statements (schema.sql has no procedures/triggers,
    # so splitting on ';' is safe) and run them one by one. This avoids
    # version differences in connector's multi-statement handling.
    for statement in sql.split(";"):
        stmt = statement.strip()
        # strip out pure-comment / blank fragments
        lines = [ln for ln in stmt.splitlines() if ln.strip() and not ln.strip().startswith("--")]
        if not lines:
            continue
        cursor.execute("\n".join(lines))
    ok("Schema created / reset.")


# ---------------------------------------------------------------------
# Seed data
# ---------------------------------------------------------------------
def seed_roles(cursor):
    roles = [
        ("ADMIN", "Full platform administrator"),
        ("AGENT", "Support agent who resolves requests"),
        ("USER", "End user who raises requests"),
    ]
    cursor.executemany(
        "INSERT INTO roles (name, description) VALUES (%s, %s)", roles
    )
    cursor.execute("SELECT id, name FROM roles")
    role_map = {name: rid for (rid, name) in cursor.fetchall()}
    ok(f"Inserted {len(roles)} roles.")
    return role_map


def seed_users(cursor, role_map):
    pw = hash_pw("Password@123")  # same password for every demo account
    users = [
        ("Alice Admin", "admin@servicehub.dev", pw, role_map["ADMIN"]),
        ("Gary Agent", "gary@servicehub.dev", pw, role_map["AGENT"]),
        ("Nina Agent", "nina@servicehub.dev", pw, role_map["AGENT"]),
        ("Raj Agent", "raj@servicehub.dev", pw, role_map["AGENT"]),
        ("Uma User", "uma@servicehub.dev", pw, role_map["USER"]),
        ("Victor User", "victor@servicehub.dev", pw, role_map["USER"]),
        ("Wendy User", "wendy@servicehub.dev", pw, role_map["USER"]),
    ]
    cursor.executemany(
        "INSERT INTO users (full_name, email, password_hash, role_id) "
        "VALUES (%s, %s, %s, %s)",
        users,
    )
    cursor.execute("SELECT id, email FROM users")
    user_map = {email: uid for (uid, email) in cursor.fetchall()}
    ok(f"Inserted {len(users)} users (password for all: Password@123).")
    return user_map


def seed_categories(cursor):
    categories = [
        ("IT Support", "Hardware, software, network and account issues", 24),
        ("HR", "Payroll, leave, benefits and HR queries", 48),
        ("Facilities", "Office, building and equipment maintenance", 72),
        ("Finance", "Reimbursements, invoices and finance queries", 48),
        ("Access Mgmt", "System access and permission requests", 8),
    ]
    cursor.executemany(
        "INSERT INTO categories (name, description, default_sla_hours) "
        "VALUES (%s, %s, %s)",
        categories,
    )
    cursor.execute("SELECT id, name FROM categories")
    cat_map = {name: cid for (cid, name) in cursor.fetchall()}
    ok(f"Inserted {len(categories)} categories.")
    return cat_map


def seed_requests(cursor, user_map, cat_map):
    # (title, desc, category, priority, status, requester, agent|None, sla_hours, created_days_ago)
    defs = [
        ("Laptop will not boot",
         "My work laptop shows a black screen after the latest Windows update.",
         "IT Support", "HIGH", "IN_PROGRESS", "uma@servicehub.dev", "gary@servicehub.dev", 24, 2),
        ("VPN connection drops repeatedly",
         "VPN disconnects every few minutes while working remotely.",
         "IT Support", "MEDIUM", "ASSIGNED", "victor@servicehub.dev", "nina@servicehub.dev", 24, 1),
        ("Request new monitor",
         "Requesting a second 27-inch monitor for my desk.",
         "Facilities", "LOW", "OPEN", "wendy@servicehub.dev", None, 72, 0),
        ("Payslip not received",
         "I did not receive my payslip for last month.",
         "HR", "MEDIUM", "RESOLVED", "uma@servicehub.dev", "nina@servicehub.dev", 48, 6),
        ("Access to analytics dashboard",
         "Need read access to the sales analytics dashboard.",
         "Access Mgmt", "HIGH", "CLOSED", "victor@servicehub.dev", "raj@servicehub.dev", 8, 10),
        ("Reimbursement for travel",
         "Submitting travel expenses for the client visit last week.",
         "Finance", "MEDIUM", "OPEN", "wendy@servicehub.dev", None, 48, 0),
        ("Air conditioning not working",
         "The AC on the 3rd floor east wing is not cooling.",
         "Facilities", "URGENT", "ON_HOLD", "uma@servicehub.dev", "raj@servicehub.dev", 72, 3),
        ("Email account locked",
         "My email account is locked after too many login attempts.",
         "IT Support", "URGENT", "RESOLVED", "victor@servicehub.dev", "gary@servicehub.dev", 24, 4),
    ]

    created = []
    seq = 1
    for d in defs:
        (title, description, cat, priority, status,
         req_email, agent_email, sla, created_days) = d
        created_at = days_ago(created_days)
        due_at = created_at + timedelta(hours=sla)
        resolved_at = days_ago(max(0, created_days - 1)) if status in ("RESOLVED", "CLOSED") else None
        closed_at = days_ago(max(0, created_days - 2)) if status == "CLOSED" else None

        cursor.execute(
            """INSERT INTO service_requests
                (reference_no, title, description, category_id, priority, status,
                 requester_id, assigned_agent_id, due_at, resolved_at, closed_at,
                 created_at, updated_at)
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
            (
                ref_no(seq), title, description, cat_map[cat], priority, status,
                user_map[req_email],
                user_map[agent_email] if agent_email else None,
                due_at, resolved_at, closed_at, created_at, created_at,
            ),
        )
        created.append({
            "id": cursor.lastrowid,
            "status": status,
            "req_email": req_email,
            "agent_email": agent_email,
            "created_at": created_at,
        })
        seq += 1

    ok(f"Inserted {len(defs)} service requests.")
    return created


def seed_history_and_comments(cursor, requests, user_map):
    admin_id = user_map["admin@servicehub.dev"]
    status_count = assign_count = comment_count = 0

    for r in requests:
        requester_id = user_map[r["req_email"]]
        agent_id = user_map[r["agent_email"]] if r["agent_email"] else None

        # Every request starts OPEN
        cursor.execute(
            """INSERT INTO status_history
                (request_id, old_status, new_status, changed_by, note, changed_at)
               VALUES (%s,%s,%s,%s,%s,%s)""",
            (r["id"], None, "OPEN", requester_id, "Request created", r["created_at"]),
        )
        status_count += 1

        if agent_id:
            cursor.execute(
                """INSERT INTO assignment_history
                    (request_id, from_agent_id, to_agent_id, assigned_by, assigned_at)
                   VALUES (%s,%s,%s,%s,%s)""",
                (r["id"], None, agent_id, admin_id, r["created_at"]),
            )
            assign_count += 1

            cursor.execute(
                """INSERT INTO status_history
                    (request_id, old_status, new_status, changed_by, note)
                   VALUES (%s,%s,%s,%s,%s)""",
                (r["id"], "OPEN", "ASSIGNED", admin_id, "Assigned to agent"),
            )
            status_count += 1

            if r["status"] not in ("OPEN", "ASSIGNED"):
                cursor.execute(
                    """INSERT INTO status_history
                        (request_id, old_status, new_status, changed_by, note)
                       VALUES (%s,%s,%s,%s,%s)""",
                    (r["id"], "ASSIGNED", r["status"], agent_id, f"Status moved to {r['status']}"),
                )
                status_count += 1

            cursor.execute(
                """INSERT INTO request_comments
                    (request_id, author_id, body, is_internal)
                   VALUES (%s,%s,%s,%s)""",
                (r["id"], agent_id, "Looking into this now, will update shortly.", False),
            )
            comment_count += 1

        cursor.execute(
            """INSERT INTO request_comments
                (request_id, author_id, body, is_internal)
               VALUES (%s,%s,%s,%s)""",
            (r["id"], requester_id, "Thanks, please let me know if you need more details.", False),
        )
        comment_count += 1

        cursor.execute(
            """INSERT INTO notifications (user_id, request_id, message)
               VALUES (%s,%s,%s)""",
            (requester_id, r["id"], f"Your request is now {r['status']}."),
        )

    ok(f"Inserted {status_count} status-history rows, "
       f"{assign_count} assignment rows, {comment_count} comments.")


# ---------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------
def main():
    log(f"Connecting to MySQL at {CONFIG['host']}:{CONFIG['port']} ...")

    # First connection without a selected DB, so schema.sql can create it.
    bootstrap = mysql.connector.connect(**CONFIG)
    try:
        if RUN_SCHEMA:
            cur = bootstrap.cursor()
            run_schema(cur)
            bootstrap.commit()
            cur.close()
        else:
            log("Skipping schema (--no-schema).")
    finally:
        bootstrap.close()

    # Reconnect with the database selected for seeding.
    conn = mysql.connector.connect(database=DB_NAME, **CONFIG)
    cursor = conn.cursor()
    try:
        if not RUN_SCHEMA:
            log("Clearing existing data ...")
            cursor.execute("SET FOREIGN_KEY_CHECKS = 0")
            for t in [
                "notifications", "attachments", "request_comments",
                "assignment_history", "status_history", "service_requests",
                "categories", "users", "roles",
            ]:
                cursor.execute(f"TRUNCATE TABLE {t}")
            cursor.execute("SET FOREIGN_KEY_CHECKS = 1")

        role_map = seed_roles(cursor)
        user_map = seed_users(cursor, role_map)
        cat_map = seed_categories(cursor)
        requests = seed_requests(cursor, user_map, cat_map)
        seed_history_and_comments(cursor, requests, user_map)

        conn.commit()
        ok("Seeding complete. ")
        print("\nDemo login: admin@servicehub.dev / Password@123")
    except Exception:
        conn.rollback()
        print("\033[31m[error]\033[0m Seeding failed, rolled back.")
        raise
    finally:
        cursor.close()
        conn.close()


if __name__ == "__main__":
    main()
