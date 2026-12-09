import {
  ALL_STRUCTURE_QUESTIONS,
  LISTENING_BUNDLES,
  READING_PASSAGE_BUNDLES,
} from '@/data/bank';
import { getModulesByCategory } from '@/data/modules';
import type {
  BaseQuestion,
  DifficultyLevel,
  ListeningBundle,
  ListeningPartFilter,
  PracticeSessionConfig,
  ReadingPassageBundle,
  ToeflCategory,
} from '@/lib/types/toefl';

export interface SelectionResult {
  questions: BaseQuestion[];
  readingPassages: ReadingPassageBundle[];
  listeningBundles: ListeningBundle[];
  notice?: string;
}

export interface ModuleDifficultyCounts {
  total: number;
  dasar: number;
  menengah: number;
  simulasi: number;
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function matchesDifficulty(
  itemDifficulty: DifficultyLevel,
  requested: DifficultyLevel | 'campuran'
): boolean {
  return requested === 'campuran' || itemDifficulty === requested;
}

export function getModuleBankBreakdown(
  category: ToeflCategory
): Record<number, ModuleDifficultyCounts> {
  const result: Record<number, ModuleDifficultyCounts> = {};
  const supportedModules = getModulesByCategory(category);

  for (const mod of supportedModules) {
    result[mod.moduleId] = { total: 0, dasar: 0, menengah: 0, simulasi: 0 };
  }

  const sourcePool =
    category === 'structure'
      ? ALL_STRUCTURE_QUESTIONS
      : category === 'reading'
        ? READING_PASSAGE_BUNDLES.flatMap((b) => b.questions)
        : LISTENING_BUNDLES.flatMap((b) => b.questions);

  for (const q of sourcePool) {
    if (!result[q.moduleId]) {
      result[q.moduleId] = { total: 0, dasar: 0, menengah: 0, simulasi: 0 };
    }
    result[q.moduleId].total += 1;
    result[q.moduleId][q.difficulty] += 1;
  }

  return result;
}

export function getAvailableLocalStats(
  category: ToeflCategory,
  moduleIds: number[],
  difficulty: DifficultyLevel | 'campuran'
): { exactCount: number; totalModuleCount: number; passageCount: number } {
  const selectedSet = new Set(moduleIds);

  if (category === 'structure') {
    const inModules = ALL_STRUCTURE_QUESTIONS.filter((q) => selectedSet.has(q.moduleId));
    const exact = inModules.filter((q) => matchesDifficulty(q.difficulty, difficulty));
    return {
      exactCount: exact.length,
      totalModuleCount: inModules.length,
      passageCount: 0,
    };
  }

  if (category === 'reading') {
    const inModules = READING_PASSAGE_BUNDLES.filter((b) => selectedSet.has(b.moduleId));
    const exactBundles = inModules.filter((b) => matchesDifficulty(b.difficulty, difficulty));
    return {
      exactCount: exactBundles.reduce((sum, b) => sum + b.questions.length, 0),
      totalModuleCount: inModules.reduce((sum, b) => sum + b.questions.length, 0),
      passageCount: exactBundles.length,
    };
  }

  const inModules = LISTENING_BUNDLES.filter((b) => selectedSet.has(b.moduleId));
  const exactBundles = inModules.filter((b) => matchesDifficulty(b.difficulty, difficulty));
  return {
    exactCount: exactBundles.reduce((sum, b) => sum + b.questions.length, 0),
    totalModuleCount: inModules.reduce((sum, b) => sum + b.questions.length, 0),
    passageCount: exactBundles.length,
  };
}

function selectBalancedStructure(
  config: PracticeSessionConfig,
  excludeSet: Set<string>
): SelectionResult {
  const notices: string[] = [];
  const selectedModules = [...new Set(config.moduleIds)].sort((a, b) => a - b);

  // Build per-module pools preferring unseen questions & exact difficulty
  const perModuleQueues = new Map<number, BaseQuestion[]>();
  const usedIds = new Set<string>();

  for (const modId of selectedModules) {
    const modQuestions = ALL_STRUCTURE_QUESTIONS.filter((q) => q.moduleId === modId);
    const exact = modQuestions.filter((q) => matchesDifficulty(q.difficulty, config.difficulty));
    const rest = modQuestions.filter((q) => !matchesDifficulty(q.difficulty, config.difficulty));

    const exactUnseen = shuffleArray(exact.filter((q) => !excludeSet.has(q.id)));
    const exactSeen = shuffleArray(exact.filter((q) => excludeSet.has(q.id)));
    const restUnseen = shuffleArray(rest.filter((q) => !excludeSet.has(q.id)));
    const restSeen = shuffleArray(rest.filter((q) => excludeSet.has(q.id)));

    // Keep exact difficulty ahead; allow widening if exact pool isn't enough
    perModuleQueues.set(modId, [...exactUnseen, ...exactSeen, ...restUnseen, ...restSeen]);
  }

  // First pass: pick ONLY exact difficulty round-robin across selected modules
  const chosen: BaseQuestion[] = [];
  const exactPointers = new Map<number, BaseQuestion[]>();
  for (const modId of selectedModules) {
    const queue = perModuleQueues.get(modId) ?? [];
    exactPointers.set(
      modId,
      queue.filter((q) => matchesDifficulty(q.difficulty, config.difficulty))
    );
  }

  let madeProgress = true;
  while (chosen.length < config.questionCount && madeProgress) {
    madeProgress = false;
    for (const modId of selectedModules) {
      if (chosen.length >= config.questionCount) break;
      const list = exactPointers.get(modId) ?? [];
      while (list.length > 0) {
        const nextQ = list.shift()!;
        if (!usedIds.has(nextQ.id)) {
          usedIds.add(nextQ.id);
          chosen.push(nextQ);
          madeProgress = true;
          break;
        }
      }
    }
  }

  // Second pass: if exact difficulty pool across selected modules was smaller than requested, widen within same selected modules
  if (chosen.length < config.questionCount) {
    const fallbackPointers = new Map<number, BaseQuestion[]>();
    for (const modId of selectedModules) {
      const queue = perModuleQueues.get(modId) ?? [];
      fallbackPointers.set(
        modId,
        queue.filter((q) => !usedIds.has(q.id))
      );
    }

    let widened = false;
    let progress = true;
    while (chosen.length < config.questionCount && progress) {
      progress = false;
      for (const modId of selectedModules) {
        if (chosen.length >= config.questionCount) break;
        const list = fallbackPointers.get(modId) ?? [];
        while (list.length > 0) {
          const nextQ = list.shift()!;
          if (!usedIds.has(nextQ.id)) {
            usedIds.add(nextQ.id);
            chosen.push(nextQ);
            widened = true;
            progress = true;
            break;
          }
        }
      }
    }

    if (widened && config.difficulty !== 'campuran') {
      notices.push(
        `Soal pada level "${config.difficulty}" di modul terpilih kurang dari ${config.questionCount}, sehingga dilengkapi dari level lain pada modul yang sama.`
      );
    }
  }

  if (chosen.length < config.questionCount) {
    notices.push(
      `Total soal tersedia pada modul terpilih adalah ${chosen.length} soal (lebih sedikit dari target ${config.questionCount}).`
    );
  }

  return {
    questions: chosen,
    readingPassages: [],
    listeningBundles: [],
    notice: notices.length > 0 ? notices.join(' ') : undefined,
  };
}

function selectReadingBundles(
  config: PracticeSessionConfig,
  excludeSet: Set<string>
): SelectionResult {
  const notices: string[] = [];
  const selectedSet = new Set(config.moduleIds);
  const inModules = READING_PASSAGE_BUNDLES.filter((b) => selectedSet.has(b.moduleId));
  const pool =
    inModules.length > 0 ? inModules : READING_PASSAGE_BUNDLES;

  const exact = pool.filter((b) => matchesDifficulty(b.difficulty, config.difficulty));
  const rest = pool.filter((b) => !matchesDifficulty(b.difficulty, config.difficulty));

  // Prioritize passages with unseen questions
  const scoreUnseen = (b: ReadingPassageBundle) =>
    b.questions.some((q) => !excludeSet.has(q.id)) ? 0 : 1;

  const exactOrdered = shuffleArray(exact).sort((a, b) => scoreUnseen(a) - scoreUnseen(b));
  const restOrdered = shuffleArray(rest).sort((a, b) => scoreUnseen(a) - scoreUnseen(b));

  const orderedBundles = [...exactOrdered, ...restOrdered];
  if (exact.reduce((s, b) => s + b.questions.length, 0) < config.questionCount && config.difficulty !== 'campuran') {
    notices.push(
      `Jumlah soal Reading level "${config.difficulty}" lebih sedikit dari ${config.questionCount}, sehingga dilengkapi dari bacaan level lain.`
    );
  }

  const chosenQuestions: BaseQuestion[] = [];
  const chosenPassages: ReadingPassageBundle[] = [];

  for (const bundle of orderedBundles) {
    if (chosenQuestions.length >= config.questionCount) break;
    const remaining = config.questionCount - chosenQuestions.length;
    const slice = bundle.questions.slice(0, remaining);
    chosenQuestions.push(...slice);
    chosenPassages.push({
      ...bundle,
      questions: slice,
    });
  }

  if (chosenQuestions.length < config.questionCount) {
    notices.push(
      `Bank Reading lokal saat ini menyediakan ${chosenQuestions.length} soal (dari ${chosenPassages.length} bacaan).`
    );
  }

  return {
    questions: chosenQuestions,
    readingPassages: chosenPassages,
    listeningBundles: [],
    notice: notices.length > 0 ? notices.join(' ') : undefined,
  };
}

export function getListeningBreakdownByPart(): Record<ListeningPartFilter, ModuleDifficultyCounts> {
  const result: Record<ListeningPartFilter, ModuleDifficultyCounts> = {
    all: { total: 0, dasar: 0, menengah: 0, simulasi: 0 },
    A: { total: 0, dasar: 0, menengah: 0, simulasi: 0 },
    B: { total: 0, dasar: 0, menengah: 0, simulasi: 0 },
    C: { total: 0, dasar: 0, menengah: 0, simulasi: 0 },
  };
  for (const bundle of LISTENING_BUNDLES) {
    for (const q of bundle.questions) {
      result.all.total += 1;
      result.all[q.difficulty] += 1;
      result[bundle.part].total += 1;
      result[bundle.part][q.difficulty] += 1;
    }
  }
  return result;
}

function pickListeningFromTier(
  tierBundles: ListeningBundle[],
  targetCount: number,
  partFilter: ListeningPartFilter,
  excludeSet: Set<string>,
  alreadySelectedIds: Set<string>
): { bundles: ListeningBundle[]; questionsCount: number } {
  if (targetCount <= 0 || tierBundles.length === 0) {
    return { bundles: [], questionsCount: 0 };
  }

  const scoreUnseen = (b: ListeningBundle) =>
    b.questions.some((q) => !excludeSet.has(q.id)) ? 0 : 1;

  const orderTier = (items: ListeningBundle[]) =>
    shuffleArray(items).sort((a, b) => scoreUnseen(a) - scoreUnseen(b));

  const picked: ListeningBundle[] = [];
  let qCount = 0;

  const tryAddBundle = (bundle: ListeningBundle) => {
    if (qCount >= targetCount || alreadySelectedIds.has(bundle.audioGroupId)) return;
    const remaining = targetCount - qCount;
    const slice = bundle.questions.slice(0, remaining);
    if (slice.length === 0) return;
    alreadySelectedIds.add(bundle.audioGroupId);
    picked.push({ ...bundle, questions: slice });
    qCount += slice.length;
  };

  if (partFilter === 'all' && targetCount >= 6) {
    const partB = orderTier(tierBundles.filter((b) => b.part === 'B'));
    const partC = orderTier(tierBundles.filter((b) => b.part === 'C'));
    const partA = orderTier(tierBundles.filter((b) => b.part === 'A'));

    // Balanced TOEFL mix: allocate 1 Part B (~4q) & 1 Part C (~4q if target >= 10) first, fill rest with Part A, then remaining B/C
    const desiredPartBQ = targetCount >= 18 ? 8 : 4;
    const desiredPartCQ = targetCount >= 10 ? (targetCount >= 22 ? 8 : 4) : 0;

    let bTaken = 0;
    for (const b of partB) {
      if (bTaken >= desiredPartBQ || qCount + b.questions.length > targetCount) break;
      tryAddBundle(b);
      bTaken += b.questions.length;
    }

    let cTaken = 0;
    for (const c of partC) {
      if (cTaken >= desiredPartCQ || qCount + c.questions.length > targetCount) break;
      tryAddBundle(c);
      cTaken += c.questions.length;
    }

    for (const a of partA) {
      if (qCount >= targetCount) break;
      tryAddBundle(a);
    }

    // Fill any remaining capacity across all remaining bundles in this tier
    for (const restBundle of [...partB, ...partC, ...partA]) {
      if (qCount >= targetCount) break;
      tryAddBundle(restBundle);
    }
  } else {
    for (const bundle of orderTier(tierBundles)) {
      if (qCount >= targetCount) break;
      tryAddBundle(bundle);
    }
  }

  return { bundles: picked, questionsCount: qCount };
}

function selectListeningBundles(
  config: PracticeSessionConfig,
  excludeSet: Set<string>
): SelectionResult {
  const notices: string[] = [];
  const selectedSet = new Set(config.moduleIds);
  const partFilter: ListeningPartFilter = config.listeningPart ?? 'all';

  const inModules = LISTENING_BUNDLES.filter((b) => selectedSet.has(b.moduleId));
  const modulePool = inModules.length > 0 ? inModules : LISTENING_BUNDLES;
  const partPool =
    partFilter === 'all' ? modulePool : modulePool.filter((b) => b.part === partFilter);

  const exact = partPool.filter((b) => matchesDifficulty(b.difficulty, config.difficulty));
  const rest = partPool.filter((b) => !matchesDifficulty(b.difficulty, config.difficulty));

  const usedBundleIds = new Set<string>();
  const exactPick = pickListeningFromTier(
    exact,
    config.questionCount,
    partFilter,
    excludeSet,
    usedBundleIds
  );

  const chosenBundles = [...exactPick.bundles];
  let totalQuestionsPicked = exactPick.questionsCount;

  if (totalQuestionsPicked < config.questionCount) {
    const restPick = pickListeningFromTier(
      rest,
      config.questionCount - totalQuestionsPicked,
      partFilter,
      excludeSet,
      usedBundleIds
    );
    if (restPick.questionsCount > 0 && config.difficulty !== 'campuran') {
      notices.push(
        `Jumlah soal Listening level "${config.difficulty}" pada cakupan terpilih kurang dari ${config.questionCount}, sehingga dilengkapi dari level lain.`
      );
    }
    chosenBundles.push(...restPick.bundles);
    totalQuestionsPicked += restPick.questionsCount;
  }

  // Sort selected bundles in authentic TOEFL order: Part A -> Part B -> Part C
  const partOrder: Record<'A' | 'B' | 'C', number> = { A: 1, B: 2, C: 3 };
  chosenBundles.sort((a, b) => partOrder[a.part] - partOrder[b.part]);

  const chosenQuestions = chosenBundles.flatMap((b) => b.questions);

  if (chosenQuestions.length < config.questionCount) {
    notices.push(
      `Bank Listening lokal saat ini menyediakan ${chosenQuestions.length} soal (${chosenBundles.length} audio) untuk cakupan terpilih.`
    );
  }

  return {
    questions: chosenQuestions,
    readingPassages: [],
    listeningBundles: chosenBundles,
    notice: notices.length > 0 ? notices.join(' ') : undefined,
  };
}

export function selectLocalSessionContent(
  config: PracticeSessionConfig,
  excludeQuestionIds: string[] = []
): SelectionResult {
  const excludeSet = new Set(excludeQuestionIds);

  if (config.category === 'structure') {
    return selectBalancedStructure(config, excludeSet);
  }
  if (config.category === 'reading') {
    return selectReadingBundles(config, excludeSet);
  }
  return selectListeningBundles(config, excludeSet);
}
