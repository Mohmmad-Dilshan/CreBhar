export type AppLanguage = 'en' | 'hinglish' | 'hi' | 'gu';

export interface LanguageOption {
  code: AppLanguage;
  nativeLabel: string;
  englishLabel: string;
  speechLocale: string;
}

export const APP_LANGUAGES: readonly LanguageOption[] = [
  {
    code: 'en',
    nativeLabel: 'English',
    englishLabel: 'Clean international English',
    speechLocale: 'en-IN',
  },
  {
    code: 'hinglish',
    nativeLabel: 'Hinglish',
    englishLabel: 'Roman Hindi + English',
    speechLocale: 'hi-IN',
  },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi (Devanagari)', speechLocale: 'hi-IN' },
  { code: 'gu', nativeLabel: 'ગુજરાતી', englishLabel: 'Gujarati', speechLocale: 'gu-IN' },
] as const;

export function isAppLanguage(value: unknown): value is AppLanguage {
  return value === 'en' || value === 'hinglish' || value === 'hi' || value === 'gu';
}

export const EN_STRINGS = {
  // Tabs
  tab_today: 'Today',
  tab_plan: 'Plan',
  tab_agent: 'Agent',
  tab_more: 'More',

  // Common Actions
  common_save: 'Save',
  common_cancel: 'Cancel',
  common_delete: 'Delete',
  common_edit: 'Edit',
  common_add: 'Add',
  common_close: 'Close',
  common_back: 'Back',
  common_done: 'Done',
  common_search: 'Search',
  common_confirm: 'Confirm',
  common_all: 'All',
  common_delete_title: 'Confirm Delete',
  common_delete_body: 'This item will be permanently removed.',

  // Today Screen
  today_title: 'Today',
  today_pending_summary: '{pending} left · {done} completed',
  today_empty_title: 'All clear for today',
  today_empty_body: 'Tap + to add a task with time, repeat rules, or an exact reminder.',
  today_add_first: 'Add Task',
  today_overdue: 'Overdue',
  today_completed: 'Completed',
  today_hint: 'Tap to edit · Swipe right for done · Swipe left to delete',
  today_loading: 'Loading tasks...',

  // Plan Screen
  plan_eyebrow: 'Schedule & Priorities',
  plan_title: 'Plan',
  plan_mode_list: 'List',
  plan_mode_month: 'Month',
  plan_mode_goals: 'Goals',
  plan_empty_title: 'Nothing scheduled ahead',
  plan_empty_body: 'Add upcoming tasks or switch to Month to manage important dates and reviews.',
  plan_add_tomorrow: 'Plan for Tomorrow',
  plan_important_days: 'Important Days',
  plan_month_review: 'Month Review',

  // Agent Screen
  agent_title: 'Assistant',
  agent_mode_offline: 'On-device rules',
  agent_mode_llm: 'Private LLM mode',
  agent_empty_title: 'Your personal assistant',
  agent_empty_body:
    'Log expenses, schedule reminders, track study hours, save ideas, or find vault documents in natural language.',
  agent_input_placeholder: 'Ask or add anything...',
  agent_confirm_run: 'Confirm & Run',
  agent_executed: 'Done',
  agent_clear_title: 'Clear Conversation',
  agent_clear_body: 'Remove all saved assistant messages from this device?',

  // More Hub
  more_eyebrow: 'Life OS',
  more_title: 'Explore',
  more_section_overview: 'Overview',
  more_section_finance: 'Finance & Work',
  more_section_life: 'Productivity & Life',
  more_section_vault: 'Vault & Identity',
  more_section_system: 'System',

  mod_dashboard_title: 'Dashboard',
  mod_dashboard_sub: 'Balance, tasks, alerts & expiring docs',
  mod_money_title: 'Money',
  mod_money_sub: 'Accounts, ledger, budgets, bills & loans',
  mod_work_title: 'Work & Projects',
  mod_work_sub: 'Projects, timer, kanban & daily logs',
  mod_goals_title: 'Goals',
  mod_goals_sub: 'Targets, milestones & linked tasks',
  mod_ideas_title: 'Idea Bank',
  mod_ideas_sub: 'Scoring matrix & quick conversion',
  mod_notes_title: 'Notes',
  mod_notes_sub: 'Folders, tags & locked private vault',
  mod_focus_title: 'Focus Timer',
  mod_focus_sub: 'Pomodoro sessions with completion alert',
  mod_habits_title: 'Habits',
  mod_habits_sub: 'Daily streaks & check-offs',
  mod_stats_title: 'Insights & Review',
  mod_stats_sub: 'Weekly charts & evening check-in',
  mod_study_title: 'Study & Career',
  mod_study_sub: 'Subjects, exams, certs & applications',
  mod_travel_title: 'Travel',
  mod_travel_sub: 'Trips, packing, tickets & budgets',
  mod_home_title: 'Home',
  mod_home_sub: 'Groceries, chores & warranties',
  mod_vault_title: 'Document Vault',
  mod_vault_sub: 'Encrypted IDs, biometrics & A4 print',
  mod_checklists_title: 'Doc Checklists',
  mod_checklists_sub: 'Job, KYC, travel & admission packets',
  mod_profile_title: 'Profile',
  mod_profile_sub: 'Personal details, links & quick share',
  mod_settings_title: 'Settings',
  mod_settings_sub: 'Language, themes, alarms & backup',

  // Settings
  settings_title: 'Settings',
  settings_section_language: 'Language',
  settings_section_theme: 'Appearance',
  settings_section_backup: 'Backup & Export',
  settings_section_modules: 'Visible Modules',
  settings_section_reminders: 'Reminders & Quiet Hours',
  settings_section_security: 'Security & Data',
  settings_erase_title: 'Erase All Local Data',
  settings_erase_sub: 'Permanently wipe database, vault files & keys',
  settings_restore_guide: 'Restore Guide',
  settings_quiet_hours: 'Quiet Hours (10 PM – 7 AM)',
  settings_quiet_hours_sub: 'Silence brief nudges overnight',
  settings_version_label: 'Local-first personal OS',

  // Themes
  theme_light_title: 'Light',
  theme_light_sub: 'Crisp daylight iOS look',
  theme_dark_title: 'Dark',
  theme_dark_sub: 'Balanced slate dark mode',
  theme_midnight_title: 'Midnight OLED',
  theme_midnight_sub: 'True black battery-saving contrast',
  theme_cream_title: 'Cream',
  theme_cream_sub: 'Warm paper editorial feel',
  theme_auto_title: 'System Auto',
  theme_auto_sub: 'Follow device setting',
} as const;

