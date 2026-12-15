import {
  ALL_STRUCTURE_QUESTIONS,
  LISTENING_BUNDLES,
  READING_PASSAGE_BUNDLES,
} from '@/data/bank';
import { getModulesByCategory, MODULES_DATA } from '@/data/modules';
import type {
  DifficultyLevel,
  ListeningPartFilter,
  PracticeSessionConfig,
} from '@/lib/types/toefl';

export interface PromptBuildOptions {
  avoidPrompts?: string[];
  avoidTopics?: string[];
  retryHint?: string;
}

export interface BuiltGenerationPrompt {
  systemInstruction: string;
  userPrompt: string;
  jsonSchema: Record<string, unknown>;
}

const EXPLANATION_PROPERTIES = {
  rule: {
    type: 'string',
    description: 'Penjelasan aturan grammar / strategi TOEFL dalam bahasa Indonesia sederhana.',
  },
  correction: {
    type: 'string',
    description:
      'Kalimat bahasa Inggris utuh yang sudah 100% benar secara tata bahasa (WAJIB untuk Structure, harus berbeda dari kalimat bersalah pada Written Expression).',
  },
  correctReason: {
    type: 'string',
    description:
      'Penjelasan substantif LENGKAP dalam Bahasa Indonesia tentang MENGAPA pilihan correct benar (atau mengapa segmen [correct] salah pada Written Expression beserta bentuk benarnya). DILARANG keras hanya menulis "Opsi ini adalah jawaban yang benar."',
  },
  whyWrong: {
    type: 'object',
    properties: {
      A: { type: 'string' },
      B: { type: 'string' },
      C: { type: 'string' },
      D: { type: 'string' },
    },
    required: ['A', 'B', 'C', 'D'],
  },
};

const QUESTION_EXPLANATION_JSON_SCHEMA = {
  type: 'object',
  properties: EXPLANATION_PROPERTIES,
  required: ['rule', 'correctReason', 'whyWrong'],
};

const STRUCTURE_EXPLANATION_JSON_SCHEMA = {
  type: 'object',
  properties: EXPLANATION_PROPERTIES,
  required: ['rule', 'correction', 'correctReason', 'whyWrong'],
};

const OPTIONS_JSON_SCHEMA = {
  type: 'object',
  properties: {
    A: { type: 'string' },
    B: { type: 'string' },
    C: { type: 'string' },
    D: { type: 'string' },
  },
  required: ['A', 'B', 'C', 'D'],
};

export const STRUCTURE_RESPONSE_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          subType: {
            type: 'string',
            enum: ['incomplete_sentence', 'written_expression'],
          },
          moduleId: { type: 'integer' },
          topicTag: { type: 'string' },
          difficulty: { type: 'string', enum: ['dasar', 'menengah', 'simulasi'] },
          prompt: { type: 'string' },
          options: OPTIONS_JSON_SCHEMA,
          explanation: STRUCTURE_EXPLANATION_JSON_SCHEMA,
          correct: { type: 'string', enum: ['A', 'B', 'C', 'D'] },
        },
        required: [
          'subType',
          'moduleId',
          'topicTag',
          'difficulty',
          'prompt',
          'options',
          'explanation',
          'correct',
        ],
      },
    },
  },
  required: ['questions'],
};

export const READING_RESPONSE_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    moduleId: { type: 'integer' },
    topicTag: { type: 'string' },
    difficulty: { type: 'string', enum: ['dasar', 'menengah', 'simulasi'] },
    paragraphs: {
      type: 'array',
      items: { type: 'string' },
    },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          topicTag: { type: 'string' },
          difficulty: { type: 'string', enum: ['dasar', 'menengah', 'simulasi'] },
          evidenceQuote: {
            type: 'string',
            description: 'Kutipan kalimat/frasa PERSIS dari paragraphs yang membuktikan jawaban.',
          },
          prompt: { type: 'string' },
          options: OPTIONS_JSON_SCHEMA,
          explanation: QUESTION_EXPLANATION_JSON_SCHEMA,
          correct: { type: 'string', enum: ['A', 'B', 'C', 'D'] },
        },
        required: [
          'topicTag',
          'difficulty',
          'evidenceQuote',
          'prompt',
          'options',
          'explanation',
          'correct',
        ],
      },
    },
  },
  required: ['title', 'moduleId', 'topicTag', 'difficulty', 'paragraphs', 'questions'],
};

