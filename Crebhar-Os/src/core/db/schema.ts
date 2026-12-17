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
  goalId: integer('goal_id'),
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

export const workspaces = sqliteTable('workspaces', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  kind: text('kind').notNull().default('personal'), // personal | office | startup | affiliate | group
  parentId: integer('parent_id'),
  color: text('color').notNull().default('#5B4BFF'),
  icon: text('icon').notNull().default('briefcase'),
  sortOrder: integer('sort_order').notNull().default(0),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
});

export const accounts = sqliteTable('accounts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  type: text('type').notNull().default('bank'), // cash | upi | bank | wallet
  openingPaise: integer('opening_paise').notNull().default(0),
  openingDate: text('opening_date').notNull(),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
});

export const categories = sqliteTable('categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull(),
  name: text('name').notNull(),
  kind: text('kind').notNull().default('expense'), // expense | income | task
  icon: text('icon').notNull().default('tag'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const transactions = sqliteTable('transactions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull(),
  accountId: integer('account_id').notNull(),
  kind: text('kind').notNull().default('expense'), // income | expense | transfer
  amountPaise: integer('amount_paise').notNull(),
  categoryId: integer('category_id'),
  date: text('date').notNull(),
  note: text('note'),
  reimbursable: integer('reimbursable', { mode: 'boolean' }).notNull().default(false),
  reimbursedAt: text('reimbursed_at'),
  transferAccountId: integer('transfer_account_id'),
  tripId: integer('trip_id'),
  projectId: integer('project_id'),
  createdAt: text('created_at').notNull(),
});

export const budgets = sqliteTable('budgets', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull(),
  categoryId: integer('category_id').notNull(),
  month: text('month').notNull(),
  limitPaise: integer('limit_paise').notNull(),
});

export const bills = sqliteTable('bills', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull(),
  name: text('name').notNull(),
  amountPaise: integer('amount_paise').notNull(),
  dueDay: integer('due_day').notNull().default(1),
  repeatRule: text('repeat_rule').notNull().default('monthly'),
  alarmOn: integer('alarm_on', { mode: 'boolean' }).notNull().default(true),
  lastPaidMonth: text('last_paid_month'),
  notifId: text('notif_id'),
});

export const loans = sqliteTable('loans', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull(),
  person: text('person').notNull(),
  direction: text('direction').notNull().default('given'), // given | taken
  amountPaise: integer('amount_paise').notNull(),
  givenOn: text('given_on').notNull(),
  dueOn: text('due_on'),
  settledOn: text('settled_on'),
  note: text('note'),
});

export const importantDays = sqliteTable('important_days', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  date: text('date').notNull(), // YYYY-MM-DD
  kind: text('kind').notNull().default('custom'), // birthday | anniversary | deadline | renewal | exam | custom
  repeatYearly: integer('repeat_yearly', { mode: 'boolean' }).notNull().default(true),
  remindDaysBefore: integer('remind_days_before').notNull().default(1),
  workspaceId: integer('workspace_id'),
  notifId: text('notif_id'),
  note: text('note'),
  createdAt: text('created_at').notNull(),
});

export const monthlyReviews = sqliteTable('monthly_reviews', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id'),
  month: text('month').notNull(), // YYYY-MM
  topFocusJson: text('top_focus_json').notNull().default('[]'),
  wins: text('wins'),
  misses: text('misses'),
  nextFocus: text('next_focus'),
  updatedAt: text('updated_at').notNull(),
});

