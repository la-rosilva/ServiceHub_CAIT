/**
 * ServiceHub — Database Seed Script
 * ---------------------------------
 * Creates the schema (optional) and populates the MySQL database with
 * demo data: roles, users, categories, service requests, comments,
 * status history and assignment history.
 *
 * Usage:
 *   1. cp .env.example .env   (then edit DB credentials)
 *   2. npm install
 *   3. npm run seed           (runs: node seed.js)
 *
 * Flags:
 *   --no-schema   Skip running schema.sql (assume tables already exist)
 */

'use strict';

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const DB_HOST = process.env.DB_HOST || 'localhost';
const IS_LOCAL_DB = ['localhost', '127.0.0.1', '::1'].includes(DB_HOST.toLowerCase());

const CONFIG = {
  host: DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'servicehub',
  allowPublicKeyRetrieval: IS_LOCAL_DB,
};

const RUN_SCHEMA = !process.argv.includes('--no-schema');

// ---------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------
const log = (msg) => console.log(`\x1b[36m[seed]\x1b[0m ${msg}`);
const ok = (msg) => console.log(`\x1b[32m[ok]\x1b[0m   ${msg}`);

function hash(plain) {
  // 10 rounds matches Spring Security's default BCryptPasswordEncoder
  return bcrypt.hashSync(plain, 10);
}

/** Pad a number to generate a reference like SR-2026-000012 */
function refNo(seq) {
  return `SR-2026-${String(seq).padStart(6, '0')}`;
}

/** Return a Date offset by the given hours from now. */
function hoursFromNow(h) {
  return new Date(Date.now() + h * 3600 * 1000);
}
function daysAgo(d) {
  return new Date(Date.now() - d * 24 * 3600 * 1000);
}

// ---------------------------------------------------------------------
// Schema runner
// ---------------------------------------------------------------------
async function runSchema(connection) {
  const schemaPath = path.join(__dirname, 'schema.sql');
  if (!fs.existsSync(schemaPath)) {
    throw new Error(`schema.sql not found at ${schemaPath}`);
  }
  const sql = fs.readFileSync(schemaPath, 'utf8');
  log('Applying schema.sql ...');
  await connection.query(sql); // multipleStatements must be enabled
  ok('Schema created / reset.');
}

// ---------------------------------------------------------------------
// Seed data
// ---------------------------------------------------------------------
async function seedRoles(conn) {
  const roles = [
    ['ADMIN', 'Full platform administrator'],
    ['AGENT', 'Support agent who resolves requests'],
    ['USER', 'End user who raises requests'],
  ];
  await conn.query(
    'INSERT INTO roles (name, description) VALUES ?',
    [roles]
  );
  const [rows] = await conn.query('SELECT id, name FROM roles');
  const map = {};
  rows.forEach((r) => (map[r.name] = r.id));
  ok(`Inserted ${roles.length} roles.`);
  return map;
}

async function seedUsers(conn, roleMap) {
  // password for every demo account is: Password@123
  const pw = hash('Password@123');
  const users = [
    ['Alice Admin',   'admin@servicehub.dev',   pw, roleMap.ADMIN],
    ['Gary Agent',    'gary@servicehub.dev',    pw, roleMap.AGENT],
    ['Nina Agent',    'nina@servicehub.dev',    pw, roleMap.AGENT],
    ['Raj Agent',     'raj@servicehub.dev',     pw, roleMap.AGENT],
    ['Uma User',      'uma@servicehub.dev',     pw, roleMap.USER],
    ['Victor User',   'victor@servicehub.dev',  pw, roleMap.USER],
    ['Wendy User',    'wendy@servicehub.dev',   pw, roleMap.USER],
  ];
  await conn.query(
    'INSERT INTO users (full_name, email, password_hash, role_id) VALUES ?',
    [users]
  );
  const [rows] = await conn.query('SELECT id, email FROM users');
  const map = {};
  rows.forEach((r) => (map[r.email] = r.id));
  ok(`Inserted ${users.length} users (password for all: Password@123).`);
  return map;
}