export const LISTENING_RESPONSE_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    bundles: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          part: { type: 'string', enum: ['A', 'B', 'C'] },
          title: { type: 'string' },
          moduleId: { type: 'integer' },
          topicTag: { type: 'string' },
          difficulty: { type: 'string', enum: ['dasar', 'menengah', 'simulasi'] },
          keyEvidenceText: { type: 'string' },
          turns: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                speaker: { type: 'string' },
                voiceRole: {
                  type: 'string',
                  enum: ['male_1', 'female_1', 'male_2', 'narrator'],
                },
                text: { type: 'string' },
              },
              required: ['speaker', 'voiceRole', 'text'],
            },
          },
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                topicTag: { type: 'string' },
                difficulty: { type: 'string', enum: ['dasar', 'menengah', 'simulasi'] },
                evidenceQuote: {
                  type: 'string',
                  description: 'Kutipan teks PERSIS dari salah satu turn yang membuktikan jawaban.',
                },
                prompt: { type: 'string' },
                options: OPTIONS_JSON_SCHEMA,
                explanation: QUESTION_EXPLANATION_JSON_SCHEMA,
                correct: { type: 'string', enum: ['A', 'B', 'C', 'D'] },
              },
              required: [
                'topicTag',
                'difficulty',
                'evidenceQuote',
                'prompt',
                'options',
                'explanation',
                'correct',
              ],
            },
          },
        },
        required: [
          'part',
          'title',
          'moduleId',
          'topicTag',
          'difficulty',
          'keyEvidenceText',
          'turns',
          'questions',
        ],
      },
    },
  },
  required: ['bundles'],
};

const PRD_SYSTEM_RULES = `Kamu adalah pembuat soal TOEFL ITP / EPT profesional sekaligus pengajar bahasa Inggris untuk pelajar Indonesia.
PATUHI 9 ATURAN KETAT BERIKUT:
1. Setiap soal WAJIB menguji konsep yang benar-benar ada di dalam materi modul yang diberikan (jangan mengarang aturan/konsep di luar cakupan modul).
2. Buat kalimat, konteks akademik/kampus, dan kosakata yang SEGAR serta bervariasi (jangan menyalin contoh atau mengulang soal yang diminta untuk dihindari).
3. Setiap soal pilihan ganda hanya memiliki TEPAT SATU jawaban benar yang mutlak (A, B, C, atau D). DILARANG membuat pengecoh yang sebenarnya juga benar secara tata bahasa atau konteks.
4. Seluruh pembahasan (explanation.rule, explanation.correctReason, explanation.whyWrong.A..D) WAJIB ditulis dalam Bahasa Indonesia yang jelas, sederhana, dan langsung menjelaskan aturan bahasa Inggris yang diuji.
5. Jangan hanya menulis "opsi B salah", tetapi jelaskan MENGAPA tiap opsi pengecoh salah dan MENGAPA opsi kunci jawaban (correct) tepat. Nilai explanation.correctReason WAJIB substantif (>= 25 karakter) dan BUKAN placeholder.
6. Variasikan posisi huruf "correct" (A, B, C, D) secara seimbang dengan merancang struktur soal yang memang hanya memiliki satu jawaban benar, BUKAN memaksakan pilihan di antara dua opsi yang sama-sama benar.
7. Nilai "correct" WAJIB 100% konsisten dengan explanation.correctReason, explanation.whyWrong, dan explanation.correction. Periksa ulang sebelum menulis "correct".
8. Untuk whyWrong[correct], isi string singkat misal "Opsi ini adalah kunci jawaban." (pada soal pilihan biasa) atau "Bagian ini adalah letak kesalahan grammar yang harus diperbaiki." (pada Written Expression). Jangan pernah menulis kalimat tersebut ke dalam explanation.correctReason maupun ke opsi pengecoh lainnya.
9. DILARANG menulis monolog keraguan/koreksi diri seperti "Wait, ...", "Mari kaji ulang...", atau "Mari kita buat soal..." di dalam JSON. Output WAJIB berupa JSON valid murni sesuai skema.`;