export const goals = sqliteTable('goals', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull(),
  title: text('title').notNull(),
  description: text('description'),
  unit: text('unit').notNull().default('%'),
  targetValue: integer('target_value').notNull().default(100),
  currentValue: integer('current_value').notNull().default(0),
  deadline: text('deadline'),
  status: text('status').notNull().default('active'), // active | done | paused
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const milestones = sqliteTable('milestones', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  goalId: integer('goal_id').notNull(),
  title: text('title').notNull(),
  done: integer('done', { mode: 'boolean' }).notNull().default(false),
  dueDate: text('due_date'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const ideas = sqliteTable('ideas', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull(),
  title: text('title').notNull(),
  problem: text('problem'),
  audience: text('audience'),
  impact: integer('impact').notNull().default(3),
  effort: integer('effort').notNull().default(3),
  cost: integer('cost').notNull().default(2),
  speed: integer('speed').notNull().default(3),
  fit: integer('fit').notNull().default(3),
  score: integer('score').notNull().default(50),
  verdict: text('verdict').notNull().default('later'),
  verdictOverride: text('verdict_override'),
  notes: text('notes'),
  status: text('status').notNull().default('raw'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const notes = sqliteTable('notes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull(),
  folder: text('folder').notNull().default('General'),
  title: text('title').notNull(),
  body: text('body').notNull().default(''),
  tagsJson: text('tags_json').notNull().default('[]'),
  pinned: integer('pinned', { mode: 'boolean' }).notNull().default(false),
  isPrivate: integer('is_private', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const checklists = sqliteTable('checklists', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull(),
  title: text('title').notNull(),
  templateKind: text('template_kind').notNull().default('custom'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const checklistItems = sqliteTable('checklist_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  checklistId: integer('checklist_id').notNull(),
  title: text('title').notNull(),
  done: integer('done', { mode: 'boolean' }).notNull().default(false),
  documentId: integer('document_id'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const focusSessions = sqliteTable('focus_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull().default(1),
  taskId: integer('task_id'),
  subjectId: integer('subject_id'),
  mode: text('mode').notNull().default('25'),
  plannedMinutes: integer('planned_minutes').notNull().default(25),
  actualMinutes: integer('actual_minutes').notNull().default(25),
  startedAt: text('started_at').notNull(),
  endedAt: text('ended_at').notNull(),
  completed: integer('completed', { mode: 'boolean' }).notNull().default(true),
  note: text('note'),
});

export const habits = sqliteTable('habits', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull().default(1),
  title: text('title').notNull(),
  frequency: text('frequency').notNull().default('daily'), // daily | weekdays | weekly
  reminderTime: text('reminder_time'),
  color: text('color').notNull().default('#0D9488'),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
});

export const habitLogs = sqliteTable('habit_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  habitId: integer('habit_id').notNull(),
  date: text('date').notNull(), // YYYY-MM-DD
  done: integer('done', { mode: 'boolean' }).notNull().default(true),
});

export const subjects = sqliteTable('subjects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull().default(1),
  name: text('name').notNull(),
  code: text('code'),
  targetHours: integer('target_hours').notNull().default(20),
  color: text('color').notNull().default('#2563EB'),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
});

export const studySessions = sqliteTable('study_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  subjectId: integer('subject_id').notNull(),
  durationMinutes: integer('duration_minutes').notNull().default(30),
  date: text('date').notNull(),
  topic: text('topic'),
  createdAt: text('created_at').notNull(),
});

export const exams = sqliteTable('exams', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  subjectId: integer('subject_id'),
  title: text('title').notNull(),
  examDate: text('exam_date').notNull(),
  syllabusNotes: text('syllabus_notes'),
  scoreObtained: text('score_obtained'),
  maxScore: text('max_score'),
});

export const certifications = sqliteTable('certifications', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  issuer: text('issuer').notNull(),
  issuedOn: text('issued_on'),
  expiryDate: text('expiry_date'),
  documentId: integer('document_id'),
});

export const skills = sqliteTable('skills', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  level: text('level').notNull().default('intermediate'),
  hoursLogged: integer('hours_logged').notNull().default(0),
});

export const applications = sqliteTable('applications', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  company: text('company').notNull(),
  role: text('role').notNull(),
  status: text('status').notNull().default('applied'), // applied | interview | offer | rejected
  appliedOn: text('applied_on').notNull(),
  nextFollowUp: text('next_follow_up'),
  notes: text('notes'),
});

export const projects = sqliteTable('projects', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull().default(2),
  name: text('name').notNull(),
  clientName: text('client_name'),
  status: text('status').notNull().default('active'), // active | on_hold | done
  deadline: text('deadline'),
  billingNote: text('billing_note'),
  createdAt: text('created_at').notNull(),
});

export const timeEntries = sqliteTable('time_entries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  projectId: integer('project_id').notNull(),
  workspaceId: integer('workspace_id').notNull().default(2),
  startedAt: text('started_at').notNull(),
  endedAt: text('ended_at').notNull(),
  durationMinutes: integer('duration_minutes').notNull().default(0),
  note: text('note'),
});

export const workLogs = sqliteTable('work_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull().default(2),
  projectId: integer('project_id'),
  date: text('date').notNull(),
  summary: text('summary').notNull(),
  nextAction: text('next_action'),
  invoiceDueDate: text('invoice_due_date'),
  invoiceSettled: integer('invoice_settled', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
});

