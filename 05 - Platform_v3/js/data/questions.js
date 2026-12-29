/**
 * بنك الأسئلة المركزي المهيكل حسب طبيعة كل مادة من المواد الثماني
 * كل سؤال يحتوي على:
 *  - paperId: ربط بالورقة الامتحانية (من أصل الـ 24 ورقة)
 *  - origin: 'official' (سؤال رسمي موثق) | 'derivative' (سؤال تدريبي مشتق وفق النمط الوزاري)
 *  - qType: 'mcq' | 'tf' | 'blank' | 'def' | 'explain' | 'compare' | 'list' | 'problem' | 'drawing' | 'essay' | 'map'
 *  - حقول خاصة بكل مادة: quranText, passage, ltr, mathExpr, chemEq, physFormula, unit, solutionSteps, drawingLabels, mapPoints, rubric
 */
export const QUESTIONS = [
  // =========================================================================
  // 1. التربية الإسلامية (IS-2023-TMH, IS-2024-WZR, IS-2025-TMH)
  // =========================================================================
  {
    id: 'IS-01', paperId: 'IS-2025-TMH', subjectId: 'islamic', chapter: 1, topic: 'أحكام التلاوة — المد المتصل',
    section: 'أحكام التلاوة', qType: 'mcq', marks: 5, origin: 'official', year: 2025, round: 'تمهيدي',
    prompt: 'ما حكم المد في كلمة (السَّمَاءُ) وكم مقدار مده؟',
    options: ['مد متصل واجب يُمد بمقدار 4 أو 5 حركات', 'مد منفصل جائز يُمد حركتين', 'مد بدل يُمد حركتين فقط', 'مد طبيعي'],
    answer: 'مد متصل واجب يُمد بمقدار 4 أو 5 حركات',
    explanation: 'اجتمع حرف المد (الألف) والهمزة في كلمة واحدة (السَّمَاءُ) فيكون مداً متصلاً واجباً.'
  },
  {
    id: 'IS-02', paperId: 'IS-2025-TMH', subjectId: 'islamic', chapter: 1, topic: 'القرآن الكريم — سورة الحشر',
    section: 'القرآن الكريم (الحفظ)', qType: 'blank', marks: 5, origin: 'official', year: 2025, round: 'تمهيدي',
    quranText: '﴿لَوْ أَنزَلْنَا هَٰذَا الْقُرْآنَ عَلَىٰ جَبَلٍ لَّرَأَيْتَهُ خَاشِعًا مُّتَصَدِّعًا مِّنْ ......﴾',
    prompt: 'أكمل النص القرآني الكريم من سورة الحشر:',
    answer: 'خشية الله',
    keywords: ['خشية الله'],
    explanation: 'نص الآية 21 من سورة الحشر: (مِّنْ خَشْيَةِ اللَّهِ ۚ وَتِلْكَ الْأَمْثَالُ نَضْرِبُهَا لِلنَّاسِ لَعَلَّهُمْ يَتَفَكَّرُونَ).'
  },
  {
    id: 'IS-03', paperId: 'IS-2024-WZR', subjectId: 'islamic', chapter: 1, topic: 'أحكام التلاوة — المد المنفصل',
    section: 'أحكام التلاوة', qType: 'tf', marks: 5, origin: 'official', year: 2024, round: 'دور أول',
    prompt: 'يقع المد المنفصل عندما يأتي حرف المد في آخر الكلمة الأولى والهمزة في أول الكلمة الثانية.',
    options: ['صح', 'خطأ'],
    answer: 'صح',
    explanation: 'مثل (إِنَّا أَعْطَيْنَاكَ) وحكمه جائز يمد 4 أو 5 حركات.'
  },
  {
    id: 'IS-04', paperId: 'IS-2024-WZR', subjectId: 'islamic', chapter: 4, topic: 'الحديث الشريف — بر الوالدين',
    section: 'الحديث النبوي الشريف', qType: 'def', marks: 5, origin: 'official', year: 2024, round: 'دور أول',
    prompt: 'ما المقصود ببر الوالدين وما أثره في حياة المسلم كما ورد في الوحدة الرابعة؟',
    answer: 'الإحسان إلى الوالدين وطاعتهما في غير معصية الله والرفق بهما، وقد قرن الله طاعتهما بعبادته وهو سبب لرضا الله ودخول الجنة والبركة في الرزق.',
    keywords: ['الإحسان', 'طاعتهما', 'الرفق', 'الجنة'],
    explanation: 'سؤال مناقشة متكرر في الوحدة الرابعة.'
  },
  {
    id: 'IS-05', paperId: 'IS-2023-TMH', subjectId: 'islamic', chapter: 1, topic: 'أحكام التلاوة — القلقلة',
    section: 'أحكام التلاوة', qType: 'blank', marks: 5, origin: 'official', year: 2023, round: 'تمهيدي',
    prompt: 'حروف القلقلة خمسة مجموعة في عبارة ......',
    answer: 'قطب جد',
    keywords: ['قطب جد'],
    explanation: 'حروف القلقلة: ق، ط، ب، ج، د.'
  },
  {
    id: 'IS-06', paperId: 'IS-2023-TMH', subjectId: 'islamic', chapter: 2, topic: 'معاني المفردات القرآنية',
    section: 'معاني المفردات', qType: 'mcq', marks: 5, origin: 'official', year: 2023, round: 'تمهيدي',
    quranText: '﴿خَاشِعًا مُّتَصَدِّعًا﴾',
    prompt: 'ما معنى كلمة (مُتَصَدِّعًا) في الآية الكريمة؟',
    options: ['متشققاً من هيبة القرآن', 'مرتفعاً شامخاً', 'ساكناً بلا حراك', 'مضيئاً'],
    answer: 'متشققاً من هيبة القرآن',
    explanation: 'المتصدع: المتشقق من خشية الله وعظمة القرآن.'
  },
  {
    id: 'IS-07', paperId: 'IS-2025-TMH', subjectId: 'islamic', chapter: 3, topic: 'الزكاة ومصارفها',
    section: 'التهذيب والأبحاث', qType: 'list', marks: 5, origin: 'derivative', year: 2025, round: 'تدريبي',
    prompt: 'عدّد خمسةً من مصارف الزكاة الثمانية التي حددها القرآن الكريم.',
    answer: '1. الفقراء\n2. المساكين\n3. العاملون عليها\n4. المؤلفة قلوبهم\n5. في الرقاب (أو الغارمون / في سبيل الله / ابن السبيل).',
    keywords: ['الفقراء', 'المساكين', 'الغارمون', 'ابن السبيل', 'في سبيل الله'],
    explanation: 'مصارف الزكاة الثمانية مذكورة في سورة التوبة آية 60.'
  },
  {
    id: 'IS-08', paperId: 'IS-2024-WZR', subjectId: 'islamic', chapter: 5, topic: 'التهذيب — الغيبة والنميمة',
    section: 'التهذيب والمناقشات', qType: 'explain', marks: 5, origin: 'derivative', year: 2024, round: 'تدريبي',
    prompt: 'علل: تحريم الغيبة والنميمة في الإسلام.',
    answer: 'لأنها تمزق وحدة المجتمع وتنشر الكراهية والعداوة وتنتهك أعراض الناس.',
    keywords: ['المجتمع', 'الكراهية', 'أعراض'],
    explanation: 'من نقاط المناقشات الأساسية في الوحدة الخامسة.'
  },
  {
    id: 'IS-09', paperId: 'IS-2023-TMH', subjectId: 'islamic', chapter: 2, topic: 'أركان الإسلام — الصبر والصدق',
    section: 'المقارنات', qType: 'compare', marks: 5, origin: 'derivative', year: 2023, round: 'تدريبي',
    prompt: 'قارن بين المد المتصل والمد المنفصل من حيث الموقع والحكم.',
    answer: 'المد المتصل: حرف المد والهمزة في كلمة واحدة وحكمه واجب (4-5 حركات). المد المنفصل: حرف المد في آخر الكلمة الأولى والهمزة في أول الثانية وحكمه جائز (4-5 حركات).',
    keywords: ['كلمة واحدة', 'كلمتين', 'واجب', 'جائز'],
    explanation: 'الفرق الجوهري في اتصال الهمزة بحرف المد في كلمة واحدة أو انفصالهما.'
  },

  // =========================================================================
  // 2. اللغة العربية (AR-2023-WZR, AR-2024-WZR, AR-2025-TMH)
  // =========================================================================
  {
    id: 'AR-01', paperId: 'AR-2025-TMH', subjectId: 'arabic', chapter: 1, topic: 'الميزان الصرفي',
    section: 'القواعد والصرف', qType: 'mcq', marks: 5, origin: 'official', year: 2025, round: 'تمهيدي',
    prompt: 'ما الوزن الصرفي الصحيح لكلمة (قِفْ) و(اسْتَغْفِرْ) على التوالي؟',
    options: ['عِلْ — اسْتَفْعِلْ', 'فِلْ — اسْتَفْعَلَ', 'عُلْ — فَعَّلَ', 'فَعْ — تَفَعَّلْ'],
    answer: 'عِلْ — اسْتَفْعِلْ',
    explanation: '(قِفْ) أصله (وَقَفَ) حُذفت فاؤه (الواو) فيبقى (عِلْ). و(استغفر) على وزن (استفعل).'
  },
  {
    id: 'AR-02', paperId: 'AR-2024-WZR', subjectId: 'arabic', chapter: 1, topic: 'أبواب الفعل الثلاثي',
    section: 'القواعد والصرف', qType: 'mcq', marks: 5, origin: 'official', year: 2024, round: 'دور أول',
    prompt: 'من أي باب من أبواب الفعل الثلاثي الفعل (نَصَرَ — يَنْصُرُ)؟',
    options: ['الباب الأول (فَعَلَ - يَفْعُلُ)', 'الباب الثاني (فَعَلَ - يَفْعِلُ)', 'الباب الثالث (فَعَلَ - يَفْعَلُ)', 'الباب الرابع (فَعِلَ - يَفْعَلُ)'],
    answer: 'الباب الأول (فَعَلَ - يَفْعُلُ)',
    explanation: 'فتح العين في الماضي وضمها في المضارع هو الباب الأول.'
  },
  {
    id: 'AR-03', paperId: 'AR-2025-TMH', subjectId: 'arabic', chapter: 3, topic: 'اسم الفاعل',
    section: 'القواعد والصرف', qType: 'tf', marks: 5, origin: 'official', year: 2025, round: 'تمهيدي',
    prompt: 'يُصاغ اسم الفاعل من الفعل غير الثلاثي على وزن (فاعل).',
    options: ['صح', 'خطأ'],
    answer: 'خطأ',
    explanation: 'خطأ؛ يُصاغ من غير الثلاثي على وزن مضارعه بإبدال حرف المضارعة ميماً مضمومة وكسر ما قبل الآخر.'
  },
  {
    id: 'AR-04', paperId: 'AR-2024-WZR', subjectId: 'arabic', chapter: 4, topic: 'اسم المفعول',
    section: 'القواعد والصرف', qType: 'blank', marks: 5, origin: 'official', year: 2024, round: 'دور أول',
    prompt: 'اسم المفعول من الفعل الثلاثي (كَتَبَ) هو ......، ويرفع ...... إذا اشتُق من فعل متعدٍ.',
    answer: 'مكتوب / نائب فاعل',
    keywords: ['مكتوب', 'نائب فاعل'],
    explanation: 'اسم المفعول من الثلاثي على وزن (مفعول) ويعمل عمل الفعل المبني للمجهول.'
  },
  {
    id: 'AR-05', paperId: 'AR-2023-WZR', subjectId: 'arabic', chapter: 6, topic: 'أدوات الشرط الجازمة',
    section: 'القواعد والصرف', qType: 'mcq', marks: 5, origin: 'official', year: 2023, round: 'دور أول',
    prompt: 'أي الجمل الآتية تشتمل على أداة شرط جازمة لفعلين؟',
    options: ['إنْ تدرسْ تنجحْ', 'إذا جاءَ الربيعُ أزهرتِ الأرضُ', 'لولا الهواءُ لهلكَ الناسُ', 'كلّما اجتهدتَ تقدمتَ'],
    answer: 'إنْ تدرسْ تنجحْ',
    explanation: '(إنْ) حرف شرط جازم يجزم فعل الشرط وجوابه، أما (إذا، لولا، كلما) فغير جازمة.'
  },
  {
    id: 'AR-06', paperId: 'AR-2025-TMH', subjectId: 'arabic', chapter: 8, topic: 'الأدب — معروف الرصافي',
    section: 'الأدب والنصوص', qType: 'mcq', marks: 5, origin: 'official', year: 2025, round: 'تمهيدي',
    prompt: 'ما عنوان قصيدة الشاعر معروف الرصافي المقررة في منهج الثالث المتوسط؟',
    options: ['الأرملة المرضعة', 'دجلة الخير', 'فلسطين', 'المساء'],
    answer: 'الأرملة المرضعة',
    explanation: 'نظم معروف الرصافي قصيدة (الأرملة المرضعة) في الشعر الاجتماعي.'
  },
  {
    id: 'AR-07', paperId: 'AR-2023-WZR', subjectId: 'arabic', chapter: 9, topic: 'الإملاء — همزة الوصل والقطع',
    section: 'الإملاء', qType: 'compare', marks: 6, origin: 'derivative', year: 2023, round: 'تدريبي',
    prompt: 'قارن بين همزة الوصل وهمزة القطع من حيث النطق والرسم مع مثال لكل منهما.',
    answer: 'همزة الوصل: تُنطق ابتداءً وتسقط وصلاً ولا يُرسم فوقها همزة مثل (استعمل، الكتاب). همزة القطع: تُنطق ابتداءً ووصلاً وتُرسم (أ، إ) مثل (أكرم، إسلام).',
    keywords: ['تُنطق', 'تسقط', 'ترسم', 'استعمل'],
    explanation: 'التمييز الأساسي بين همزتي الوصل والقطع.'
  },
  {
    id: 'AR-08', paperId: 'AR-2024-WZR', subjectId: 'arabic', chapter: 9, topic: 'الإنشاء العربي',
    section: 'الإنشاء (التعبير)', qType: 'essay', marks: 10, origin: 'official', year: 2024, round: 'دور أول',
    prompt: 'اكتب في أحد الموضوعين الآتيين:\n1) حسن الخلق يورث المحبة ويؤكد المودة بين الناس.\n2) الوطن أمانة في أعناق أبنائه، يبنى بالعلم والعمل.',
    answer: 'يُقيّم الإنشاء وفق: وضوح الفكرة وتسلسلها (4 درجات)، سلامة اللغة والإملاء (3 درجات)، علامات الترقيم والاستشهاد بآية أو حديث أو بيت شعر (3 درجات).',
    rubric: ['مقدمة مشوقة مرتبطة بالموضوع', 'عرض الأفكار بفقرات مترابطة', 'استشهاد قرآني أو شعري مناسب', 'خاتمة مركزة وسلامة إملائية وعلامات ترقيم'],
    explanation: 'أسئلة الإنشاء تتطلب تقييماً ذاتياً أو بشرياً وفق المعايير الوزارية الأربعة.'
  },

  // =========================================================================
  // 3. اللغة الإنجليزية (EN-2023-TMH, EN-2024-WZR, EN-2025-TMH) — LTR
  // =========================================================================
  {
    id: 'EN-01', paperId: 'EN-2025-TMH', subjectId: 'english', chapter: 1, topic: 'Unit 1 — Panther 3.0D',
    section: 'Q1: Reading & Textbook', qType: 'tf', marks: 5, origin: 'official', year: 2025, round: 'تمهيدي', ltr: true,
    passage: 'The Panther 3.0D is the car of the year. It is really fantastic and has seats for eight people. It is very safe with airbags for the driver and passengers, as well as ABS brakes.',
    prompt: 'The Panther 3.0D has seats for 8 people and is very safe.',
    options: ['True', 'False'],
    answer: 'True',
    explanation: 'According to Unit 1 textbook passage, the Panther 3.0D seats 8 people and has airbags + ABS.'
  },
  {
    id: 'EN-02', paperId: 'EN-2025-TMH', subjectId: 'english', chapter: 1, topic: 'Unit 1 — Telling the Time',
    section: 'Q2: Grammar & Functions', qType: 'mcq', marks: 5, origin: 'official', year: 2025, round: 'تمهيدي', ltr: true,
    prompt: 'Tell the time: 15:10',
    options: ['It is three ten', 'It is five ten', 'It is half past three', 'It is ten to three'],
    answer: 'It is three ten',
    explanation: '15 - 12 = 3, so 15:10 is 3:10 (It is three ten / ten past three).'
  },
  {
    id: 'EN-03', paperId: 'EN-2024-WZR', subjectId: 'english', chapter: 3, topic: 'Unit 3 — Falcons',
    section: 'Q1: Textbook Passages', qType: 'mcq', marks: 5, origin: 'official', year: 2024, round: 'دور أول', ltr: true,
    prompt: 'What is the fastest bird in the natural world according to Unit 3?',
    options: ['The Falcon (240 kph)', 'The Eagle (120 kph)', 'The Swan (90 kph)', 'The Ostrich (70 kph)'],
    answer: 'The Falcon (240 kph)',
    explanation: 'Falcons are the fastest living things and can dive at 240 kph.'
  },
  {
    id: 'EN-04', paperId: 'EN-2024-WZR', subjectId: 'english', chapter: 6, topic: 'Unit 6 — Definitions',
    section: 'Q3: Vocabulary & Definitions', qType: 'def', marks: 5, origin: 'official', year: 2024, round: 'دور أول', ltr: true,
    prompt: "Define a Dentist. (Use: looks after people's teeth)",
    answer: "A dentist is someone who looks after people's teeth.",
    keywords: ['someone who', 'looks after', 'teeth'],
    explanation: 'Ministerial definition pattern: A [job] is someone who + verb(s)...'
  },
  {
    id: 'EN-05', paperId: 'EN-2023-TMH', subjectId: 'english', chapter: 2, topic: 'Unit 2 — Preferences',
    section: 'Q2: Grammar & Functions', qType: 'blank', marks: 5, origin: 'derivative', year: 2023, round: 'تدريبي', ltr: true,
    prompt: "Complete with the correct form: I'd rather ...... to the beach. (go / going / to go)",
    answer: 'go',
    keywords: ['go'],
    explanation: "After (I'd rather), always use the base verb (infinitive without to)."
  },
  {
    id: 'EN-06', paperId: 'EN-2023-TMH', subjectId: 'english', chapter: 7, topic: 'Unit 7 — Passive Voice',
    section: 'Q2: Grammar & Functions', qType: 'mcq', marks: 5, origin: 'derivative', year: 2023, round: 'تدريبي', ltr: true,
    prompt: 'Choose the correct passive form: Cotton and sugar ...... in Sudan.',
    options: ['are grown', 'is grown', 'grows', 'growing'],
    answer: 'are grown',
    explanation: 'Plural subject (Cotton and sugar) + Present Simple Passive = are + past participle (grown).'
  },
  {
    id: 'EN-07', paperId: 'EN-2025-TMH', subjectId: 'english', chapter: 3, topic: 'Unit 3 — Wildlife Writing',
    section: 'Q5: Writing', qType: 'essay', marks: 15, origin: 'derivative', year: 2025, round: 'تدريبي', ltr: true,
    prompt: 'Write a short paragraph (fact file) about Wildlife in Iraq (e.g., the Marshes in southern Iraq, birds, water buffalo, and protection).',
    answer: 'Model elements: Location of Iraqi Marshes, wildlife species (flamingos, pelicans, water buffalo), how people live there, and why we must protect wildlife.',
    rubric: ['Clear topic sentence & organization', 'Accurate vocabulary (marshes, species, reed houses)', 'Correct grammar & punctuation'],
    explanation: 'Writing questions require human/self review against the ministerial rubric.'
  },

  // =========================================================================
  // 4. الرياضيات (MT-2023-WZR, MT-2024-WZR, MT-2025-WZR)
  // =========================================================================
  {
    id: 'MT-01', paperId: 'MT-2025-WZR', subjectId: 'math', chapter: 1, topic: 'المتتابعات الحسابية',
    section: 'س1: الجبر والمتتابعات', qType: 'mcq', marks: 10, origin: 'official', year: 2025, round: 'دور ثالث',
    mathExpr: 'Uₙ = 10 - 4n',
    prompt: 'جد الحد الخامس (U₅) في المتتابعة الحسابية التي حدها العام مُعطى أعلاه:',
    options: ['-10', '10', '-6', '6'],
    answer: '-10',
    explanation: 'نعوّض n = 5 في الحد العام: U₅ = 10 - 4(5) = 10 - 20 = -10.'
  },
  {
    id: 'MT-02', paperId: 'MT-2024-WZR', subjectId: 'math', chapter: 2, topic: 'تحليل المقادير الجبرية',
    section: 'س2: التحليل', qType: 'mcq', marks: 10, origin: 'official', year: 2024, round: 'دور أول',
    mathExpr: '4x² + 24x + 36',
    prompt: 'ما ناتج تحليل المقدار الجبري التالي بأبسط صورة؟',
    options: ['4(x + 3)²', '(x + 6)²', '4(x - 3)²', '(2x - 6)²'],
    answer: '4(x + 3)²',
    explanation: 'نستخرج العامل المشترك الأكبر (4) أولاً: 4(x² + 6x + 9) ثم نحلل المربع الكامل = 4(x + 3)².'
  },
  {
    id: 'MT-03', paperId: 'MT-2025-WZR', subjectId: 'math', chapter: 4, topic: 'نقطة المنتصف',
    section: 'س4: الهندسة الإحداثية', qType: 'mcq', marks: 10, origin: 'official', year: 2025, round: 'تمهيدي',
    mathExpr: 'A(-4, -3), B(8, -1)',
    prompt: 'جد إحداثيي نقطة منتصف القطعة المستقيمة الواصلة بين النقطتين A و B:',
    options: ['(2, -2)', '(4, -4)', '(2, 2)', '(-2, 2)'],
    answer: '(2, -2)',
    explanation: 'M = ((-4 + 8)/2 , (-3 + (-1))/2) = (4/2 , -4/2) = (2, -2).'
  },
  {
    id: 'MT-04', paperId: 'MT-2024-WZR', subjectId: 'math', chapter: 6, topic: 'الاحتمالات',
    section: 'س6: الإحصاء والاحتمالات', qType: 'problem', marks: 10, origin: 'official', year: 2024, round: 'تمهيدي',
    mathExpr: 'P(E) = n(E) / n(S)',
    prompt: 'كيس يحتوي على 5 كرات زرقاء و4 كرات حمراء و6 كرات صفراء. ما احتمال سحب كرة حمراء واحدة عشوائياً؟',
    answer: '4/15',
    keywords: ['15', '4/15', '4 / 15'],
    solutionSteps: [
      'الخطوة 1: نجد عدد الكرات الكلي (فضاء العينة): n(S) = 5 + 4 + 6 = 15 كرة.',
      'الخطوة 2: عدد الكرات الحمراء (الحدث): n(R) = 4.',
      'الخطوة 3: P(R) = 4 / 15.'
    ],
    explanation: 'الاحتمال يساوي عدد عناصر الحدث مقسوماً على عدد عناصر فضاء العينة.'
  },
  {
    id: 'MT-05', paperId: 'MT-2023-WZR', subjectId: 'math', chapter: 3, topic: 'المميز Δ',
    section: 'س3: المعادلات التربيعية', qType: 'tf', marks: 5, origin: 'derivative', year: 2023, round: 'تدريبي',
    mathExpr: 'Δ = b² - 4ac < 0',
    prompt: 'إذا كان المميز (Δ) سالباً فإن للمعادلة التربيعية جذرين حقيقيين متساويين.',
    options: ['صح', 'خطأ'],
    answer: 'خطأ',
    explanation: 'خطأ؛ عندما يكون المميز سالباً (Δ < 0) فليس للمعادلة حل في مجموعة الأعداد الحقيقية R.'
  },
  {
    id: 'MT-06', paperId: 'MT-2023-WZR', subjectId: 'math', chapter: 4, topic: 'المستقيمات المتعامدة',
    section: 'س4: الهندسة الإحداثية', qType: 'blank', marks: 5, origin: 'derivative', year: 2023, round: 'تدريبي',
    mathExpr: 'm₁ × m₂ = ......',
    prompt: 'يكون المستقيمان متعامدين إذا كان حاصل ضرب ميليهما يساوي ......',
    answer: '-1',
    keywords: ['-1'],
    explanation: 'للمستقيمين المتعامدين m₁ × m₂ = -1، وللمتوازيين m₁ = m₂.'
  },

  // =========================================================================
  // 5. الأحياء (BI-2023-TMH, BI-2024-WZR, BI-2025-TMH)
  // =========================================================================
  {
    id: 'BI-01', paperId: 'BI-2025-TMH', subjectId: 'biology', chapter: 1, topic: 'تركيب العظم',
    section: 'التعاريف', qType: 'def', marks: 5, origin: 'official', year: 2025, round: 'تمهيدي',
    prompt: 'عرّف: قناة هافرس',
    answer: 'قناة مركزية توجد في وسط الخلايا العظمية مرتبة بشكل دوائر متحدة المركز تمر خلالها الأوعية الدموية والأعصاب.',
    keywords: ['قناة', 'الخلايا العظمية', 'الأوعية الدموية'],
    explanation: 'تعريف وزاري ثابت من الفصل الأول (الجهاز الهيكلي).'
  },
  {
    id: 'BI-02', paperId: 'BI-2024-WZR', subjectId: 'biology', chapter: 1, topic: 'الهيكل العظمي',
    section: 'الاختيارات', qType: 'mcq', marks: 5, origin: 'official', year: 2024, round: 'دور أول',
    prompt: 'كم يبلغ عدد عظام جسم الإنسان البالغ وعدد الفقرات العنقية على التوالي؟',
    options: ['206 عظمة — 7 فقرات عنقية', '210 عظمة — 12 فقرة عنقية', '206 عظمة — 12 فقرة عنقية', '196 عظمة — 5 فقرات عنقية'],
    answer: '206 عظمة — 7 فقرات عنقية',
    explanation: 'عدد عظام الجسم 206 عظمة، والفقرات العنقية 7.'
  },
  {
    id: 'BI-03', paperId: 'BI-2025-TMH', subjectId: 'biology', chapter: 3, topic: 'الجهاز الهضمي — الزغابات',
    section: 'الوظائف والتراكيب', qType: 'def', marks: 5, origin: 'official', year: 2025, round: 'تمهيدي',
    prompt: 'ما هي الزغابات وما وظيفتها في الأمعاء الدقيقة؟',
    answer: 'بروزات دقيقة توجد بأعداد هائلة في الجدار الداخلي للأمعاء الدقيقة وظيفتها إكمال الهضم وامتصاص المواد الغذائية المهضومة ودفع الفضلات.',
    keywords: ['بروزات', 'الأمعاء الدقيقة', 'امتصاص'],
    explanation: 'من أهم أسئلة الفصل الثالث.'
  },
  {
    id: 'BI-04', paperId: 'BI-2024-WZR', subjectId: 'biology', chapter: 2, topic: 'العضلات',
    section: 'المقارنات', qType: 'compare', marks: 8, origin: 'official', year: 2024, round: 'دور ثاني',
    prompt: 'قارن بين العضلات الهيكلية والعضلات الملساء.',
    answer: 'الهيكلية: حمراء مخططة إرادية متعددة النوى ترتبط بالعظام. الملساء: غير مخططة لا إرادية أحادية النواة توجد في جدران الأعضاء الداخلية.',
    keywords: ['مخططة', 'إرادية', 'لا إرادية', 'النوى'],
    explanation: 'مقارنة أساسية في الفصل الثاني.'
  },
  {
    id: 'BI-05', paperId: 'BI-2025-TMH', subjectId: 'biology', chapter: 1, topic: 'الرسومات العلمية',
    section: 'الرسم مع التأشير', qType: 'drawing', marks: 10, origin: 'official', year: 2025, round: 'تمهيدي',
    prompt: 'ارسم مع التأشير: مقطع عرضي في العظم (تركيب العظم).',
    drawingLabels: ['السمحاق', 'قناة هافرس', 'خلايا عظمية نجمية الشكل', 'صفائح عظمية متحدة المركز'],
    answer: 'يجب أن يوضح الرسم: السمحاق الخارجي، الصفائح العظمية المرتبة بشكل دوائر، الخلايا العظمية، وقناة هافرس المركزية مع التأشيرات الأربعة.',
    explanation: 'سؤال الرسم العلمي يُقيّم بالتحقق من وجود الأجزاء والتأشيرات المطلوبة.'
  },
  {
    id: 'BI-06', paperId: 'BI-2023-TMH', subjectId: 'biology', chapter: 4, topic: 'فصائل الدم',
    section: 'صح وخطأ', qType: 'tf', marks: 5, origin: 'derivative', year: 2023, round: 'تدريبي',
    prompt: 'يُعد صاحب فصيلة الدم (O) واهباً عاماً لجميع فصائل الدم.',
    options: ['صح', 'خطأ'],
    answer: 'صح',
    explanation: 'لخلو كريات الدم الحمر لفصيلة O من المستضدات.'
  },
  {
    id: 'BI-07', paperId: 'BI-2023-TMH', subjectId: 'biology', chapter: 6, topic: 'الإخراج',
    section: 'التعداد', qType: 'list', marks: 6, origin: 'derivative', year: 2023, round: 'تدريبي',
    prompt: 'عدّد أنواع الإخراج في جسم الإنسان.',
    answer: '1. الإخراج الكلوي\n2. الإخراج الجلدي\n3. الإخراج الرئوي\n4. الإخراج الهضمي',
    keywords: ['الكلوي', 'الجلدي', 'الرئوي', 'الهضمي'],
    explanation: 'أربعة أنواع للإخراج في الفصل السادس.'
  },

  // =========================================================================
  // 6. الكيمياء (CH-2023-WZR, CH-2024-WZR, CH-2025-TMH)
  // =========================================================================
  {
    id: 'CH-01', paperId: 'CH-2025-TMH', subjectId: 'chemistry', chapter: 1, topic: 'التركيب الذري — أوفباو',
    section: 'التعاريف', qType: 'def', marks: 5, origin: 'official', year: 2025, round: 'تمهيدي',
    prompt: 'عرّف مبدأ أوفباو.',
    answer: 'ينص على أن مستويات الطاقة الثانوية تُملأ بالإلكترونات حسب تسلسل طاقتها من الأوطأ إلى الأعلى.',
    keywords: ['مستويات الطاقة', 'الأوطأ', 'الأعلى'],
    explanation: 'تعريف أساسي في الفصل الأول.'
  },
  {
    id: 'CH-02', paperId: 'CH-2024-WZR', subjectId: 'chemistry', chapter: 1, topic: 'الترتيب الإلكتروني',
    section: 'المسائل', qType: 'mcq', marks: 8, origin: 'official', year: 2024, round: 'دور أول',
    chemEq: '₁₁Na → 1s² 2s² 2p⁶ 3s¹',
    prompt: 'ما رقم الدورة والزمرة لذرة الصوديوم (₁₁Na)؟',
    options: ['الدورة الثالثة، الزمرة الأولى', 'الدورة الثالثة، الزمرة الثانية', 'الدورة الثانية، الزمرة السابعة', 'الدورة الأولى، الزمرة الثالثة'],
    answer: 'الدورة الثالثة، الزمرة الأولى',
    explanation: 'أكبر مستوى رئيسي n=3 (الدورة الثالثة) وفيه إلكترون واحد (الزمرة الأولى).'
  },
  {
    id: 'CH-03', paperId: 'CH-2025-TMH', subjectId: 'chemistry', chapter: 3, topic: 'سلوك الألمنيوم',
    section: 'التعاليل', qType: 'explain', marks: 5, origin: 'official', year: 2025, round: 'تمهيدي',
    chemEq: 'Al + HNO₃ (مخفف / مركز)',
    prompt: 'علل: لا يستمر تفاعل الألمنيوم مع حامض النتريك المخفف والمركز.',
    answer: 'بسبب تكون طبقة من أوكسيده (Al₂O₃) تعزل الحامض عن الفلز فيتوقف التفاعل.',
    keywords: ['طبقة', 'أوكسيده', 'تعزل'],
    explanation: 'تعليل وزاري ثابت في الفصل الثالث.'
  },
  {
    id: 'CH-04', paperId: 'CH-2023-WZR', subjectId: 'chemistry', chapter: 7, topic: 'التحضير الصناعي',
    section: 'الفراغات والمعادلات', qType: 'blank', marks: 5, origin: 'official', year: 2023, round: 'دور ثاني',
    chemEq: 'N₂ + 3H₂ ⇌ 2NH₃',
    prompt: 'يُحضر غاز الأمونيا صناعياً بطريقة ......، بينما يُحضر حامض الكبريتيك صناعياً بطريقة ......',
    answer: 'هابر / التلامس',
    keywords: ['هابر', 'التلامس'],
    explanation: 'الأمونيا بطريقة هابر، وحامض الكبريتيك بطريقة التلامس.'
  },
  {
    id: 'CH-05', paperId: 'CH-2024-WZR', subjectId: 'chemistry', chapter: 6, topic: 'الكيمياء العضوية',
    section: 'المقارنات', qType: 'compare', marks: 6, origin: 'derivative', year: 2024, round: 'تدريبي',
    chemEq: 'CH₄ (مشبع)  vs  C₂H₄ (غير مشبع)',
    prompt: 'قارن بين غاز الميثان وغاز الأثيلين من حيث التشبع والتفاعل مع ماء البروم الأحمر.',
    answer: 'الميثان: هيدروكربون مشبع بأواصر مفردة لا يزيل لون ماء البروم الأحمر. الأثيلين: غير مشبع بآصرة مزدوجة يزيل لون ماء البروم الأحمر.',
    keywords: ['مشبع', 'مزدوجة', 'ماء البروم'],
    explanation: 'سؤال كشف ومقارنة مهم في الفصل السادس.'
  },

  // =========================================================================
  // 7. الفيزياء (PH-2023-TMH, PH-2024-WZR, PH-2025-TMH)
  // =========================================================================
  {
    id: 'PH-01', paperId: 'PH-2025-TMH', subjectId: 'physics', chapter: 3, topic: 'قانون أوم',
    section: 'المسائل الحسابية', qType: 'problem', marks: 10, origin: 'official', year: 2025, round: 'تمهيدي',
    physFormula: 'I = V / R',
    unit: 'A (أمبير)',
    prompt: 'مصباح كهربائي مقاومته (6 Ω) ربط مع مصدر فرق جهده (12 V). احسب مقدار التيار الكهربائي المار فيه.',
    answer: '2',
    keywords: ['2', '2A', '2 A', 'أمبير'],
    solutionSteps: [
      'المعطيات: المقاومة R = 6 Ω ، فرق الجهد V = 12 V',
      'القانون: I = V / R',
      'التعويض: I = 12 / 6 = 2 A (أمبير)'
    ],
    explanation: 'تطبيق مباشر لقانون أوم مع كتابة وحدة القياس (أمبير A).'
  },
  {
    id: 'PH-02', paperId: 'PH-2024-WZR', subjectId: 'physics', chapter: 1, topic: 'الكهربائية الساكنة',
    section: 'التعاليل', qType: 'explain', marks: 5, origin: 'official', year: 2024, round: 'دور أول',
    prompt: 'علل: تجهز سيارات نقل الوقود بسلاسل معدنية في مؤخرتها تلامس الأرض.',
    answer: 'لتفريغ الشحنات الكهربائية الساكنة المتولدة من احتكاك الوقود بجدران الخزان إلى الأرض منعاً لحدوث شرارة كهربائية.',
    keywords: ['تفريغ', 'الشحنات', 'شرارة'],
    explanation: 'تعليل وزاري ثابت في الفصل الأول.'
  },
  {
    id: 'PH-03', paperId: 'PH-2025-TMH', subjectId: 'physics', chapter: 7, topic: 'المحولة الكهربائية',
    section: 'المقارنات', qType: 'compare', marks: 8, origin: 'official', year: 2025, round: 'تمهيدي',
    physFormula: 'V₂ / V₁ = N₂ / N₁',
    prompt: 'قارن بين المحولة الرافعة والمحولة الخافضة.',
    answer: 'الرافعة: لفات الثانوي أكبر من الابتدائي (N₂ > N₁) وترفع الفولطية وتخفض التيار. الخافضة: لفات الثانوي أقل من الابتدائي (N₂ < N₁) وتخفض الفولطية وترفع التيار.',
    keywords: ['الثانوي', 'الابتدائي', 'ترفع', 'تخفض'],
    explanation: 'من ثوابت الفصل السابع (المحولة الكهربائية).'
  },
  {
    id: 'PH-04', paperId: 'PH-2023-TMH', subjectId: 'physics', chapter: 3, topic: 'مقاومة الموصل',
    section: 'التعداد', qType: 'list', marks: 6, origin: 'official', year: 2023, round: 'تمهيدي',
    prompt: 'عدّد العوامل التي يتوقف عليها مقدار مقاومة الموصل.',
    answer: '1. درجة الحرارة\n2. طول الموصل\n3. مساحة المقطع العرضي\n4. نوع المادة',
    keywords: ['درجة الحرارة', 'طول', 'مساحة', 'نوع'],
    explanation: 'أربعة عوامل أساسية في الفصل الثالث.'
  },
  {
    id: 'PH-05', paperId: 'PH-2024-WZR', subjectId: 'physics', chapter: 3, topic: 'أجهزة القياس',
    section: 'صح وخطأ', qType: 'tf', marks: 5, origin: 'derivative', year: 2024, round: 'تدريبي',
    prompt: 'يربط جهاز الأميتر على التوازي في الدائرة الكهربائية لقياس التيار.',
    options: ['صح', 'خطأ'],
    answer: 'خطأ',
    explanation: 'خطأ؛ يربط الأميتر على التوالي، بينما يربط الفولطمتر على التوازي.'
  },

  // =========================================================================
  // 8. الاجتماعيات (SO-2023-TMH, SO-2024-WZR, SO-2025-TMH)
  // =========================================================================
  {
    id: 'SO-01', paperId: 'SO-2025-TMH', subjectId: 'social', chapter: 1, topic: 'الجغرافية — الأنهار',
    section: 'الجغرافية', qType: 'mcq', marks: 5, origin: 'official', year: 2025, round: 'تمهيدي',
    prompt: 'أين يلتقي نهرا دجلة والفرات لتكوين شط العرب؟',
    options: ['عند منطقة كرمة علي شمال البصرة', 'عند مدينة الكوت', 'عند مدينة الناصرية', 'عند مدينة سامراء'],
    answer: 'عند منطقة كرمة علي شمال البصرة',
    explanation: 'يلتقي دجلة والفرات في كرمة علي شمال البصرة ويكوّنان شط العرب.'
  },
  {
    id: 'SO-02', paperId: 'SO-2024-WZR', subjectId: 'social', chapter: 2, topic: 'التاريخ — ثورة العشرين',
    section: 'التاريخ', qType: 'def', marks: 8, origin: 'official', year: 2024, round: 'دور أول',
    prompt: 'عرّف ثورة العشرين واذكر تاريخ اندلاعها.',
    answer: 'ثورة وطنية شاملة اندلعت في العراق بتاريخ 30 حزيران 1920 ضد الاحتلال البريطاني بقيادة العشائر والمرجعية الدينية والمثقفين للمطالبة بالاستقلال.',
    keywords: ['1920', 'الاحتلال البريطاني', 'الاستقلال'],
    explanation: 'من ثوابت التاريخ الحديث في الثالث المتوسط.'
  },
  {
    id: 'SO-03', paperId: 'SO-2023-TMH', subjectId: 'social', chapter: 1, topic: 'الجغرافية — التضاريس',
    section: 'الجغرافية', qType: 'blank', marks: 5, origin: 'official', year: 2023, round: 'تمهيدي',
    prompt: 'أعلى قمة جبلية في العراق هي قمة ...... ضمن سلسلة جبال حصاروست.',
    answer: 'هلكرد',
    keywords: ['هلكرد'],
    explanation: 'يبلغ ارتفاع قمة هلكرد 3600م في محافظة أربيل.'
  },
  {
    id: 'SO-04', paperId: 'SO-2024-WZR', subjectId: 'social', chapter: 3, topic: 'التربية الوطنية — المواطنة',
    section: 'التربية الوطنية', qType: 'def', marks: 5, origin: 'derivative', year: 2024, round: 'تدريبي',
    prompt: 'عرّف المواطنة.',
    answer: 'هي انتماء الإنسان إلى وطنه الذي يعيش فيه ويحمل جنسيته والتمتع بالحقوق والالتزام بالواجبات تجاه الوطن.',
    keywords: ['انتماء', 'وطن', 'حقوق', 'واجبات'],
    explanation: 'تعريف أساسي في الباب الثالث (التربية الوطنية).'
  },
  {
    id: 'SO-05', paperId: 'SO-2025-TMH', subjectId: 'social', chapter: 1, topic: 'خريطة العراق',
    section: 'رسم الخريطة والمواقع', qType: 'map', marks: 10, origin: 'official', year: 2025, round: 'تمهيدي',
    prompt: 'على خريطة العراق، عيّن الحدود الأربعة والمواقع الآتية: (نهر دجلة، نهر الفرات، شط العرب، هضبة الجزيرة / سد الموصل).',
    mapPoints: ['شمالاً: تركيا', 'شرقاً: إيران', 'جنوباً: الكويت والخليج العربي', 'غرباً: سوريا والأردن والسعودية', 'نهرا دجلة والفرات وشط العرب'],
    answer: 'تُحدّد الحدود الأربعة بدقة (تركيا شمالاً، إيران شرقاً، الكويت والخليج جنوباً، سوريا والأردن والسعودية غرباً) مع مجرى دجلة والفرات والتقائهما في شط العرب.',
    explanation: 'سؤال خريطة العراق سؤال ثابت في كل ورقة اجتماعيات (20 درجة أو 10 للفرع).'
  }
];