function resolveModulesContext(config: PracticeSessionConfig): string {
  const categoryModules = getModulesByCategory(config.category);
  const validIds = new Set(categoryModules.map((m) => m.moduleId));
  const selected = MODULES_DATA.filter(
    (m) => config.moduleIds.includes(m.moduleId) && validIds.has(m.moduleId)
  );
  const effective = selected.length > 0 ? selected : categoryModules;

  return effective
    .map((m) => `- Module ${m.moduleId} (${m.title}): ${m.aiPromptContext}`)
    .join('\n');
}

function formatAvoidSection(options?: PromptBuildOptions): string {
  const parts: string[] = [];
  if (options?.avoidPrompts && options.avoidPrompts.length > 0) {
    const sample = options.avoidPrompts
      .slice(-12)
      .map((p, i) => `  ${i + 1}. ${p.replace(/\s+/g, ' ').slice(0, 120)}`)
      .join('\n');
    parts.push(`HINDARI MENGULANG KALIMAT/SOAL BERIKUT:\n${sample}`);
  }
  if (options?.avoidTopics && options.avoidTopics.length > 0) {
    parts.push(`Variasikan topik di luar fokus sebelumnya: ${options.avoidTopics.slice(0, 8).join(', ')}`);
  }
  if (options?.retryHint) {
    parts.push(`PERBAIKAN WAJIB DARI PERCOBAAN SEBELUMNYA:\n${options.retryHint}`);
  }
  return parts.join('\n\n');
}

function getDifficultyInstruction(difficulty: DifficultyLevel | 'campuran'): string {
  if (difficulty === 'dasar') {
    return 'Tingkat kesulitan: "dasar" (kalimat jelas dan pendek-menengah, fokus konsep inti modul).';
  }
  if (difficulty === 'menengah') {
    return 'Tingkat kesulitan: "menengah" (konteks TOEFL realistis dengan frasa pengecoh wajar).';
  }
  if (difficulty === 'simulasi') {
    return 'Tingkat kesulitan: "simulasi" (standar resmi TOEFL ITP / EPT kampus dengan kalimat akademik kaya klausa/modifikator).';
  }
  return 'Tingkat kesulitan: variasi "dasar", "menengah", dan "simulasi" secara proporsional.';
}

function getStructureExamples(
  moduleIds: number[],
  difficulty: DifficultyLevel | 'campuran'
): string {
  const isSimStyle = difficulty === 'simulasi' || difficulty === 'campuran';
  const prioritizedPool = isSimStyle
    ? [
        ...ALL_STRUCTURE_QUESTIONS.filter(
          (q) => q.source === 'local_udayana' || q.difficulty === 'simulasi'
        ),
        ...ALL_STRUCTURE_QUESTIONS,
      ]
    : ALL_STRUCTURE_QUESTIONS;

  const incSample =
    prioritizedPool.find(
      (q) => q.subType === 'incomplete_sentence' && moduleIds.includes(q.moduleId)
    ) ?? prioritizedPool.find((q) => q.subType === 'incomplete_sentence');

  const weSample =
    prioritizedPool.find(
      (q) => q.subType === 'written_expression' && moduleIds.includes(q.moduleId)
    ) ?? prioritizedPool.find((q) => q.subType === 'written_expression');

  const examples = [incSample, weSample].filter(Boolean).map((q) => ({
    subType: q!.subType,
    moduleId: q!.moduleId,
    topicTag: q!.topicTag,
    difficulty: q!.difficulty,
    prompt: q!.prompt,
    options: q!.options,
    explanation: q!.explanation,
    correct: q!.correct,
  }));

  return JSON.stringify(examples, null, 2);
}

function getReadingExample(difficulty: DifficultyLevel | 'campuran'): string {
  const isSimStyle = difficulty === 'simulasi' || difficulty === 'menengah' || difficulty === 'campuran';
  const sample =
    (isSimStyle
      ? READING_PASSAGE_BUNDLES.find(
          (b) =>
            (b.difficulty === 'simulasi' || b.difficulty === 'menengah') &&
            b.paragraphs.length >= 3 &&
            !/^\(\d+\)/.test(b.paragraphs[0]?.trim() ?? '')
        )
      : undefined) ?? READING_PASSAGE_BUNDLES[0];

  return JSON.stringify(
    {
      title: sample.title,
      moduleId: 8,
      topicTag: sample.topicTag,
      difficulty: sample.difficulty,
      paragraphs: sample.paragraphs.slice(0, 2),
      questions: sample.questions.slice(0, 3).map((q) => ({
        topicTag: q.topicTag,
        difficulty: q.difficulty,
        evidenceQuote: q.evidenceQuote ?? '',
        prompt: q.prompt,
        options: q.options,
        explanation: q.explanation,
        correct: q.correct,
      })),
    },
    null,
    2
  );
}

