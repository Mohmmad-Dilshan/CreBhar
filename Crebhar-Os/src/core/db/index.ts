export { getDb, getSqliteClient } from './client';
export type { CrebharDatabase } from './client';
export {
  docFiles,
  docFolders,
  documents,
  education,
  profile,
  profileFields,
  settings,
  tasks,
} from './schema';
export type {
  DocFileRowRecord,
  DocFolderRowRecord,
  DocumentRowRecord,
  EducationRowRecord,
  NewTaskRowRecord,
  ProfileFieldRowRecord,
  ProfileRowRecord,
  TaskRowRecord,
} from './schema';
