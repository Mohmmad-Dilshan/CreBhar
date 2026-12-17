const m0000 = `
CREATE TABLE IF NOT EXISTS \`tasks\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`title\` text NOT NULL,
	\`notes\` text,
	\`due_at\` text,
	\`block\` text,
	\`priority\` integer DEFAULT 1 NOT NULL,
	\`repeat_rule\` text,
	\`alarm_on\` integer DEFAULT 0 NOT NULL,
	\`notif_id\` text,
	\`workspace_id\` integer,
	\`category_id\` integer,
	\`project_id\` integer,
	\`trip_id\` integer,
	\`subject_id\` integer,
	\`module\` text,
	\`done_at\` text,
	\`created_at\` text NOT NULL,
	\`updated_at\` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS \`idx_tasks_due_at\` ON \`tasks\` (\`due_at\`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS \`idx_tasks_done_at\` ON \`tasks\` (\`done_at\`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`settings\` (
	\`key\` text PRIMARY KEY NOT NULL,
	\`value\` text NOT NULL,
	\`updated_at\` text NOT NULL
);
`;

const m0001 = `
CREATE TABLE IF NOT EXISTS \`profile\` (
	\`id\` integer PRIMARY KEY NOT NULL,
	\`name\` text DEFAULT '' NOT NULL,
	\`dob\` text,
	\`phone\` text,
	\`email\` text,
	\`address_perm\` text,
	\`address_curr\` text,
	\`blood_group\` text,
	\`emergency_name\` text,
	\`emergency_phone\` text,
	\`github_url\` text,
	\`linkedin_url\` text,
	\`portfolio_url\` text,
	\`photo_path\` text,
	\`updated_at\` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`profile_fields\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`key\` text NOT NULL,
	\`value\` text NOT NULL,
	\`category\` text DEFAULT 'General' NOT NULL,
	\`sort_order\` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`doc_folders\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`name\` text NOT NULL,
	\`icon\` text DEFAULT 'folder' NOT NULL,
	\`parent_id\` integer,
	\`sort_order\` integer DEFAULT 0 NOT NULL,
	\`is_default\` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`documents\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`folder_id\` integer NOT NULL,
	\`title\` text NOT NULL,
	\`doc_type\` text DEFAULT 'Document' NOT NULL,
	\`issuer\` text,
	\`issue_date\` text,
	\`expiry_date\` text,
	\`number_last4\` text,
	\`tags\` text,
	\`notes\` text,
	\`created_at\` text NOT NULL,
	\`updated_at\` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS \`idx_documents_folder\` ON \`documents\` (\`folder_id\`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS \`idx_documents_expiry\` ON \`documents\` (\`expiry_date\`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`doc_files\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`document_id\` integer NOT NULL,
	\`path\` text NOT NULL,
	\`mime\` text NOT NULL,
	\`page_no\` integer DEFAULT 1 NOT NULL,
	\`size_bytes\` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS \`idx_doc_files_doc\` ON \`doc_files\` (\`document_id\`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`education\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`level\` text NOT NULL,
	\`institute\` text NOT NULL,
	\`board_univ\` text,
	\`year\` text,
	\`score\` text,
	\`score_type\` text DEFAULT '%' NOT NULL,
	\`document_id\` integer,
	\`sort_order\` integer DEFAULT 0 NOT NULL
);
`;

