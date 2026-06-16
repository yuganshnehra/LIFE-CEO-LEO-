import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';

let db = null;

export function initDatabase() {
  const dbPath = path.join(app.getPath('userData'), 'life-ceo.db');
  db = new Database(dbPath);

  // Enable WAL mode for better performance
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      life_goal TEXT NOT NULL,
      goal_deadline TEXT,
      personal_why TEXT,
      ceo_tone TEXT DEFAULT 'balanced',
      wake_time TEXT DEFAULT '07:00',
      checkin_time TEXT DEFAULT '21:00',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS milestones (
      id INTEGER PRIMARY KEY,
      user_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      target_date TEXT,
      completed INTEGER DEFAULT 0,
      order_index INTEGER,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY,
      milestone_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      scheduled_date TEXT NOT NULL,
      completed INTEGER DEFAULT 0,
      completed_at DATETIME,
      FOREIGN KEY(milestone_id) REFERENCES milestones(id)
    );

    CREATE TABLE IF NOT EXISTS checkins (
      id INTEGER PRIMARY KEY,
      user_id INTEGER,
      date TEXT NOT NULL,
      tasks_total INTEGER,
      tasks_done INTEGER,
      user_note TEXT,
      ceo_response TEXT,
      mood_score INTEGER,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS memory_log (
      id INTEGER PRIMARY KEY,
      user_id INTEGER,
      event_type TEXT,
      content TEXT,
      date TEXT,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);

  console.log('Database initialized at:', dbPath);
  return db;
}

export function getDb() {
  return db;
}

// ── USER OPERATIONS ──

export function isFirstRun() {
  const row = db.prepare('SELECT COUNT(*) as count FROM users').get();
  return row.count === 0;
}

export function getUser() {
  const user = db.prepare('SELECT * FROM users LIMIT 1').get();
  if (user) {
    const deadline = new Date(user.goal_deadline);
    const now = new Date();
    user.days_remaining = Math.max(0, Math.ceil((deadline - now) / (1000 * 60 * 60 * 24)));
  }
  return user;
}

export function createUser(data) {
  const stmt = db.prepare(`
    INSERT INTO users (name, life_goal, goal_deadline, personal_why, ceo_tone, wake_time, checkin_time)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(
    data.name,
    data.life_goal,
    data.goal_deadline,
    data.personal_why,
    data.ceo_tone || 'balanced',
    data.wake_time || '07:00',
    data.checkin_time || '21:00'
  );
  return result.lastInsertRowid;
}

export function updateUser(data) {
  const fields = [];
  const values = [];

  for (const [key, value] of Object.entries(data)) {
    if (key !== 'id' && value !== undefined) {
      fields.push(`${key} = ?`);
      values.push(value);
    }
  }

  if (fields.length === 0) return;

  const stmt = db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = 1`);
  stmt.run(...values);
}

// ── MILESTONE OPERATIONS ──

export function getMilestones() {
  return db.prepare('SELECT * FROM milestones WHERE user_id = 1 ORDER BY order_index').all();
}

export function createMilestones(milestones) {
  const stmt = db.prepare(`
    INSERT INTO milestones (user_id, title, description, target_date, order_index)
    VALUES (1, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((items) => {
    for (const m of items) {
      stmt.run(m.title, m.description, m.target_date, m.order_index);
    }
  });

  insertMany(milestones);
}

export function updateMilestone(id, data) {
  if (data.completed !== undefined) {
    db.prepare('UPDATE milestones SET completed = ? WHERE id = ?').run(data.completed, id);
  }
}

export function getCurrentMilestone() {
  return db.prepare(
    'SELECT * FROM milestones WHERE user_id = 1 AND completed = 0 ORDER BY order_index LIMIT 1'
  ).get();
}

// ── TASK OPERATIONS ──

export function getTasksByDate(date) {
  return db.prepare('SELECT * FROM tasks WHERE scheduled_date = ?').all(date);
}

export function createTasks(tasks, milestoneId, date) {
  const stmt = db.prepare(`
    INSERT INTO tasks (milestone_id, title, description, scheduled_date)
    VALUES (?, ?, ?, ?)
  `);

  const insertMany = db.transaction((items) => {
    for (const t of items) {
      stmt.run(milestoneId, t.title, t.description, date);
    }
  });

  insertMany(tasks);
  return getTasksByDate(date);
}

export function updateTask(id, data) {
  if (data.completed !== undefined) {
    const completedAt = data.completed === 1 ? new Date().toISOString() : null;
    db.prepare('UPDATE tasks SET completed = ?, completed_at = ? WHERE id = ?')
      .run(data.completed, completedAt, id);
  }
}

export function getRecentCompletions(days = 7) {
  const results = db.prepare(`
    SELECT scheduled_date as date,
           COUNT(*) as total,
           SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as done
    FROM tasks
    WHERE scheduled_date >= date('now', '-' || ? || ' days')
    GROUP BY scheduled_date
    ORDER BY scheduled_date DESC
  `).all(days);
  return results;
}

// ── CHECKIN OPERATIONS ──

export function getCheckins(limit = 30) {
  return db.prepare('SELECT * FROM checkins WHERE user_id = 1 ORDER BY date DESC LIMIT ?').all(limit);
}

export function getAllCheckins() {
  return db.prepare('SELECT * FROM checkins WHERE user_id = 1 ORDER BY date DESC').all();
}

export function createCheckin(data) {
  const stmt = db.prepare(`
    INSERT INTO checkins (user_id, date, tasks_total, tasks_done, user_note, ceo_response, mood_score)
    VALUES (1, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(data.date, data.tasks_total, data.tasks_done, data.user_note, data.ceo_response, data.mood_score);
  return result.lastInsertRowid;
}

export function getCheckinByDate(date) {
  return db.prepare('SELECT * FROM checkins WHERE user_id = 1 AND date = ?').get(date);
}

// ── MEMORY LOG OPERATIONS ──

export function getMemoryLog(limit = 10) {
  return db.prepare('SELECT * FROM memory_log WHERE user_id = 1 ORDER BY date DESC LIMIT ?').all(limit);
}

export function addMemory(data) {
  const stmt = db.prepare(`
    INSERT INTO memory_log (user_id, event_type, content, date)
    VALUES (1, ?, ?, ?)
  `);
  stmt.run(data.event_type, data.content, data.date || new Date().toISOString().split('T')[0]);
}

// ── STREAK & STATS ──

export function getStreakData() {
  const checkins = db.prepare(`
    SELECT date, tasks_total, tasks_done 
    FROM checkins 
    WHERE user_id = 1 
    ORDER BY date DESC
  `).all();

  let currentStreak = 0;
  let bestStreak = 0;
  let tempStreak = 0;
  let failureStreak = 0;
  let countingFailures = true;

  for (const checkin of checkins) {
    const rate = checkin.tasks_total > 0 ? checkin.tasks_done / checkin.tasks_total : 0;

    if (rate >= 0.5) {
      tempStreak++;
      if (countingFailures) {
        countingFailures = false;
      }
    } else {
      if (tempStreak > bestStreak) bestStreak = tempStreak;
      tempStreak = 0;
    }

    if (countingFailures && rate < 0.5) {
      failureStreak++;
    }
  }

  if (tempStreak > bestStreak) bestStreak = tempStreak;

  // Current streak is the ongoing streak (from most recent day backwards)
  for (const checkin of checkins) {
    const rate = checkin.tasks_total > 0 ? checkin.tasks_done / checkin.tasks_total : 0;
    if (rate >= 0.5) {
      currentStreak++;
    } else {
      break;
    }
  }

  return {
    currentStreak,
    bestStreak,
    failureStreak,
    totalCheckins: checkins.length,
  };
}

// ── DATA EXPORT & RESET ──

export function exportAllData() {
  return {
    users: db.prepare('SELECT * FROM users').all(),
    milestones: db.prepare('SELECT * FROM milestones').all(),
    tasks: db.prepare('SELECT * FROM tasks').all(),
    checkins: db.prepare('SELECT * FROM checkins').all(),
    memory_log: db.prepare('SELECT * FROM memory_log').all(),
  };
}

export function resetAllData() {
  db.exec(`
    DELETE FROM memory_log;
    DELETE FROM checkins;
    DELETE FROM tasks;
    DELETE FROM milestones;
    DELETE FROM users;
  `);
}

export function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}