async function seedCategories(conn) {
  const categories = [
    ['IT Support',   'Hardware, software, network and account issues', 24],
    ['HR',           'Payroll, leave, benefits and HR queries',        48],
    ['Facilities',   'Office, building and equipment maintenance',     72],
    ['Finance',      'Reimbursements, invoices and finance queries',   48],
    ['Access Mgmt',  'System access and permission requests',          8],
  ];
  await conn.query(
    'INSERT INTO categories (name, description, default_sla_hours) VALUES ?',
    [categories]
  );
  const [rows] = await conn.query('SELECT id, name FROM categories');
  const map = {};
  rows.forEach((r) => (map[r.name] = r.id));
  ok(`Inserted ${categories.length} categories.`);
  return map;
}

async function seedRequests(conn, userMap, catMap) {
  // [title, desc, category, priority, status, requesterEmail, agentEmail|null, slaHours, createdDaysAgo]
  const defs = [
    ['Laptop will not boot', 'My work laptop shows a black screen after the latest Windows update.',
      'IT Support', 'HIGH', 'IN_PROGRESS', 'uma@servicehub.dev', 'gary@servicehub.dev', 24, 2],
    ['VPN connection drops repeatedly', 'VPN disconnects every few minutes while working remotely.',
      'IT Support', 'MEDIUM', 'ASSIGNED', 'victor@servicehub.dev', 'nina@servicehub.dev', 24, 1],
    ['Request new monitor', 'Requesting a second 27-inch monitor for my desk.',
      'Facilities', 'LOW', 'OPEN', 'wendy@servicehub.dev', null, 72, 0],
    ['Payslip not received', 'I did not receive my payslip for last month.',
      'HR', 'MEDIUM', 'RESOLVED', 'uma@servicehub.dev', 'nina@servicehub.dev', 48, 6],
    ['Access to analytics dashboard', 'Need read access to the sales analytics dashboard.',
      'Access Mgmt', 'HIGH', 'CLOSED', 'victor@servicehub.dev', 'raj@servicehub.dev', 8, 10],
    ['Reimbursement for travel', 'Submitting travel expenses for the client visit last week.',
      'Finance', 'MEDIUM', 'OPEN', 'wendy@servicehub.dev', null, 48, 0],
    ['Air conditioning not working', 'The AC on the 3rd floor east wing is not cooling.',
      'Facilities', 'URGENT', 'ON_HOLD', 'uma@servicehub.dev', 'raj@servicehub.dev', 72, 3],
    ['Email account locked', 'My email account is locked after too many login attempts.',
      'IT Support', 'URGENT', 'RESOLVED', 'victor@servicehub.dev', 'gary@servicehub.dev', 24, 4],
  ];

  const createdIds = [];
  let seq = 1;
  for (const d of defs) {
    const [title, description, cat, priority, status, reqEmail, agentEmail, sla, createdDays] = d;
    const createdAt = daysAgo(createdDays);
    const dueAt = new Date(createdAt.getTime() + sla * 3600 * 1000);
    const resolvedAt = ['RESOLVED', 'CLOSED'].includes(status) ? daysAgo(Math.max(0, createdDays - 1)) : null;
    const closedAt = status === 'CLOSED' ? daysAgo(Math.max(0, createdDays - 2)) : null;

    const [res] = await conn.query(
      `INSERT INTO service_requests
        (reference_no, title, description, category_id, priority, status,
         requester_id, assigned_agent_id, due_at, resolved_at, closed_at, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        refNo(seq++),
        title,
        description,
        catMap[cat],
        priority,
        status,
        userMap[reqEmail],
        agentEmail ? userMap[agentEmail] : null,
        dueAt,
        resolvedAt,
        closedAt,
        createdAt,
        createdAt,
      ]
    );
    createdIds.push({ id: res.insertId, status, reqEmail, agentEmail, createdAt });
  }
  ok(`Inserted ${defs.length} service requests.`);
  return createdIds;
}

async function seedHistoryAndComments(conn, requests, userMap) {
  const adminId = userMap['admin@servicehub.dev'];
  let statusCount = 0;
  let assignCount = 0;
  let commentCount = 0;

  for (const r of requests) {
    const requesterId = userMap[r.reqEmail];
    const agentId = r.agentEmail ? userMap[r.agentEmail] : null;

    // Every request starts OPEN
    await conn.query(
      `INSERT INTO status_history (request_id, old_status, new_status, changed_by, note, changed_at)
       VALUES (?,?,?,?,?,?)`,
      [r.id, null, 'OPEN', requesterId, 'Request created', r.createdAt]
    );
    statusCount++;

    // If assigned, record assignment + status transition
    if (agentId) {
      await conn.query(
        `INSERT INTO assignment_history (request_id, from_agent_id, to_agent_id, assigned_by, assigned_at)
         VALUES (?,?,?,?,?)`,
        [r.id, null, agentId, adminId, r.createdAt]
      );
      assignCount++;

      await conn.query(
        `INSERT INTO status_history (request_id, old_status, new_status, changed_by, note)
         VALUES (?,?,?,?,?)`,
        [r.id, 'OPEN', 'ASSIGNED', adminId, 'Assigned to agent']
      );
      statusCount++;

      // Final status transition if beyond ASSIGNED
      if (!['OPEN', 'ASSIGNED'].includes(r.status)) {
        await conn.query(
          `INSERT INTO status_history (request_id, old_status, new_status, changed_by, note)
           VALUES (?,?,?,?,?)`,
          [r.id, 'ASSIGNED', r.status, agentId, `Status moved to ${r.status}`]
        );
        statusCount++;
      }

      // A sample comment from the agent
      await conn.query(
        `INSERT INTO request_comments (request_id, author_id, body, is_internal)
         VALUES (?,?,?,?)`,
        [r.id, agentId, 'Looking into this now, will update shortly.', false]
      );
      commentCount++;
    }

    // A sample comment from the requester
    await conn.query(
      `INSERT INTO request_comments (request_id, author_id, body, is_internal)
       VALUES (?,?,?,?)`,
      [r.id, requesterId, 'Thanks, please let me know if you need more details.', false]
    );
    commentCount++;

    // Notification to requester
    await conn.query(
      `INSERT INTO notifications (user_id, request_id, message)
       VALUES (?,?,?)`,
      [requesterId, r.id, `Your request is now ${r.status}.`]
    );
  }
  ok(`Inserted ${statusCount} status-history rows, ${assignCount} assignment rows, ${commentCount} comments.`);
}

// ---------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------
async function main() {
  log(`Connecting to MySQL at ${CONFIG.host}:${CONFIG.port} ...`);

  // First connection without a selected DB, so schema.sql can create it.
  const bootstrap = await mysql.createConnection({
    host: CONFIG.host,
    port: CONFIG.port,
    user: CONFIG.user,
    password: CONFIG.password,
    allowPublicKeyRetrieval: CONFIG.allowPublicKeyRetrieval,
    multipleStatements: true,
  });

  try {
    if (RUN_SCHEMA) {
      await runSchema(bootstrap);
    } else {
      log('Skipping schema (--no-schema).');
    }
  } finally {
    await bootstrap.end();
  }

  // Reconnect with the database selected for seeding.
  const conn = await mysql.createConnection({ ...CONFIG, multipleStatements: true });

  try {
    await conn.beginTransaction();

    if (!RUN_SCHEMA) {
      // Clear existing data when reusing an existing schema.
      log('Clearing existing data ...');
      await conn.query('SET FOREIGN_KEY_CHECKS = 0');
      for (const t of [
        'notifications', 'attachments', 'request_comments',
        'assignment_history', 'status_history', 'service_requests',
        'categories', 'users', 'roles',
      ]) {
        await conn.query(`TRUNCATE TABLE ${t}`);
      }
      await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    }

    const roleMap = await seedRoles(conn);
    const userMap = await seedUsers(conn, roleMap);
    const catMap = await seedCategories(conn);
    const requests = await seedRequests(conn, userMap, catMap);
    await seedHistoryAndComments(conn, requests, userMap);

    await conn.commit();
    ok('Seeding complete. 🎉');
    console.log('\nDemo login: admin@servicehub.dev / Password@123');
  } catch (err) {
    await conn.rollback();
    console.error('\x1b[31m[error]\x1b[0m Seeding failed, rolled back.');
    throw err;
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