export type TranslationKey = keyof typeof EN_STRINGS;
export type TranslationDict = Record<TranslationKey, string>;

const HINGLISH_STRINGS: TranslationDict = {
  ...EN_STRINGS,
  tab_today: 'Aaj',
  tab_plan: 'Plan',
  tab_agent: 'Agent',
  tab_more: 'More',

  common_save: 'Save Karo',
  common_cancel: 'Cancel',
  common_delete: 'Delete',
  common_edit: 'Edit',
  common_add: 'Jodo',
  common_close: 'Band Karo',
  common_back: 'Peeche',
  common_done: 'Ho Gaya',
  common_search: 'Khojo',
  common_confirm: 'Confirm',
  common_all: 'Sab',
  common_delete_title: 'Delete Confirm Karo',
  common_delete_body: 'Ye item permanently hat jayega.',

  today_title: 'Aaj',
  today_pending_summary: '{pending} baaki · {done} ho gaye',
  today_empty_title: 'Aaj sab saaf hai',
  today_empty_body: '+ dabake task, repeat rule ya exact alarm jodo.',
  today_add_first: 'Pehla Task Jodo',
  today_overdue: 'Pichhla Baaki',
  today_completed: 'Ho Gaye',
  today_hint: 'Tap se edit · Right swipe done · Left swipe delete',
  today_loading: 'Tasks load ho rahe hain...',

  plan_eyebrow: 'Aage ka plan',
  plan_empty_title: 'Aage kuch nahi',
  plan_empty_body: 'Kal ka task add karo ya Month me Important Days dekho.',
  plan_add_tomorrow: 'Kal ke liye add karo',
  plan_important_days: 'Important Days',
  plan_month_review: 'Month Review',

  agent_mode_offline: 'Offline rules',
  agent_mode_llm: 'Private LLM mode',
  agent_empty_title: 'Aapka Personal Agent',
  agent_empty_body:
    'Hinglish me bolkar ya likhkar task, kharcha, study, idea ya vault search karo.',
  agent_input_placeholder: 'Bolo ya likho...',
  agent_confirm_run: 'Confirm & Run',
  agent_executed: 'Ho Gaya',
  agent_clear_title: 'Chat Clear Karo',
  agent_clear_body: 'Saari agent chat history hatayein?',

  more_title: 'Explore',
  more_section_overview: 'Overview',
  more_section_finance: 'Paisa aur Kaam',
  more_section_life: 'Zindagi aur Focus',
  more_section_vault: 'Vault aur Docs',
  more_section_system: 'System',

  mod_money_sub: 'Accounts, ledger, budget, bills aur udhaar',
  mod_goals_sub: 'Targets, milestones aur linked tasks',
  mod_notes_sub: 'Folders, tags aur private lock notes',
  mod_habits_sub: 'Roz ki habits aur streaks',
  mod_stats_sub: 'Weekly charts aur raat ka review',
  mod_vault_sub: 'Encrypted docs, lock aur A4 print',
  mod_settings_sub: 'Bhasha, themes, alarm aur backup',

  settings_section_language: 'Bhasha (Language)',
  settings_section_theme: 'Theme (Appearance)',
  settings_section_backup: 'Backup aur Export',
  settings_section_modules: 'Modules Show/Hide',
  settings_section_reminders: 'Reminders aur Quiet Hours',
  settings_section_security: 'Security aur Data',
  settings_erase_title: 'Saara Data Erase Karo',
  settings_erase_sub: 'SQLite, vault files aur keys permanently delete honge',
  settings_quiet_hours: 'Quiet Hours (Raat 10 – Subah 7)',
  settings_quiet_hours_sub: 'Raat me extra nudges silent rahenge',
  settings_version_label: 'Offline-first personal Life OS',

  theme_light_sub: 'Saaf daylight iOS look',
  theme_dark_sub: 'Raat ke liye soft dark mode',
  theme_midnight_sub: 'Pure black OLED high-contrast',
  theme_cream_sub: 'Warm paper editorial palette',
  theme_auto_sub: 'Phone setting ke hisaab se',
};

