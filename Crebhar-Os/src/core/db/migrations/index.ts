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

export const migrations = {
  journal: {
    entries: [
      {
        idx: 0,
        when: 1765958400000,
        tag: '0000_v02_tasks_core',
        breakpoints: true,
      },
    ],
  },
  migrations: {
    m0000,
  },
};