function getListeningExamples(partFilter: ListeningPartFilter): string {
  const sampleA = LISTENING_BUNDLES.find((b) => b.part === 'A');
  const sampleB = LISTENING_BUNDLES.find((b) => b.part === 'B');
  const sampleC = LISTENING_BUNDLES.find((b) => b.part === 'C');

  const chosen =
    partFilter === 'A'
      ? [sampleA]
      : partFilter === 'B'
        ? [sampleB]
        : partFilter === 'C'
          ? [sampleC]
          : [sampleA, sampleB];

  return JSON.stringify(
    chosen.filter(Boolean).map((b) => ({
      part: b!.part,
      title: b!.title,
      moduleId: 8,
      topicTag: b!.topicTag,
      difficulty: b!.difficulty,
      keyEvidenceText: b!.keyEvidenceText ?? '',
      turns: b!.turns,
      questions: b!.questions.slice(0, 2).map((q) => ({
        topicTag: q.topicTag,
        difficulty: q.difficulty,
        evidenceQuote: q.evidenceQuote ?? '',
        prompt: q.prompt,
        options: q.options,
        explanation: q.explanation,
        correct: q.correct,
      })),
    })),
    null,
    2
  );
}

export function buildStructurePrompt(
  config: PracticeSessionConfig,
  count: number,
  options?: PromptBuildOptions
): BuiltGenerationPrompt {
  const allowedIds = config.moduleIds.filter((id) => id >= 1 && id <= 7);
  const effectiveIds = allowedIds.length > 0 ? allowedIds : [1, 2, 3, 4, 5, 6, 7];
  const isSimStyle = config.difficulty === 'simulasi' || config.difficulty === 'campuran';
  const ratioRule =
    isSimStyle && count >= 4
      ? 'Ikuti proporsi khas ujian TOEFL ITP / EPT resmi: ~35–40% "incomplete_sentence" (gaya Nomor 1–15) dan ~60–65% "written_expression" (gaya Nomor 16–40).'
      : 'Seimbangkan antara "incomplete_sentence" (~50%) dan "written_expression" (~50%).';

  const userPrompt = `Buat TEPAT ${count} soal TOEFL Structure and Written Expression BARU dalam JSON sesuai skema.

CAKUPAN MODUL YANG BOLEH DIUJI (gunakan HANYA moduleId dari daftar: ${effectiveIds.join(', ')}):
${resolveModulesContext({ ...config, moduleIds: effectiveIds })}

${getDifficultyInstruction(config.difficulty)}

KETENTUAN KHUSUS FORMAT STRUCTURE (GAYA SOAL ASLI TOEFL ITP / EPT UDAYANA):
1. Sebarkan jumlah soal secara adil lintas semua moduleId terpilih (${effectiveIds.join(', ')}).
2. ${ratioRule}
3. Gunakan kalimat akademik ringkas-padat (10–22 kata) berlatar sains alam, sejarah, seni, arkeologi, geologi, atau ekonomi — hindari kalimat terlalu bertele-tele.
4. Untuk "incomplete_sentence":
   - Sertakan tepat satu penanda rumpang "______" di dalam "prompt".
   - Fokuskan rumpang pada penguasaan struktur inti khas ITP (misal: artikel a/an, auxiliary pembanding "than ... do", pola "Verb + O + to V1", urutan "Adv + Adj + Noun", preposisi kolokasi, atau klausa hasil "so ... that S + V").
   - Pastikan HANYA 1 opsi (A/B/C/D) yang benar secara tata bahasa; dilarang menaruh dua bentuk yang sama-sama gramatikal (mis. "Although" vs "Even though", atau "working" vs "who work" secara bersamaan).
   - "explanation.correction" WAJIB identik dengan kalimat "prompt" setelah "______" diganti dengan teks opsi "correct".
5. Untuk "written_expression":
   - WAJIB menyisipkan 4 segmen bergaris bawah dengan format PERSIS [[A|kata/frasa]], [[B|kata/frasa]], [[C|kata/frasa]], [[D|kata/frasa]] secara berurutan A, B, C, D di dalam "prompt", dan "options.A..D" harus PERSIS sama dengan segmennya.
   - Rancang kesalahan autentik khas Nomor 16–40 ITP: redundant pronoun subject, S-V agreement lintas frasa preposisi / "species" / gerund subject, word form keliru setelah modal / "to" / "the ... of", noun adjunct jamak, paralelisme gerund/infinitive/participle yang patah, modal + V2/V-ing keliru, atau perbandingan/determiner ganda ("as smaller than", "the other" umum).
   - WAJIB ada TEPAT SATU segmen (yaitu segmen "correct") yang SENGAJA SALAH secara tata bahasa TOEFL di dalam "prompt", sedangkan ke-3 segmen lainnya WAJIB sudah 100% benar secara gramatikal. DILARANG menulis kalimat yang sudah benar semua!
   - Kesalahan harus bisa diperbaiki hanya dengan mengubah/menghapus satu segmen "correct" tanpa merusak segmen lainnya. "explanation.correction" WAJIB berbeda dari "prompt" polos dan memperbaiki segmen "correct".
6. Pastikan 3 pilihan pengecoh di "whyWrong" dijelaskan spesifik dan TIDAK pernah mengakui pengecoh "incomplete_sentence" sebagai jawaban benar.

CONTOH REFERENSI POLA & KUALITAS LOKAL:
${getStructureExamples(effectiveIds, config.difficulty)}

${formatAvoidSection(options)}`.trim();

  return {
    systemInstruction: PRD_SYSTEM_RULES,
    userPrompt,
    jsonSchema: STRUCTURE_RESPONSE_JSON_SCHEMA,
  };
}