const HI_STRINGS: TranslationDict = {
  ...EN_STRINGS,
  tab_today: 'आज',
  tab_plan: 'योजना',
  tab_agent: 'सहायक',
  tab_more: 'अधिक',

  common_save: 'सहेजें',
  common_cancel: 'रद्द करें',
  common_delete: 'हटाएं',
  common_edit: 'संपादित करें',
  common_add: 'जोड़ें',
  common_close: 'बंद करें',
  common_back: 'वापस',
  common_done: 'पूर्ण',
  common_search: 'खोजें',
  common_confirm: 'पुष्टि करें',
  common_all: 'सभी',
  common_delete_title: 'हटाने की पुष्टि',
  common_delete_body: 'यह आइटम स्थायी रूप से हट जाएगा।',

  today_title: 'आज',
  today_pending_summary: '{pending} शेष · {done} पूर्ण',
  today_empty_title: 'आज सब पूरा है',
  today_empty_body: 'नया कार्य, दोहराव नियम या अलार्म जोड़ने के लिए + दबाएं।',
  today_add_first: 'कार्य जोड़ें',
  today_overdue: 'लंबित',
  today_completed: 'पूर्ण कार्य',
  today_hint: 'बदलने के लिए टैप · पूर्ण के लिए दाएँ स्वाइप · हटाने के लिए बाएँ',
  today_loading: 'लोड हो रहा है...',

  plan_eyebrow: 'आगे की योजना',
  plan_title: 'योजना',
  plan_mode_list: 'सूची',
  plan_mode_month: 'माह',
  plan_mode_goals: 'लक्ष्य',
  plan_empty_title: 'आगे कोई कार्य नहीं',
  plan_empty_body: 'कल का कार्य जोड़ें या माह टैब में महत्वपूर्ण दिन देखें।',
  plan_add_tomorrow: 'कल के लिए जोड़ें',
  plan_important_days: 'महत्वपूर्ण दिन',
  plan_month_review: 'मासिक समीक्षा',

  agent_title: 'सहायक',
  agent_mode_offline: 'ऑफ़लाइन नियम',
  agent_mode_llm: 'निजी LLM मोड',
  agent_empty_title: 'आपका व्यक्तिगत सहायक',
  agent_empty_body: 'बोलकर या लिखकर कार्य, खर्च, पढ़ाई, विचार या दस्तावेज़ खोजें।',
  agent_input_placeholder: 'कुछ पूछें या जोड़ें...',
  agent_confirm_run: 'पुष्टि कर चलाएं',
  agent_executed: 'पूर्ण',
  agent_clear_title: 'चैट साफ़ करें',
  agent_clear_body: 'क्या सभी संदेश हटाने हैं?',

  more_title: 'सभी मॉड्यूल',
  more_section_overview: 'सारांश',
  more_section_finance: 'वित्त और कार्य',
  more_section_life: 'दैनिक जीवन',
  more_section_vault: 'वॉल्ट और पहचान',
  more_section_system: 'सिस्टम',

  mod_dashboard_title: 'डैशबोर्ड',
  mod_money_title: 'धन और खाते',
  mod_work_title: 'कार्य और प्रोजेक्ट',
  mod_goals_title: 'लक्ष्य',
  mod_ideas_title: 'आइडिया बैंक',
  mod_notes_title: 'नोट्स',
  mod_focus_title: 'फ़ोकस टाइमर',
  mod_habits_title: 'आदतें',
  mod_stats_title: 'आँकड़े और समीक्षा',
  mod_study_title: 'पढ़ाई और करियर',
  mod_travel_title: 'यात्रा',
  mod_home_title: 'घर प्रबंधन',
  mod_vault_title: 'डॉक्यूमेंट वॉल्ट',
  mod_checklists_title: 'चेकलिस्ट',
  mod_profile_title: 'प्रोफ़ाइल',
  mod_settings_title: 'सेटिंग्स',

  settings_title: 'सेटिंग्स',
  settings_section_language: 'भाषा',
  settings_section_theme: 'थीम (रूप)',
  settings_section_backup: 'बैकअप और निर्यात',
  settings_section_modules: 'मॉड्यूल दृश्यता',
  settings_section_reminders: 'रिमाइंडर और शांत समय',
  settings_section_security: 'सुरक्षा और डेटा',
  settings_erase_title: 'सभी डेटा मिटाएं',
  settings_quiet_hours: 'शांत समय (रात 10 – सुबह 7)',
  settings_version_label: 'ऑफ़लाइन-फर्स्ट व्यक्तिगत OS',

  theme_light_title: 'लाइट',
  theme_dark_title: 'डार्क',
  theme_midnight_title: 'मिडनाइट OLED',
  theme_cream_title: 'क्रीम',
  theme_auto_title: 'सिस्टम ऑटो',
};

