export type ToeflCategory = 'listening' | 'structure' | 'reading';

export type ListeningPartFilter = 'all' | 'A' | 'B' | 'C';

export const CATEGORY_LABELS: Record<ToeflCategory, string> = {
  listening: 'Listening Comprehension',
  structure: 'Structure & Written Expression',
  reading: 'Reading Comprehension',
};

export type DifficultyLevel = 'dasar' | 'menengah' | 'simulasi';

export type OptionKey = 'A' | 'B' | 'C' | 'D';

export type QuestionSubType =
  | 'incomplete_sentence'
  | 'written_expression'
  | 'warmup_drill'
  | 'listening_part_a'
  | 'listening_part_b'
  | 'listening_part_c'
  | 'reading_comprehension';

export type QuestionSource =
  | 'local_curated'
  | 'local_udayana'
  | 'local_modul'
  | 'ai_generated';

export interface QuestionExplanation {
  rule: string;
  correctReason: string;
  whyWrong: Partial<Record<OptionKey, string>>;
  correction?: string;
}

export interface BaseQuestion {
  id: string;
  category: ToeflCategory;
  subType: QuestionSubType;
  moduleId: number;
  moduleName: string;
  topicTag: string;
  difficulty: DifficultyLevel;
  source: QuestionSource;
  sourceFile?: string;
  optionsCompletedByApp?: boolean;
  readingPassageId?: string;
  listeningGroupId?: string;
  evidenceQuote?: string;

  prompt: string;
  options: Record<OptionKey, string>;
  correct: OptionKey;
  explanation: QuestionExplanation;
}

export interface ReadingPassageBundle {
  passageId: string;
  title: string;
  moduleId: number;
  moduleName: string;
  topicTag: string;
  difficulty: DifficultyLevel;
  source: QuestionSource;
  sourceFile?: string;
  paragraphs: string[];
  numberedLines?: string[];
  questions: BaseQuestion[];
}

export type VoiceRole = 'male_1' | 'female_1' | 'male_2' | 'narrator';

export interface ListeningTurn {
  speaker: string;
  voiceRole: VoiceRole;
  text: string;
}

export interface ListeningBundle {
  audioGroupId: string;
  part: 'A' | 'B' | 'C';
  title: string;
  moduleId: number;
  moduleName: string;
  topicTag: string;
  difficulty: DifficultyLevel;
  source: QuestionSource;
  turns: ListeningTurn[];
  keyEvidenceText?: string;
  questions: BaseQuestion[];
}

export interface CheatSheetTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface CheatSheetSection {
  title: string;
  formula?: string;
  points: string[];
  examples?: string[];
  table?: CheatSheetTable;
}

export interface ModuleMetadata {
  moduleId: number;
  slug: string;
  title: string;
  subtitle: string;
  sourceFiles: string[];
  supportedCategories: ToeflCategory[];
  examWeightNote: string;
  summary: string;
  keyTopics: string[];
  cheatSheetSections: CheatSheetSection[];
  aiPromptContext: string;
  embeddedExerciseCount: number;
}

export type SourceMode = 'local' | 'ai' | 'hybrid';

export interface PracticeSessionConfig {
  category: ToeflCategory;
  moduleIds: number[];
  difficulty: DifficultyLevel | 'campuran';
  questionCount: number;
  sourceMode: SourceMode;
  listeningPart?: ListeningPartFilter;
}

export interface SessionAnswerRecord {
  questionId: string;
  moduleId: number;
  topicTag: string;
  chosen: OptionKey;
  correct: OptionKey;
  isCorrect: boolean;
}

export interface SessionRecord {
  sessionId: string;
  timestamp: string;
  category: ToeflCategory;
  selectedModules: number[];
  difficulty: DifficultyLevel | 'campuran';
  sourceMode: SourceMode;
  usedFallback?: boolean;
  listeningPart?: ListeningPartFilter;
  totalQuestions: number;
  answeredCount?: number;
  correctCount: number;
  wrongCount: number;
  accuracyPct: number;
  answers: SessionAnswerRecord[];
  questions?: ClientQuestion[];
  readingPassages?: ClientReadingPassage[];
  listeningBundles?: ClientListeningBundle[];
}

export interface CategoryStat {
  category: ToeflCategory;
  sessionsCount: number;
  attempts: number;
  correctCount: number;
  wrongCount: number;
  accuracyPct: number;
}

export interface TopicStat {
  moduleId: number;
  topicTag: string;
  attempts: number;
  wrongCount: number;
  accuracyPct: number;
}

export interface ModuleStat {
  moduleId: number;
  attempts: number;
  correctCount: number;
  wrongCount: number;
  accuracyPct: number;
}

export interface ProgressDatabase {
  schemaVersion: number;
  updatedAt: string;
  sessions: SessionRecord[];
  moduleStats: Record<string, ModuleStat>;
  topicWeaknesses: Record<string, TopicStat>;
}

export interface DashboardAnalytics {
  totalSessions: number;
  totalQuestionsAnswered: number;
  totalCorrect: number;
  totalWrong: number;
  overallAccuracyPct: number;
  categoryStats: Record<ToeflCategory, CategoryStat>;
  weakTopics: Array<TopicStat & { moduleName: string }>;
}

export interface ClientQuestion {
  id: string;
  category: ToeflCategory;
  subType: QuestionSubType;
  moduleId: number;
  moduleName: string;
  topicTag: string;
  difficulty: DifficultyLevel;
  source: QuestionSource;
  sourceFile?: string;
  optionsCompletedByApp?: boolean;
  readingPassageId?: string;
  listeningGroupId?: string;
  evidenceQuote?: string;
  prompt: string;
  options: Record<OptionKey, string>;
  // Revealed only after evaluation or session completion
  correct?: OptionKey;
  explanation?: QuestionExplanation;
}

export interface ClientReadingPassage {
  passageId: string;
  title: string;
  moduleId: number;
  moduleName: string;
  topicTag: string;
  difficulty: DifficultyLevel;
  source: QuestionSource;
  sourceFile?: string;
  paragraphs: string[];
  numberedLines?: string[];
}

export interface ClientListeningBundle {
  audioGroupId: string;
  part: 'A' | 'B' | 'C';
  title: string;
  moduleId: number;
  moduleName: string;
  topicTag: string;
  difficulty: DifficultyLevel;
  source: QuestionSource;
  turns: ListeningTurn[];
  keyEvidenceText?: string;
  questionIds: string[];
}

export interface ClientSessionPayload {
  sessionId: string;
  createdAt: string;
  completedAt?: string;
  config: PracticeSessionConfig;
  usedFallback: boolean;
  notice?: string;
  questions: ClientQuestion[];
  readingPassages: ClientReadingPassage[];
  listeningBundles: ClientListeningBundle[];
  answers: Record<string, SessionAnswerRecord>;
}

export interface ModuleBreakdownItem {
  moduleId: number;
  moduleName: string;
  total: number;
  correct: number;
  wrong: number;
  accuracyPct: number;
}

export interface TopicBreakdownItem {
  topicTag: string;
  moduleId: number;
  total: number;
  correct: number;
  wrong: number;
  accuracyPct: number;
}

export interface SessionSummaryData {
  sessionId: string;
  category: ToeflCategory;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  accuracyPct: number;
  moduleBreakdown: ModuleBreakdownItem[];
  topicBreakdown: TopicBreakdownItem[];
  weakTopics: TopicBreakdownItem[];
}