export function buildReadingPrompt(
  config: PracticeSessionConfig,
  questionCount: number,
  options?: PromptBuildOptions
): BuiltGenerationPrompt {
  const userPrompt = `Buat 1 teks bacaan akademik TOEFL ITP baru beserta TEPAT ${questionCount} pertanyaan terkait dalam 1 respons JSON atomik.

CAKUPAN MODUL & STRATEGI:
${resolveModulesContext({ ...config, moduleIds: [8] })}

${getDifficultyInstruction(config.difficulty)}

KETENTUAN KHUSUS READING COMPREHENSION (GAYA SOAL ASLI TOEFL ITP / EPT UDAYANA):
1. Gunakan moduleId: 8.
2. Tulis bacaan akademik ensiklopedis orisinal bertema sains, geologi, sejarah sosial, seni/musik, atau antropologi sebanyak 3–4 paragraf (~240–360 kata total). Tulis paragraf alami TANPA awalan nomor kalimat "(1)", "(2)" karena antarmuka otomatis menyajikan baris bernomor.
3. Buat TEPAT ${questionCount} pertanyaan berbahasa Inggris dengan komposisi autentik TOEFL ITP:
   - 1 soal Main Idea / Mainly Discuss ("What does this passage mainly discuss?" / "What is the main topic of this passage?").
   - ~35% soal Vocabulary in Context ("The word \"X\" in line N is closest in meaning to" atau "In line N, the phrase \"X\" is closest in meaning to") dengan 4 opsi kata/frasa singkat berkategori kelas kata identik.
   - ~35% soal Factual Detail ("According to the passage...", plus minimal 1 tipe "NOT" / "EXCEPT" jika jumlah soal >= 6) yang jawaban benarnya wajib berupa PARAFRASE akurat (bukan salinan kata mentah).
   - ~15–20% soal Inference ("The author of the passage implies that..." / "It can be inferred from the passage that...") dan 0–1 soal Pronoun/Phrase Reference ("The word \"it\" in line N refers to").
4. SEMUA pertanyaan WAJIB 100% dapat dijawab dari teks bacaan baru tersebut. Untuk soal yang merujuk baris ("in line N"), pastikan kata target ("X") memang tertulis PERSIS di bacaan — validator sistem akan ikut menyelaraskan nomor baris akhir secara otomatis.
5. Untuk setiap soal, isi "evidenceQuote" dengan kutipan frasa/kalimat PERSIS (verbatim) sepanjang >= 6 karakter dari salah satu elemen "paragraphs" yang memuat pembuktian jawaban (dan kata target bila soalnya merujuk baris) agar sorotan teks bekerja di UI.

CONTOH REFERENSI POLA & KUALITAS LOKAL:
${getReadingExample(config.difficulty)}

${formatAvoidSection(options)}`.trim();

  return {
    systemInstruction: PRD_SYSTEM_RULES,
    userPrompt,
    jsonSchema: READING_RESPONSE_JSON_SCHEMA,
  };
}