export const trips = sqliteTable('trips', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull().default(1),
  title: text('title').notNull(),
  destination: text('destination').notNull(),
  startDate: text('start_date').notNull(),
  endDate: text('end_date'),
  budgetPaise: integer('budget_paise').notNull().default(0),
  notes: text('notes'),
  status: text('status').notNull().default('upcoming'), // upcoming | ongoing | done
  createdAt: text('created_at').notNull(),
});

export const tripItems = sqliteTable('trip_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  tripId: integer('trip_id').notNull(),
  kind: text('kind').notNull().default('packing'), // packing | itinerary | ticket
  title: text('title').notNull(),
  dayDate: text('day_date'),
  done: integer('done', { mode: 'boolean' }).notNull().default(false),
  documentId: integer('document_id'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const homeItems = sqliteTable('home_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  workspaceId: integer('workspace_id').notNull().default(1),
  kind: text('kind').notNull().default('grocery'), // grocery | chore | maintenance | warranty
  title: text('title').notNull(),
  quantityOrCadence: text('quantity_or_cadence'),
  dueDate: text('due_date'),
  done: integer('done', { mode: 'boolean' }).notNull().default(false),
  documentId: integer('document_id'),
  notes: text('notes'),
  createdAt: text('created_at').notNull(),
});

export const agentMessages = sqliteTable('agent_messages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  role: text('role').notNull(), // user | assistant
  text: text('text').notNull(),
  intentJson: text('intent_json'),
  mode: text('mode').notNull().default('rules'), // rules | llm
  createdAt: text('created_at').notNull(),
});

export type TaskRowRecord = typeof tasks.$inferSelect;
export type NewTaskRowRecord = typeof tasks.$inferInsert;
export type ProfileRowRecord = typeof profile.$inferSelect;
export type ProfileFieldRowRecord = typeof profileFields.$inferSelect;
export type DocFolderRowRecord = typeof docFolders.$inferSelect;
export type DocumentRowRecord = typeof documents.$inferSelect;
export type DocFileRowRecord = typeof docFiles.$inferSelect;
export type EducationRowRecord = typeof education.$inferSelect;
export type WorkspaceRowRecord = typeof workspaces.$inferSelect;
export type AccountRowRecord = typeof accounts.$inferSelect;
export type CategoryRowRecord = typeof categories.$inferSelect;
export type TransactionRowRecord = typeof transactions.$inferSelect;
export type BudgetRowRecord = typeof budgets.$inferSelect;
export type BillRowRecord = typeof bills.$inferSelect;
export type LoanRowRecord = typeof loans.$inferSelect;
export type ImportantDayRowRecord = typeof importantDays.$inferSelect;
export type MonthlyReviewRowRecord = typeof monthlyReviews.$inferSelect;
export type GoalRowRecord = typeof goals.$inferSelect;
export type MilestoneRowRecord = typeof milestones.$inferSelect;
export type IdeaRowRecord = typeof ideas.$inferSelect;
export type NoteRowRecord = typeof notes.$inferSelect;
export type ChecklistRowRecord = typeof checklists.$inferSelect;
export type ChecklistItemRowRecord = typeof checklistItems.$inferSelect;
export type FocusSessionRowRecord = typeof focusSessions.$inferSelect;
export type HabitRowRecord = typeof habits.$inferSelect;
export type HabitLogRowRecord = typeof habitLogs.$inferSelect;
export type SubjectRowRecord = typeof subjects.$inferSelect;
export type StudySessionRowRecord = typeof studySessions.$inferSelect;
export type ExamRowRecord = typeof exams.$inferSelect;
export type CertificationRowRecord = typeof certifications.$inferSelect;
export type SkillRowRecord = typeof skills.$inferSelect;
export type ApplicationRowRecord = typeof applications.$inferSelect;
export type ProjectRowRecord = typeof projects.$inferSelect;
export type TimeEntryRowRecord = typeof timeEntries.$inferSelect;
export type WorkLogRowRecord = typeof workLogs.$inferSelect;
export type TripRowRecord = typeof trips.$inferSelect;
export type TripItemRowRecord = typeof tripItems.$inferSelect;
export type HomeItemRowRecord = typeof homeItems.$inferSelect;
export type AgentMessageRowRecord = typeof agentMessages.$inferSelect;
