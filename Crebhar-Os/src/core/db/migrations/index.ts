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
    ],
  },
  migrations: {
    m0000,
    m0001,
  },
};