const m0002 = `
CREATE TABLE IF NOT EXISTS \`workspaces\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`name\` text NOT NULL,
	\`kind\` text DEFAULT 'personal' NOT NULL,
	\`parent_id\` integer,
	\`color\` text DEFAULT '#5B4BFF' NOT NULL,
	\`icon\` text DEFAULT 'briefcase' NOT NULL,
	\`sort_order\` integer DEFAULT 0 NOT NULL,
	\`archived\` integer DEFAULT 0 NOT NULL,
	\`created_at\` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`accounts\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`name\` text NOT NULL,
	\`type\` text DEFAULT 'bank' NOT NULL,
	\`opening_paise\` integer DEFAULT 0 NOT NULL,
	\`opening_date\` text NOT NULL,
	\`archived\` integer DEFAULT 0 NOT NULL,
	\`created_at\` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`categories\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`workspace_id\` integer NOT NULL,
	\`name\` text NOT NULL,
	\`kind\` text DEFAULT 'expense' NOT NULL,
	\`icon\` text DEFAULT 'tag' NOT NULL,
	\`sort_order\` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS \`idx_categories_ws\` ON \`categories\` (\`workspace_id\`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`transactions\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`workspace_id\` integer NOT NULL,
	\`account_id\` integer NOT NULL,
	\`kind\` text DEFAULT 'expense' NOT NULL,
	\`amount_paise\` integer NOT NULL,
	\`category_id\` integer,
	\`date\` text NOT NULL,
	\`note\` text,
	\`reimbursable\` integer DEFAULT 0 NOT NULL,
	\`reimbursed_at\` text,
	\`transfer_account_id\` integer,
	\`trip_id\` integer,
	\`project_id\` integer,
	\`created_at\` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS \`idx_tx_ws_date\` ON \`transactions\` (\`workspace_id\`, \`date\`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS \`idx_tx_acc_date\` ON \`transactions\` (\`account_id\`, \`date\`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`budgets\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`workspace_id\` integer NOT NULL,
	\`category_id\` integer NOT NULL,
	\`month\` text NOT NULL,
	\`limit_paise\` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`bills\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`workspace_id\` integer NOT NULL,
	\`name\` text NOT NULL,
	\`amount_paise\` integer NOT NULL,
	\`due_day\` integer DEFAULT 1 NOT NULL,
	\`repeat_rule\` text DEFAULT 'monthly' NOT NULL,
	\`alarm_on\` integer DEFAULT 1 NOT NULL,
	\`last_paid_month\` text,
	\`notif_id\` text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`loans\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`workspace_id\` integer NOT NULL,
	\`person\` text NOT NULL,
	\`direction\` text DEFAULT 'given' NOT NULL,
	\`amount_paise\` integer NOT NULL,
	\`given_on\` text NOT NULL,
	\`due_on\` text,
	\`settled_on\` text,
	\`note\` text
);
`;

const m0003 = `
ALTER TABLE \`tasks\` ADD COLUMN \`goal_id\` integer;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`important_days\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`title\` text NOT NULL,
	\`date\` text NOT NULL,
	\`kind\` text DEFAULT 'custom' NOT NULL,
	\`repeat_yearly\` integer DEFAULT 1 NOT NULL,
	\`remind_days_before\` integer DEFAULT 1 NOT NULL,
	\`workspace_id\` integer,
	\`notif_id\` text,
	\`note\` text,
	\`created_at\` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`monthly_reviews\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`workspace_id\` integer,
	\`month\` text NOT NULL,
	\`top_focus_json\` text DEFAULT '[]' NOT NULL,
	\`wins\` text,
	\`misses\` text,
	\`next_focus\` text,
	\`updated_at\` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`goals\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`workspace_id\` integer NOT NULL,
	\`title\` text NOT NULL,
	\`description\` text,
	\`unit\` text DEFAULT '%' NOT NULL,
	\`target_value\` integer DEFAULT 100 NOT NULL,
	\`current_value\` integer DEFAULT 0 NOT NULL,
	\`deadline\` text,
	\`status\` text DEFAULT 'active' NOT NULL,
	\`created_at\` text NOT NULL,
	\`updated_at\` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS \`milestones\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`goal_id\` integer NOT NULL,
	\`title\` text NOT NULL,
	\`done\` integer DEFAULT 0 NOT NULL,
	\`due_date\` text,
	\`sort_order\` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS \`idx_milestones_goal\` ON \`milestones\` (\`goal_id\`, \`sort_order\`);
`;

export const migrations = {
  journal: {
    entries: [
      {
        idx: 0,
        when: 1765958400000,
        tag: '0000_v02_tasks_core',
        breakpoints: true,
      },
      {
        idx: 1,
        when: 1765962000000,
        tag: '0001_v05_profile_vault',
        breakpoints: true,
      },
      {
        idx: 2,
        when: 1765965600000,
        tag: '0002_v07_workspaces_money',
        breakpoints: true,
      },
      {
        idx: 3,
        when: 1765969200000,
        tag: '0003_v08_planner_goals',
        breakpoints: true,
      },
    ],
  },
  migrations: {
    m0000,
    m0001,
    m0002,
    m0003,
  },
};