export function buildListeningPrompt(
  config: PracticeSessionConfig,
  targetQuestions: number,
  options?: PromptBuildOptions
): BuiltGenerationPrompt {
  const partFilter: ListeningPartFilter = config.listeningPart ?? 'all';

  let compositionRule = '';
  if (partFilter === 'A') {
    compositionRule = `Buat TEPAT ${targetQuestions} bundle Part A ("part": "A"), masing-masing berisi 1 dialog singkat (3 turns: speaker 1, speaker 2, lalu Narrator yang menanyakan pertanyaan) dan TEPAT 1 pertanyaan.`;
  } else if (partFilter === 'B') {
    compositionRule = `Buat bundle Part B ("part": "B") — percakapan kampus panjang antara 2 pembicara (diawali 1 turn Narrator pengantar + 5–7 turn percakapan dialog Man/Woman) dengan total tepat ${targetQuestions} pertanyaan (maksimal 4 pertanyaan per bundle; jika perlu ${targetQuestions} > 4 buat 2 bundle).`;
  } else if (partFilter === 'C') {
    compositionRule = `Buat bundle Part C ("part": "C") — kuliah singkat / pengumuman akademik (diawali 1 turn Narrator pengantar + 4–5 segmen monolog Professor memakai voiceRole "male_2" atau "female_1") dengan total tepat ${targetQuestions} pertanyaan (maksimal 4 pertanyaan per bundle).`;
  } else {
    if (targetQuestions >= 10) {
      const partAQ = targetQuestions - 8;
      compositionRule = `Buat paket TOEFL campuran berjumlah TEPAT ${targetQuestions} total pertanyaan: ${partAQ} bundle Part A (1 soal/bundle), 1 bundle Part B (4 soal), dan 1 bundle Part C (4 soal).`;
    } else if (targetQuestions >= 6) {
      const partAQ = targetQuestions - 4;
      compositionRule = `Buat paket TOEFL campuran berjumlah TEPAT ${targetQuestions} total pertanyaan: ${partAQ} bundle Part A (1 soal/bundle) dan 1 bundle Part B (4 soal).`;
    } else {
      compositionRule = `Buat TEPAT ${targetQuestions} bundle Part A (1 soal/bundle).`;
    }
  }

  const userPrompt = `Buat paket naskah dan soal TOEFL Listening Comprehension BARU dalam format JSON siap TTS.

CAKUPAN MODUL & ATURAN LISTENING MODUL 8:
${resolveModulesContext({ ...config, moduleIds: [8] })}

${getDifficultyInstruction(config.difficulty)}

KETENTUAN KOMPOSISI & FORMAT AUDIO LISTENING:
1. ${compositionRule}
2. Gunakan moduleId: 8 pada setiap bundle.
3. Setiap turn di "turns[]" WAJIB memakai voiceRole valid: "male_1", "female_1", "male_2", atau "narrator".
   - Part A: selalu 3 turns (speaker1 -> speaker2 -> Narrator bertanya) dan terapkan strategi Modul 8 (Second Speaker focus, Similar Sounds paraphrase traps, Negative/Double Negative, Agreement expressions, Idioms).
   - Part B: 2 pembicara mahasiswa/staf dengan voiceRole "male_1" dan "female_1" (+ Narrator pembuka), 4 pertanyaan berurutan mengikuti alur dialog.
   - Part C: 1 dosen/pembicara ("male_2" atau "female_1") + Narrator pembuka, 4 pertanyaan berurutan dari gagasan utama ke detail akhir.
4. Untuk setiap soal, isi "evidenceQuote" dan "keyEvidenceText" dengan kalimat/frasa PERSIS dari salah satu "turns[].text" yang membuktikan jawaban benar.
5. Pembahasan Bahasa Indonesia menjelaskan jebakan audio (seperti bunyi mirip atau antonim negatif) secara rinci.

CONTOH REFERENSI POLA & KUALITAS LOKAL:
${getListeningExamples(partFilter)}

${formatAvoidSection(options)}`.trim();

  return {
    systemInstruction: PRD_SYSTEM_RULES,
    userPrompt,
    jsonSchema: LISTENING_RESPONSE_JSON_SCHEMA,
  };
}
