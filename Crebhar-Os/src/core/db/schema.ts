import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const tasks = sqliteTable('tasks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  notes: text('notes'),
  dueAt: text('due_at'),
  block: text('block'),
  priority: integer('priority').notNull().default(1),
  repeatRule: text('repeat_rule'),
  alarmOn: integer('alarm_on', { mode: 'boolean' }).notNull().default(false),
  notifId: text('notif_id'),
  workspaceId: integer('workspace_id'),
  categoryId: integer('category_id'),
  projectId: integer('project_id'),
  tripId: integer('trip_id'),
  subjectId: integer('subject_id'),
  module: text('module'),
  doneAt: text('done_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export type TaskRowRecord = typeof tasks.$inferSelect;
export type NewTaskRowRecord = typeof tasks.$inferInsert;
