import type {
  BaseQuestion,
  ListeningBundle,
  ReadingPassageBundle,
  ToeflCategory,
} from '@/lib/types/toefl';
import structureHtmlRaw from './structure-html.json';
import structureModulRaw from './structure-modul.json';
import structureUdayanaRaw from './structure-udayana.json';
import readingBankRaw from './reading-bank.json';
import listeningBankRaw from './listening-bank.json';

export const STRUCTURE_HTML_QUESTIONS = structureHtmlRaw as BaseQuestion[];
export const STRUCTURE_MODUL_QUESTIONS = structureModulRaw as BaseQuestion[];
export const STRUCTURE_UDAYANA_QUESTIONS = structureUdayanaRaw as BaseQuestion[];

export const ALL_STRUCTURE_QUESTIONS: BaseQuestion[] = [
  ...STRUCTURE_HTML_QUESTIONS,
  ...STRUCTURE_MODUL_QUESTIONS,
  ...STRUCTURE_UDAYANA_QUESTIONS,
];

export const READING_PASSAGE_BUNDLES = readingBankRaw as ReadingPassageBundle[];
export const LISTENING_BUNDLES = listeningBankRaw as ListeningBundle[];

export const ALL_READING_QUESTIONS: BaseQuestion[] = READING_PASSAGE_BUNDLES.flatMap(
  (bundle) => bundle.questions
);

export const ALL_LISTENING_QUESTIONS: BaseQuestion[] = LISTENING_BUNDLES.flatMap(
  (bundle) => bundle.questions
);

export function getBankCountsByCategory(): Record<ToeflCategory, number> {
  return {
    listening: ALL_LISTENING_QUESTIONS.length,
    structure: ALL_STRUCTURE_QUESTIONS.length,
    reading: ALL_READING_QUESTIONS.length,
  };
}

export function getQuestionCountByModule(moduleId: number): number {
  return (
    ALL_STRUCTURE_QUESTIONS.filter((q) => q.moduleId === moduleId).length +
    ALL_READING_QUESTIONS.filter((q) => q.moduleId === moduleId).length +
    ALL_LISTENING_QUESTIONS.filter((q) => q.moduleId === moduleId).length
  );
}
