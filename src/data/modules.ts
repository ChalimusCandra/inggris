import type { ModuleMetadata } from '@/lib/types/toefl';

export const MODULES_DATA: ModuleMetadata[] = [
  {
    moduleId: 1,
    slug: 'parts-of-speech-word-forms',
    title: 'Modul 1: Parts of Speech & Word Forms',
    subtitle: 'Kelas kata, posisi sintaksis, Modal vs. Linking Verb, Cek Tetangga, & Suffixes',
    sourceFiles: [
      'modul/modul_dasar_materi_1_parts_of_speech_dan_word_forms (1).md',
      'modul/1. noun (kata benda) bisa objek ata.txt',
    ],
    supportedCategories: ['structure'],
    examWeightNote: '~8 dari 40 soal Structure & Written Expression (20%) menguji ketepatan jenis & bentuk kata.',
    summary:
      'Fondasi mengenali empat kelas kata utama (Noun, Verb, Adjective, Adverb), empat kata pendukung penanda posisi, perbedaan mutlak Modal Verb vs. Linking Verb, teknik 5 detik Cek Tetangga Kiri & Kanan, serta detektor akhiran kata (suffixes). Termasuk catatan dasar tentang noun perasaan (-ness), jebakan koma antara subjek & verb, serta modal + verb murni.',
    keyTopics: [
      'Parts of Speech (Noun, Verb, Adjective, Adverb)',
      'Urutan Frasa Benda (Determiner + Adverb + Adjective + Noun)',
      'Modal Verb + Verb 1 Murni',
      'Linking Verb + Adjective',
      'Teknik Cek Tetangga Kiri & Kanan',
      'Word Forms & Suffix Detector',
    ],
    embeddedExerciseCount: 30,
    cheatSheetSections: [
      {
        title: 'Urutan Frasa Benda & Posisi Kelas Kata',
        formula: 'Determiner (a/the/their) + Adverb (-ly) + Adjective + Noun',
        points: [
          'Noun (Kata Benda): duduk di kursi Subject, Object, setelah article (a/an/the), atau setelah preposisi (in, on, of, for, with, by). Kata perasaan memakai Noun (happiness, sadness).',
          'Catatan Penting: satu kata yang dipisah tanda koma langsung di depan verb bukanlah Subject tunggal kalimat biasa (waspadai sisipan/appositive).',
          'Adjective (Kata Sifat): tidak pernah memakai akhiran -s; duduk tepat di depan Noun (Sifat + Benda) atau setelah Linking Verb.',
          'Adverb (Kata Keterangan): menjelaskan Verb, Adjective, atau kalimat; waspadai kata Noun + -ly (friendly, costly, lively) yang tetap Adjective.',
        ],
        examples: [
          'a highly specialized lure (Determiner + Adv + Adj + Noun)',
          'The rapid advancement of technology (Article + Adj + Noun + of)',
        ],
      },
      {
        title: 'Modal Verb vs. Linking Verb',
        points: [
          'Modal Verb (can, could, will, would, may, might, must, should, shall, have to): WAJIB diikuti Verb 1 Murni tanpa -s, -ed, -ing, atau to.',
          'Linking Verb (is, am, are, was, were, be, been, look, seem, appear, become, get, turn, feel, sound, smell, taste, remain, stay): berfungsi seperti "=" dan WAJIB diikuti Adjective (bukan Noun atau Adverb -ly).',
        ],
        examples: [
          'We can cook Italian food. / Simple lenses cannot form sharp images.',
          'The limestone cliffs remain remarkably stable. / The software looks complex.',
        ],
        table: {
          caption: 'Perbandingan Cepat Modal vs. Linking Verb',
          headers: ['Aspek', 'Modal Verb', 'Linking Verb'],
          rows: [
            ['Anggota Utama', 'can, could, will, would, may, might, must, should', 'to be, look, seem, appear, become, feel, remain'],
            ['Pasangan Wajib', 'Verb 1 Murni (Base Form)', 'Adjective (Kata Sifat)'],
            ['Jebakan Umum', 'Diikuti V-ing / to V1 / Noun', 'Diikuti Noun (-ity) atau Adverb (-ly)'],
          ],
        },
      },
      {
        title: 'Peta 7 Pola Cek Tetangga Kiri & Kanan',
        points: [
          'Kiri = Modal Verb -> target wajib Verb 1 Murni.',
          'Kiri = Linking Verb -> target wajib Adjective.',
          'Kiri = Preposisi (in, on, at, for, by, of, with, without) -> target Noun atau Verb-ing (Gerund).',
          'Kiri = The/A/An/Possessive DAN Kanan = of/in/Verb -> target wajib Noun.',
          'Kanan = Noun -> target kiri wajib Adjective (waspadai Noun -ity di depan Noun).',
          'Kanan = Adjective (termasuk V3/V-ed di depan benda seperti preserved) -> target kiri wajib Adverb (-ly).',
          'Kiri/kanan ada and/or/koma -> kelas kata harus sejajar (Parallel). Pola to + V1 murni umumnya sudah benar.',
        ],
      },
      {
        title: 'Detektor Akhiran Kata (Suffixes)',
        points: [
          'Noun: -tion/-sion, -ment, -ness, -ity/-ty, -ance/-ence, -er/-or/-ist, -ship/-hood.',
          'Verb: -ate, -ify, -ize/-ise, -en (serta awalan en- seperti endanger).',
          'Adjective: -al/-ial, -ful, -less, -ous/-ious, -ive, -able/-ible, -ic, serta Participle -ed/-ing di depan benda.',
          'Adverb: Adjective + -ly (kecuali Noun + -ly seperti friendly/costly = Adjective).',
        ],
      },
    ],
    aiPromptContext:
      'Topik Modul 1: Parts of Speech (Noun, Verb, Adjective, Adverb), posisi sintaksis dalam kalimat, urutan frasa benda (Determiner + Adverb + Adjective + Noun), Modal Verb (can/will/must/may/should + Verb 1 Murni), Linking Verb (to be/seem/appear/become/remain/look/feel + Adjective), Preposition + Noun/Gerund, teknik Cek Tetangga Kiri & Kanan, dan Word Forms / Suffixes (-tion, -ment, -ity, -ance, -ify, -ize, -en, -al, -ive, -ous, -able, -ful, -ly, serta pengecualian Noun+-ly seperti friendly/costly).',
  },
  {
    moduleId: 2,
    slug: 'kalimat-dasar-tenses-sv-pasif',
    title: 'Modul 2: Kalimat Dasar, Tenses, S-V Dasar & Pasif',
    subtitle: 'Anatomi Subject + Main Verb, 5 wujud verb, Irregular Verbs, 5 Tenses utama, & Active vs. Passive',
    sourceFiles: ['modul/modul_dasar_materi_2_kalimat_dasar_tenses_dan_subject_verb_agreement.md'],
    supportedCategories: ['structure'],
    examWeightNote: 'Muncul pada lebih dari 12 nomor di paket soal Structure & Written Expression kampus.',
    summary:
      'Memahami syarat mutlak kalimat sah (1 Subject + 1 Main Verb), membedakan Main Verb dari Participle (V3/V-ing tanpa pengawal), menguasai 30 irregular verbs kunci, dasar Subject-Verb Agreement, 5 tenses utama dengan time signals, serta 3 detektor cepat kalimat pasif.',
    keyTopics: [
      'Anatomi Kalimat (Subject + Main Verb)',
      '5 Wujud Verb & Irregular Verbs',
      'Jebakan V3/V-ing Tanpa To Be',
      'Subject-Verb Agreement Dasar & 5 Jebakan Utama',
      '5 Tenses Utama & Time Signals',
      'Active vs. Passive Voice (To Be + V3)',
    ],
    embeddedExerciseCount: 30,
    cheatSheetSections: [
      {
        title: 'Anatomi Kalimat & 5 Wujud Kata Kerja',
        formula: 'Kalimat Sah = Minimal 1 Subject + 1 Main Verb',
        points: [
          'Verb 3 (written, built, broken) dan Verb-ing (proving, operating) TANPA pengawal to be atau have/has/had BUKANLAH Main Verb.',
          'To be (is/am/are/was/were) DILARANG dipasangkan dengan Verb 2 (mis. were broke -> salah; wajib were broken).',
          'Have/has/had wajib diikuti Verb 3 (mis. have chose -> salah; wajib have chosen).',
        ],
        examples: [
          'Salah: The protest advocated by Dr. King proving effective. (Tidak ada Main Verb)',
          'Benar: The protest advocated by Dr. King proved effective.',
        ],
      },
      {
        title: '5 Jebakan Subject-Verb Agreement Dasar',
        points: [
          'Jebakan 1 — Prepositional Phrase: Coret frasa preposisi (of, in, on, at, from, with) sebelum mencocokkan Subject dengan Verb.',
          'Jebakan 2 — Compound Subject (A and B): Dua subjek dihubungkan "and" selalu JAMAK (are, were, have, V1).',
          'Jebakan 3 — Subject Semu Tunggal: Each, Every, Everybody, Everyone, Everything, Someone, Anyone, Nobody, Nothing, One of the... wajib Verb TUNGGAL (is, was, has, V1+s).',
          'Jebakan 4 — Angka Jamak + Noun: Twenty to thirty years (wajib jamak -s, bukan year).',
          'Jebakan 5 — Redundant Subject: Dilarang menaruh pronoun (he/she/it/they) tepat setelah Subject utama (John he composed -> salah).',
        ],
      },
      {
        title: '5 Tenses Utama & Penanda Waktu (Time Signals)',
        table: {
          caption: 'Peta Cepat Time Signals',
          headers: ['Tense', 'Rumus', 'Penanda Waktu Kunci'],
          rows: [
            ['Simple Present', 'S + V1 / V1+s/es / is/am/are', 'Fakta ilmiah, generally, every year, usually, always'],
            ['Simple Past', 'S + V2 / was/were', 'in + tahun lampau (in 1872, in 1953), ago, during ..., ancient'],
            ['Future & Modal', 'S + Modal + V1 Murni', 'in the future, soon, tomorrow, eventually'],
            ['Present / Past Perfect', 'have/has + V3 | had + V3', 'since + tahun, for + durasi, recently, by + tahun lampau (Past Perfect)'],
            ['Continuous', 'is/am/are/was/were + V-ing', 'now, currently, at this moment, while'],
          ],
        },
        points: [
          'Dilarang memasangkan Present Perfect (has/have + V3) dengan tahun lampau spesifik (seperti "In 1953, ... has captured" -> wajib Simple Past "captured").',
          'Jaga konsistensi tense dalam satu kalimat yang sama.',
        ],
      },
      {
        title: '3 Detektor Kalimat Pasif (To Be + Verb 3)',
        formula: 'Passive = To Be (is/am/are/was/were/be/been) + Verb 3',
        points: [
          'Detektor 1: Subject benda mati/abstrak yang tidak bisa melakukan aksi sendiri (Yellowstone was established).',
          'Detektor 2: Terdapat penanda pelaku "by ..." setelah verb (was painted by Michelangelo).',
          'Detektor 3: Kata kerja transitif tanpa objek kata benda di kanannya (langsung bertemu preposisi in/to/from atau titik).',
        ],
      },
    ],
    aiPromptContext:
      'Topik Modul 2: Syarat kalimat lengkap (1 Subject + 1 Main Verb), 5 wujud verb dan larangan V3/V-ing berdiri tanpa auxiliary, 30 irregular verbs umum (break-broke-broken, choose-chose-chosen, draw-drew-drawn, steal-stole-stolen, blow-blew-blown, strike-struck-struck, dll.), larangan To Be + V2 atau Have + V2, 5 jebakan S-V dasar (frasa preposisi, compound subject A and B, each/every/everyone/one of the, angka jamak + plural noun, redundant subject), 5 tenses & time signals (tahun lampau wajib Simple Past bukan Present Perfect, since/for wajib Present Perfect), serta Active vs. Passive Voice (To Be + V3 dengan detektor benda mati, "by", dan tanpa objek).',
  },
  {
    moduleId: 3,
    slug: 'appositives-participles-connectors',
    title: 'Modul 3: Appositives, Participles, Relative Clauses & Connectors',
    subtitle: 'Membedah kalimat panjang, tanda koma, klausa ganda, dan rumus Connector = Verb - 1',
    sourceFiles: ['modul/modul_dasar_materi_3_appositives_participles_dan_connectors.md'],
    supportedCategories: ['structure'],
    examWeightNote: '~13 dari 40 soal Structure & Written Expression kampus menguji empat pilar kalimat majemuk ini.',
    summary:
      'Strategi membedah kalimat panjang TOEFL dengan membedakan Frasa vs. Klausa, mengenali Appositives di antara tanda koma, Present/Past Participles tanpa to be, rumus matematika Connector = Verb - 1 (FANBOYS, Adverb Clause, Noun Clause that vs. what), serta Relative Clauses (who, whom, which, that, whose).',
    keyTopics: [
      'Induk Kalimat vs. Anak Kalimat (Phrase vs. Clause)',
      'Appositives (Frasa Benda Apitan Koma)',
      'Present & Past Participle Phrases',
      'Rumus Connector = Verb - 1 (FANBOYS, Adverb Clause)',
      'Noun Clause Connectors (that vs. what & Double Subject)',
      'Relative Clauses (who, whom, which, that, whose)',
    ],
    embeddedExerciseCount: 30,
    cheatSheetSections: [
      {
        title: 'Appositives (Keterangan Benda di Antara Koma)',
        formula: 'Subject, [Noun Phrase tanpa Verb & tanpa Connector], Verb',
        points: [
          'Tutup bagian di antara dua koma (atau sebelum satu koma di awal kalimat): jika luarnya sudah punya Subject + Main Verb, bagian dalam WAJIB Frasa Benda (Appositive).',
          'Appositive DILARANG mengandung Verb utama (is/was/were/V1/V2) dan DILARANG diawali connector (who/which/that).',
        ],
        examples: [
          'Marie Curie, a Polish-born physicist, became the first person...',
          'A towering figure in music, Beethoven composed his Ninth Symphony...',
        ],
      },
      {
        title: 'Participles (V-ing & V3 Tanpa To Be = Adjective)',
        points: [
          'Present Participle (Verb-ing tanpa to be): bermakna AKTIF ("yang me-..."), mis. The plates lying beneath the ocean move...',
          'Past Participle (Verb 3 tanpa to be/have): bermakna PASIF ("yang di-..."), mis. Solar radiation trapped by gases warms Earth.',
          'Jebakan: Jangan memilih main verb kedua jika kalimat sudah punya main verb tanpa connector (double verb).',
        ],
      },
      {
        title: 'Rumus Hitung Klausa & Kelompok Connector',
        formula: 'Jumlah Connector = Jumlah Main Verb - 1',
        points: [
          '2 Main Verb wajib dihubungkan tepat 1 Connector (0 connector = comma splice; 2 connector seperti "Although..., but..." atau "Because..., so..." = SALAH).',
          'Preposition (because of, despite, in spite of, during) diikuti Noun Phrase (tanpa Verb); Connector (because, although, even though, while, when) diikuti Subject + Verb.',
          'Noun Clause "that" vs. "what": "that" diikuti klausa lengkap (S+V) setelah verb (believe that...); "what" adalah connector+subject/object sehingga klausa setelahnya tidak lengkap.',
          'Waspadai Double Subject setelah Noun Clause pembuka (How butterflies navigate... it remains -> SALAH; hapus "it").',
        ],
      },
      {
        title: 'Relative Clauses (who, whom, which, that, whose)',
        points: [
          'who = orang (diikuti Verb atau S+V); whom = orang sebagai objek (wajib diikuti S+V).',
          'which = benda/hewan/konsep (boleh setelah koma atau preposisi seperti "at which").',
          'that = orang atau benda, TAPI dilarang setelah koma (", that") dan setelah preposisi ("at that").',
          'whose = kepemilikan (orang/benda), WAJIB diikuti langsung oleh Noun tanpa a/the (an architect whose works...).',
          'Hindari Redundant Pronoun di dalam relative clause (weather is the one that it influences -> SALAH).',
        ],
      },
    ],
    aiPromptContext:
      'Topik Modul 3: Induk kalimat vs anak kalimat, Appositives (frasa benda di antara koma tanpa verb/connector), Present Participle (V-ing aktif tanpa to be) & Past Participle (V3 pasif tanpa to be/have), Rumus Connector = Main Verb - 1, Coordinate Connectors (FANBOYS), Adverb Clause Connectors (because, although, even though, while, since) vs. Prepositions (because of, despite, during), larangan double connector (Although... but...), Noun Clause (that vs what, dan larangan double subject "How S+V it remains"), serta Relative Clauses (who, whom, which, that, whose + larangan redundant pronoun).',
  },
  {
    moduleId: 4,
    slug: 'subject-verb-agreement',
    title: 'Modul 4: Subject–Verb Agreement Mendalam',
    subtitle: 'Aturan Satu Huruf S, Uncountable/Irregular Plurals, Kuantitas, Indefinite Pronouns & Inverted Subjects',
    sourceFiles: ['modul/modul_dasar_materi_4_subject_verb_agreement.md'],
    supportedCategories: ['structure'],
    examWeightNote: '~4–6 soal Written Expression menguji kesesuaian Subject inti dengan Verb secara langsung.',
    summary:
      'Pendalaman lengkap Subject–Verb Agreement: paradoks huruf -s, kata benda jamak tak beraturan (people, phenomena, criteria, data, bacteria), uncountable nouns (equipment, research, news, -ics), ekspresi kuantitas (most of vs. one of vs. a/the number of), indefinite pronouns, sisipan penyerta (along with), inverted subjects (there/here & keterangan tempat), serta either...or / neither...nor.',
    keyTopics: [
      'Aturan Satu Huruf S',
      'Irregular Plurals & Uncountable Nouns',
      'Prepositional Phrases & Expressions of Quantity',
      'A number of vs. The number of',
      'Indefinite Pronouns & Sisipan Penyerta (along with / as well as)',
      'Inverted Subjects (There/Here & Place Phrases) & Either/Neither',
    ],
    embeddedExerciseCount: 30,
    cheatSheetSections: [
      {
        title: 'Aturan Satu Huruf S & Benda Pengecualian',
        formula: 'Simple Present: huruf -s hanya di Subject (jamak) ATAU di Verb (tunggal), tidak keduanya.',
        points: [
          'Irregular Plurals (JAMAK tanpa -s): people, children, men, women, mice, feet, teeth, phenomena, criteria, bacteria, data -> verb jamak (are, were, have, V1).',
          'Uncountable Nouns (SELALU TUNGGAL): information, research, equipment, evidence, knowledge, news, water, electricity, dan bidang ilmu berakhiran -ics (physics, mathematics, economics) -> verb tunggal (is, was, has, V1+s).',
        ],
      },
      {
        title: 'Ekspresi Jumlah (Expressions of Quantity)',
        table: {
          caption: 'Matriks Kuantitas & Subjek Khusus',
          headers: ['Pola Subjek', 'Status Verb', 'Contoh'],
          rows: [
            ['All/Most/Some/Half/Part/Percent + of + Noun', 'Ikuti Noun setelah "of"', 'Most of the water is... / Most of the students are...'],
            ['One of / Each of / Every one of / Neither of / Either of + Plural Noun', 'SELALU TUNGGAL', 'One of the discoveries was... / Each of the artifacts was...'],
            ['A number of + Plural Noun', 'SELALU JAMAK', 'A number of whales migrate...'],
            ['The number of + Plural Noun', 'SELALU TUNGGAL', 'The number of whales is declining.'],
          ],
        },
        points: [
          'Teknik 3 Langkah: (1) Coret frasa preposisi & sisipan koma, (2) Cek Head Noun, (3) Cocokkan Verb.',
        ],
      },
      {
        title: 'Indefinite Pronouns, Penyerta, Inverted & Paired Subjects',
        points: [
          'Indefinite Pronouns TUNGGAL: semua -one/-body/-thing (everyone, everybody, everything, someone, anyone, nobody, nothing), plus each, every, either, neither, another.',
          'Indefinite Pronouns JAMAK: both, few, many, several, others.',
          'Sisipan penyerta (along with, together with, as well as, accompanied by, in addition to): TIDAK menambah jumlah subjek -> ikuti Subject pertama (A).',
          'Inverted Subjects (There/Here atau keterangan tempat di awal seperti "Beneath the ice lie dozens of lakes"): Subject berada DI BELAKANG Verb.',
          'Either A or B / Neither A nor B: Verb mengikuti subjek terdekat (Subject B).',
        ],
      },
    ],
    aiPromptContext:
      'Topik Modul 4: Subject-Verb Agreement mendalam — Aturan Satu Huruf S, Irregular Plurals (people, children, phenomena, criteria, bacteria, data), Uncountable Nouns (information, research, equipment, evidence, news, physics/economics), Jebakan Prepositional Phrase, Expressions of Quantity (All/Most/Some/Half of + Noun vs. One/Each/Neither of + Plural -> Tunggal vs. A number of [Jamak] vs. The number of [Tunggal]), Indefinite Pronouns (-one/-body/-thing = Tunggal; both/few/many/several = Jamak), sisipan along with/together with/as well as (ikuti Subjek A), Inverted Subjects (There/Here + V + S dan Prepositional Place Phrase + V + S), serta Either...or / Neither...nor (ikuti Subjek B terdekat).',
  },
  {
    moduleId: 5,
    slug: 'pronouns-dan-articles',
    title: 'Modul 5: Pronouns & Articles (a, an, the)',
    subtitle: 'Tabel 5 kolom kata ganti, Pronoun Reference, its vs. it’s, serta aturan bunyi a/an dan penggunaan the',
    sourceFiles: ['modul/modul_dasar_materi_5_pronouns_dan_articles.md'],
    supportedCategories: ['structure'],
    examWeightNote: '~5 dari 40 soal Structure & Written Expression (dominan Written Expression) menguji Pronoun & Article.',
    summary:
      'Penguasaan 5 wujud Pronoun sesuai jabatan sintaksisnya, tiga jebakan klasik pronoun (kesesuaian tunggal/jamak antecedent, its vs. it’s dan their vs. there, serta Object Pronoun setelah preposisi), plus aturan lengkap articles (a vs. an berdasarkan bunyi, larangan a/an pada uncountable/plural, dan 4 kondisi wajib the).',
    keyTopics: [
      '5 Kolom Pronouns (Subject, Object, Possessive Adj, Possessive Pronoun, Reflexive)',
      'Pronoun Reference (Tunggal vs. Jamak Antecedent)',
      'Jebakan its vs. it’s & their vs. there',
      'Object Pronoun Setelah Preposisi (between you and me)',
      'Article a vs. an (Berdasarkan Bunyi Awal)',
      'Kondisi Wajib & Larangan Penggunaan the',
    ],
    embeddedExerciseCount: 20,
    cheatSheetSections: [
      {
        title: '5 Kolom Pronouns & Posisi Wajibnya',
        table: {
          caption: 'Ringkasan Fungsi 5 Kolom Pronoun',
          headers: ['Fungsi', 'Anggota', 'Aturan Posisi'],
          rows: [
            ['1. Subject', 'I, you, we, they, he, she, it', 'Di depan Verb sebagai pelaku'],
            ['2. Object', 'me, you, us, them, him, her, it', 'Setelah Verb aksi atau Preposisi (to, for, between, with)'],
            ['3. Possessive Adj', 'my, your, our, their, his, her, its', 'WAJIB diikuti Noun di kanannya'],
            ['4. Possessive Pronoun', 'mine, yours, ours, theirs, his, hers', 'Berdiri sendiri TANPA Noun'],
            ['5. Reflexive', 'myself, yourself/selves, ourselves, themselves, himself, herself, itself', 'Subject & Object merujuk orang/benda sama'],
          ],
        },
        points: [
          'Detektor Pronoun Reference: Tarik panah ke kata benda asal (antecedent). Tunggal -> it/its; Jamak -> they/them/their.',
          'its (kepunyaan + Noun) vs. it’s (singkatan it is / it has); their (milik mereka + Noun) vs. there (di sana / there is).',
          'Setelah preposisi (between, to, for, with), selalu pakai Object Pronoun (between you and me, bukan between you and I).',
        ],
      },
      {
        title: 'Aturan Articles (a, an, the)',
        points: [
          'a vs. an hanya untuk Singular Countable Noun dan patokannya BUNYI awal, bukan huruf tulis: a university (/yu-/), a European country, a one-way street; an hour (h bisu /au-/), an honest person, an MRI scan.',
          'DILARANG memakai a/an di depan Plural Noun (a books) atau Uncountable Noun (an information, a research, an equipment).',
          'Wajib memakai "the": (1) benda spesifik dengan of/that/which, (2) satu-satunya (the Sun, the Earth, the world), (3) Superlative & Ordinal (the most..., the -est, the first, the nineteenth century), (4) nama geografis jamak/perairan/pegunungan (the United States, the Pacific Ocean, the Andes Mountains).',
          'Jangan pakai "the" untuk benua (Asia), sebagian besar negara tunggal (Indonesia, Canada), kota, dan gunung/danau tunggal (Mount Everest, Lake Toba).',
        ],
      },
    ],
    aiPromptContext:
      'Topik Modul 5: 5 kolom Pronouns (Subject, Object, Possessive Adjective + Noun, Possessive Pronoun tanpa Noun, Reflexive Pronoun), Pronoun Reference tunggal vs. jamak (antecedent agreement), perbedaan its vs. it’s dan their vs. there, Object Pronoun setelah preposisi (between/to/for + me/her/him/them), Articles a vs. an berdasarkan bunyi fonetik (a university/European vs. an hour/honest/MRI), larangan a/an sebelum uncountable/plural, dan aturan pemakaian "the" (spesifik, unik, superlative/ordinal "the first", nama geografis jamak/samudra/pegunungan).',
  },
  {
    moduleId: 6,
    slug: 'parallel-structure-comparison',
    title: 'Modul 6: Parallel Structure & Comparison',
    subtitle: 'Kesetaraan bentuk kata, Paired Conjunctions, 3 tingkat perbandingan, & 4 jebakan Comparison',
    sourceFiles: ['modul/modul_dasar_materi_6_parallel_structure_dan_comparison.md'],
    supportedCategories: ['structure'],
    examWeightNote: '~4 dari 40 soal Structure & Written Expression menguji simetri paralelisme & perbandingan.',
    summary:
      'Mengenali tiga pemicu wajib Parallel Structure (and/but/or, paired conjunctions both...and / either...or / neither...nor / not only...but also, serta perbandingan than / as...as) beserta 3 tingkat Comparison (Positive, Comparative, Superlative) dan 4 jebakan klasiknya.',
    keyTopics: [
      'Parallel Structure dengan Coordinate Conjunctions (and, but, or)',
      'Paired Conjunctions (both...and, either...or, neither...nor, not only...but also)',
      'Parallelism dalam Perbandingan (than, as...as)',
      '3 Tingkat Comparison (Positive, Comparative, Superlative)',
      'Jebakan Double Comparative / Double Superlative',
      'Pola Double Comparative (The + -er..., the + -er...)',
    ],
    embeddedExerciseCount: 20,
    cheatSheetSections: [
      {
        title: '3 Pemicu Wajib Parallel Structure',
        formula: '[Bentuk X] + and / but / or + [Bentuk X]',
        points: [
          'Daftar dengan and/but/or: Noun sejajar Noun, Adj sejajar Adj, V-ing sejajar V-ing, V1 sejajar V1.',
          'Paired Conjunctions (pasangan tetap): both...and, either...or, neither...nor, not only...but also. Dilarang menukar pasangan (mis. not only...and = SALAH).',
          'Perbandingan: unsur di kiri dan kanan "than" atau "as...as" wajib sejenis (Walking... than driving / To walk... than to drive).',
        ],
        examples: [
          'Salah: Stars vary in temperature, color, bright, and size.',
          'Benar: Stars vary in temperature, color, brightness, and size.',
        ],
      },
      {
        title: 'Comparison & 4 Jebakan Wajib Dihindari',
        table: {
          caption: '3 Tingkat Perbandingan',
          headers: ['Tingkat', 'Kata 1 Suku Kata / -y', 'Kata >= 2 Suku Kata', 'Irregular'],
          rows: [
            ['Positive (Setara)', 'as + Adj/Adv + as', 'as + Adj/Adv + as', 'as good as, as bad as, as far as'],
            ['Comparative (2 hal)', 'faster than / easier than', 'more/less + Adj/Adv + than', 'better than, worse than, farther than'],
            ['Superlative (>=3 hal)', 'the fastest / the easiest', 'the most/least + Adj/Adv', 'the best, the worst, the farthest'],
          ],
        },
        points: [
          'Jebakan 1 — Double Comparative/Superlative: dilarang menggabungkan more + -er (more faster -> faster), less + -er (less denser -> less dense), atau most + -est (most tallest -> tallest).',
          'Jebakan 2 — Pasangan konjungsi: -er/more/less WAJIB berpasangan dengan "than" (bukan "that"/"as"); as... WAJIB berpasangan dengan "as".',
          'Jebakan 3 — Comparative (2 benda) vs. Superlative (3+ benda / penanda in the world, of all, ever recorded).',
          'Jebakan 4 — Pola "The + Comparative ..., the + Comparative ..." (The higher the altitude, the lower the pressure).',
        ],
      },
    ],
    aiPromptContext:
      'Topik Modul 6: Parallel Structure (kesetaraan kelas kata/frasa pada and/but/or, paired conjunctions both...and, either...or, neither...nor, not only...but also, serta perbandingan than / as...as) dan Comparison (Positive as...as, Comparative -er/more/less + than, Superlative the -est/most/least, irregular good-better-best / bad-worse-worst / far-farther-farthest, larangan double comparative seperti less denser / more faster / most tallest, tertukar than vs that, serta pola The + Comparative..., the + Comparative...).',
  },
  {
    moduleId: 7,
    slug: 'prepositions-gerunds-word-order-diction',
    title: 'Modul 7: Prepositions, Gerunds, Word Order & Diction',
    subtitle: 'Gerund vs. Infinitive, kolokasi preposisi baku, Indirect Questions, posisi enough, & pilihan kata mirip',
    sourceFiles: ['modul/modul_dasar_materi_7_prepositions_gerunds_word_order_dan_diction.md'],
    supportedCategories: ['structure'],
    examWeightNote: '~6–8 soal penutup Structure & Written Expression (umumnya No. 25–40) menguji detail ini.',
    summary:
      'Aturan kapan memakai Gerund (V-ing) vs. Infinitive (to + V1) termasuk jebakan "to" sebagai preposisi, segitiga waktu/tempat in/on/at, daftar kolokasi preposisi baku, urutan berita pada Indirect Questions, posisi kata enough, serta diksi pasangan kata yang sering tertukar.',
    keyTopics: [
      'Gerund (V-ing) vs. Infinitive (to + V1)',
      'Jebakan "to" sebagai Preposisi (look forward to + V-ing)',
      'Segitiga Waktu & Tempat (in, on, at) & Fixed Prepositions',
      'Indirect / Embedded Questions (Wh- + S + V)',
      'Posisi Kata enough (Adj + enough vs. enough + Noun)',
      'Diction / Word Choice (make/do, much/many, another/other/others, like/alike, affect/effect)',
    ],
    embeddedExerciseCount: 20,
    cheatSheetSections: [
      {
        title: 'Gerund (V-ing) vs. Infinitive (to + V1)',
        points: [
          'Wajib Gerund (V-ing): (1) setelah SEMUA preposisi (in, on, at, for, by, of, from, without), (2) sebagai Subject di awal kalimat, (3) setelah verb tertentu (avoid, consider, delay, enjoy, finish, involve, keep, mind, prevent, recommend, suggest).',
          'Jebakan "to" sebagai Preposisi -> WAJIB V-ing: look forward to, be accustomed/used to, contribute to, devote/dedicate...to, object to.',
          'Wajib Infinitive (to + V1): menyatakan tujuan ("untuk/agar"), setelah Adjective (important to verify), dan setelah verb (agree, attempt, decide, expect, fail, hope, intend, learn, manage, need, plan, prepare, promise, refuse, tend, want).',
        ],
      },
      {
        title: 'Preposisi Waktu/Tempat & Kolokasi Baku',
        points: [
          'in (luas: abad, tahun, bulan, negara, kota, ruangan), on (sedang/permukaan: hari, tanggal, meja, permukaan, nama jalan), at (spesifik: jam, titik lokasi/alamat lengkap).',
          'Kolokasi baku: depend on / rely on, consist of / composed of, capable of (+ V-ing), responsible for, different from, similar to, result in (menyebabkan) vs. result from (disebabkan oleh), according to, useful to, made from, regardless of / regarding.',
          'between (untuk 2 hal) vs. among (untuk 3+ hal).',
        ],
      },
      {
        title: 'Word Order & Diction (Pilihan Kata)',
        formula: 'Indirect Question: Pembuka + Wh-/whether + Subject + Verb | Adj + enough vs. enough + Noun',
        points: [
          'Indirect Question: setelah kata tanya (what, where, when, why, how, at which, whether) di tengah kalimat, gunakan urutan Subject + Verb (BUKAN Auxiliary/Verb + Subject).',
          'Posisi enough: Adjective/Adverb + enough (strong enough) vs. enough + Noun (enough evidence).',
          'make (menciptakan hasil: make a decision/discovery) vs. do (melakukan aktivitas/tugas: do research/an experiment).',
          'much / little / amount of (Uncountable) vs. many / few / number of (Countable Plural).',
          'another + Noun tunggal | other + Noun jamak/uncountable | others (berdiri sendiri tanpa Noun).',
          'like + Noun vs. alike (akhir kalimat / setelah linking verb tanpa Noun).',
          'affect (Verb = memengaruhi) vs. effect (Noun = pengaruh/dampak).',
        ],
      },
    ],
    aiPromptContext:
      'Topik Modul 7: Gerund (setelah preposisi, termasuk frasa "to" preposisi seperti look forward to/be accustomed to/contribute to/object to, sebagai subjek, dan setelah avoid/consider/enjoy/finish/involve/suggest) vs. Infinitive (tujuan, setelah adjective, setelah decide/expect/fail/hope/manage/plan/refuse), Preposisi in/on/at, Kolokasi preposisi baku (depend on, rely on, consist of, capable of, responsible for, different from, similar to, result in vs. result from, according to, between vs. among), Word Order (Indirect Questions: Wh- + S + V bukan V + S; posisi enough: Adj + enough vs. enough + Noun), dan Diction (make vs. do, much/little/amount of vs. many/few/number of, another vs. other vs. others, like vs. alike, affect vs. effect).',
  },
  {
    moduleId: 8,
    slug: 'strategi-reading-dan-listening',
    title: 'Modul 8: Strategi Reading Comprehension & Listening',
    subtitle: 'Teknik Question-First Scanning untuk Reading & 5 Aturan Emas Listening Part A, B, dan C',
    sourceFiles: ['modul/modul_dasar_materi_8_strategi_cepat_reading_comprehension_dan_listening.md'],
    supportedCategories: ['reading', 'listening'],
    examWeightNote:
      'Menyasar Section 1 Listening (target 22–25/50) & Section 3 Reading (target 25–28/50 dalam 55 menit) untuk tembus skor 450+.',
    summary:
      'Panduan taktis menaklukkan Reading Comprehension (manajemen waktu 11 menit/bacaan, Question-First Scanning, Vocabulary in Context 36%, Factual Detail & NOT/EXCEPT 42%, Main Idea, Pronoun Reference) serta Listening Comprehension (Part A 30 soal, Part B 8 soal, Part C 12 soal: fokus Second Speaker, hindari Similar Sounds, Negative & Double Negative, Agreement Expressions, dan urutan jawaban audio).',
    keyTopics: [
      'Reading: Manajemen Waktu & Question-First Scanning',
      'Reading: Vocabulary in Context (Substitusi & Petunjuk Konteks)',
      'Reading: Factual Detail, Paraphrase & NOT/EXCEPT',
      'Reading: Main Idea, Pronoun Reference, Inference & Line Reference',
      'Listening Part A: Second Speaker, Similar Sounds, Negatives & Agreement',
      'Listening Part B & C: Longer Conversations & Talks/Lectures',
    ],
    embeddedExerciseCount: 10,
    cheatSheetSections: [
      {
        title: 'Strategi Reading Comprehension (50 Soal / 55 Menit)',
        formula: 'Rata-rata 11 menit per passage -> Gunakan Question-First Scanning',
        points: [
          'Vocabulary in Context (~36% soal): lompat ke baris yang ditunjuk, baca 1 kalimat utuh, uji substitusi tiap opsi dengan kelas kata yang sama, cek petunjuk koma/"or"/"that is" atau kata pertentangan.',
          'Factual Detail & NOT/EXCEPT (~42% soal): pilih 1–2 keyword unik di soal, scan zig-zag mengikuti urutan paragraf dari atas ke bawah, lalu cari parafrase (bukan kata persis sama). Pada NOT/EXCEPT, cari 1 opsi yang tidak ada atau bertentangan.',
          'Main Idea / Topic: gabungkan kalimat pertama setiap paragraf; coret opsi yang terlalu sempit, terlalu luas, atau tidak disebut.',
          'Pronoun Reference: baca kalimat sebelumnya, cocokkan jumlah tunggal (it/this) vs. jamak (they/these/those), uji substitusi logis.',
        ],
      },
      {
        title: '5 Aturan Emas Listening Comprehension (50 Soal)',
        table: {
          caption: 'Komposisi TOEFL ITP Listening',
          headers: ['Bagian', 'Jumlah Soal', 'Format Audio'],
          rows: [
            ['Part A', '30 soal (60% skor)', 'Dialog singkat 2 baris (Pembicara 1 -> Pembicara 2 -> Pertanyaan Narator)'],
            ['Part B', '8 soal (2 percakapan)', 'Percakapan panjang (masing-masing diikuti 4 pertanyaan berurutan)'],
            ['Part C', '12 soal (3 monolog)', 'Kuliah singkat / pengumuman kampus (masing-masing diikuti 4 pertanyaan berurutan)'],
          ],
        },
        points: [
          'Aturan 1 — Fokus 90% pada Pembicara Kedua (Second Speaker) di Part A karena hampir semua jawaban berasal dari simpulan ucapannya.',
          'Aturan 2 — Hindari jebakan bunyi mirip (Similar Sounds): hindari kata yang bunyinya mirip audio (rent vs. tent; apartment vs. department); pilih parafrase/sinonim.',
          'Aturan 3 — Negative & Double Negative: negatif tunggal sering bermakna positif berlawanan kata (not very happy = disappointed); negatif ganda bermakna POSITIF (not impossible = can).',
          'Aturan 4 — Agreement Expressions: "So do I", "Me too", "Neither do I", "I’ll say!", "You can say that again!", "Isn’t it!" bermakna Pembicara Kedua SANGAT SETUJU.',
          'Aturan 5 — Part B & C: jawaban muncul secara berurutan dari awal sampai akhir audio; baca opsi lebih dulu untuk menebak topik.',
        ],
      },
    ],
    aiPromptContext:
      'Topik Modul 8: (1) Reading Comprehension TOEFL ITP: bacaan akademik ensiklopedis (~250–350 kata), tipe pertanyaan Main Idea/Topic, Vocabulary in Context, Factual Detail & NOT/EXCEPT (parafrase), Pronoun Reference, Inference, Author’s Purpose, dan Line Reference; seluruh pertanyaan harus terjawab mutlak oleh teks bacaan. (2) Listening Comprehension TOEFL ITP: Part A Short Conversations (2 pembicara + narator penanya; menguji fokus Second Speaker, Similar Sounds traps, Negative & Double Negative expressions, Agreement expressions seperti "You can say that again" / "Neither do I"), Part B Longer Conversations (2 pembicara, 4 pertanyaan berurutan), dan Part C Talks/Lectures (1 pembicara monolog akademik/kampus, 4 pertanyaan berurutan).',
  },
];

export function getModuleById(moduleId: number): ModuleMetadata | undefined {
  return MODULES_DATA.find((m) => m.moduleId === moduleId);
}

export function getModulesByCategory(category: 'listening' | 'structure' | 'reading'): ModuleMetadata[] {
  return MODULES_DATA.filter((m) => m.supportedCategories.includes(category));
}