const GU_STRINGS: TranslationDict = {
  ...EN_STRINGS,
  tab_today: 'આજે',
  tab_plan: 'આયોજન',
  tab_agent: 'મદદનીશ',
  tab_more: 'વધુ',

  common_save: 'સાચવો',
  common_cancel: 'રદ કરો',
  common_delete: 'કાઢી નાખો',
  common_edit: 'ફેરફાર કરો',
  common_add: 'ઉમેરો',
  common_close: 'બંધ કરો',
  common_back: 'પાછળ',
  common_done: 'પૂર્ણ',
  common_search: 'શોધો',
  common_confirm: 'ખાતરી કરો',
  common_all: 'બધું',
  common_delete_title: 'કાઢી નાખવાની ખાતરી',
  common_delete_body: 'આ આઇટમ કાયમ માટે દૂર થશે.',

  today_title: 'આજે',
  today_pending_summary: '{pending} બાકી · {done} પૂર્ણ',
  today_empty_title: 'આજે બધું પૂર્ણ છે',
  today_empty_body: 'નવું કામ, રિપીટ નિયમ અથવા એલાર્મ ઉમેરવા + દબાવો.',
  today_add_first: 'કામ ઉમેરો',
  today_overdue: 'બાકી રહેલ',
  today_completed: 'પૂર્ણ થયેલ',
  today_loading: 'લોડ થઈ રહ્યું છે...',

  plan_eyebrow: 'આગળનું આયોજન',
  plan_title: 'આયોજન',
  plan_mode_list: 'યાદી',
  plan_mode_month: 'મહિનો',
  plan_mode_goals: 'લક્ષ્ય',
  plan_empty_title: 'આગળ કોઈ કામ નથી',
  plan_add_tomorrow: 'આવતીકાલ માટે ઉમેરો',
  plan_important_days: 'મહત્વના દિવસો',
  plan_month_review: 'માસિક સમીક્ષા',

  agent_title: 'મદદનીશ',
  agent_input_placeholder: 'કંઈક પૂછો અથવા ઉમેરો...',
  agent_confirm_run: 'ખાતરી કરી ચલાવો',
  agent_executed: 'પૂર્ણ',

  more_title: 'બધા મોડ્યુલ',
  more_section_overview: 'સારાંશ',
  more_section_finance: 'નાણાં અને કામ',
  more_section_life: 'દૈનિક જીવન',
  more_section_vault: 'વોલ્ટ અને ઓળખ',
  more_section_system: 'સિસ્ટમ',

  mod_dashboard_title: 'ડેશબોર્ડ',
  mod_money_title: 'પૈસા અને ખાતાં',
  mod_work_title: 'કામ અને પ્રોજેક્ટ',
  mod_goals_title: 'લક્ષ્ય',
  mod_ideas_title: 'આઇડિયા બેંક',
  mod_notes_title: 'નોટ્સ',
  mod_focus_title: 'ફોકસ ટાઇમર',
  mod_habits_title: 'ટેવો',
  mod_stats_title: 'આંકડા અને સમીક્ષા',
  mod_study_title: 'અભ્યાસ અને કારકિર્દી',
  mod_travel_title: 'મુસાફરી',
  mod_home_title: 'ઘર સંચાલન',
  mod_vault_title: 'ડોક્યુમેન્ટ વોલ્ટ',
  mod_checklists_title: 'ચેકલિસ્ટ',
  mod_profile_title: 'પ્રોફાઇલ',
  mod_settings_title: 'સેટિંગ્સ',

  settings_title: 'સેટિંગ્સ',
  settings_section_language: 'ભાષા',
  settings_section_theme: 'થીમ (દેખાવ)',
  settings_section_backup: 'બેકઅપ અને નિકાસ',
  settings_section_modules: 'મોડ્યુલ બતાવો/છુપાવો',
  settings_section_reminders: 'રિમાઇન્ડર અને શાંત સમય',
  settings_section_security: 'સુરક્ષા અને ડેટા',
  settings_erase_title: 'બધો ડેટા ભૂંસી નાખો',
  settings_quiet_hours: 'શાંત સમય (રાત્રે 10 – સવારે 7)',
  settings_version_label: 'ઓફલાઇન-ફર્સ્ટ પર્સનલ OS',
};

export const DICTIONARIES: Record<AppLanguage, TranslationDict> = {
  en: EN_STRINGS,
  hinglish: HINGLISH_STRINGS,
  hi: HI_STRINGS,
  gu: GU_STRINGS,
};

export function translate(
  lang: AppLanguage,
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  const dict = DICTIONARIES[lang] ?? EN_STRINGS;
  let text = dict[key] ?? EN_STRINGS[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, String(v));
    }
  }
  return text;
}
