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

export const profile = sqliteTable('profile', {
  id: integer('id').primaryKey(),
  name: text('name').notNull().default(''),
  dob: text('dob'),
  phone: text('phone'),
  email: text('email'),
  addressPerm: text('address_perm'),
  addressCurr: text('address_curr'),
  bloodGroup: text('blood_group'),
  emergencyName: text('emergency_name'),
  emergencyPhone: text('emergency_phone'),
  githubUrl: text('github_url'),
  linkedinUrl: text('linkedin_url'),
  portfolioUrl: text('portfolio_url'),
  photoPath: text('photo_path'),
  updatedAt: text('updated_at').notNull(),
});

export const profileFields = sqliteTable('profile_fields', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  key: text('key').notNull(),
  value: text('value').notNull(),
  category: text('category').notNull().default('General'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const docFolders = sqliteTable('doc_folders', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  icon: text('icon').notNull().default('folder'),
  parentId: integer('parent_id'),
  sortOrder: integer('sort_order').notNull().default(0),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
});

export const documents = sqliteTable('documents', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  folderId: integer('folder_id').notNull(),
  title: text('title').notNull(),
  docType: text('doc_type').notNull().default('Document'),
  issuer: text('issuer'),
  issueDate: text('issue_date'),
  expiryDate: text('expiry_date'),
  numberLast4: text('number_last4'),
  tags: text('tags'),
  notes: text('notes'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const docFiles = sqliteTable('doc_files', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  documentId: integer('document_id').notNull(),
  path: text('path').notNull(),
  mime: text('mime').notNull(),
  pageNo: integer('page_no').notNull().default(1),
  sizeBytes: integer('size_bytes').notNull().default(0),
});

export const education = sqliteTable('education', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  level: text('level').notNull(),
  institute: text('institute').notNull(),
  boardUniv: text('board_univ'),
  year: text('year'),
  score: text('score'),
  scoreType: text('score_type').notNull().default('%'),
  documentId: integer('document_id'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export type TaskRowRecord = typeof tasks.$inferSelect;
export type NewTaskRowRecord = typeof tasks.$inferInsert;
export type ProfileRowRecord = typeof profile.$inferSelect;
export type ProfileFieldRowRecord = typeof profileFields.$inferSelect;
export type DocFolderRowRecord = typeof docFolders.$inferSelect;
export type DocumentRowRecord = typeof documents.$inferSelect;
export type DocFileRowRecord = typeof docFiles.$inferSelect;
export type EducationRowRecord = typeof education.$inferSelect;
