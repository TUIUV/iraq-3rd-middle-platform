/**
 * سجل الـ 24 ورقة امتحانية (8 مواد × 3 سنوات: 2023، 2024، 2025)
 * يوثّق المصدر والسنة والنوع وحالة التغطية بكل شفافية دون اختلاق أي أوراق وهمية.
 */
export const EXAM_PAPERS = [
  // 1. التربية الإسلامية (3 أوراق)
  {
    id: 'IS-2023-TMH', subjectId: 'islamic', year: 2023, examType: 'tmh', round: 'تمهيدي',
    source: 'أرشيف الأسئلة الوزارية والتمهيدية المنقول (التربية الإسلامية — تمهيدي 2023)',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تحتوي على أسئلة موثقة من الورقة الرسمية مع أسئلة تدريبية مكملة وفق النمط الوزاري.'
  },
  {
    id: 'IS-2024-WZR', subjectId: 'islamic', year: 2024, examType: 'wzr', round: 'دور أول',
    source: 'ورقة التربية الإسلامية واللغة العربية المدمجة — دور أول 2024 (مقتطفات منقولة)',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'أسئلة منقولة موثقة من الجزء الإسلامي للورقة المدمجة.'
  },
  {
    id: 'IS-2025-TMH', subjectId: 'islamic', year: 2025, examType: 'tmh', round: 'تمهيدي',
    source: 'ورقة التربية الإسلامية واللغة العربية المدمجة — تمهيدي 2025 (الأرشيف المرجعي)',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم الأسئلة الموثقة من الورقة المدمجة (تمهيدي 2025).'
  },

  // 2. اللغة العربية (3 أوراق)
  {
    id: 'AR-2023-WZR', subjectId: 'arabic', year: 2023, examType: 'wzr', round: 'دور أول',
    source: 'ورقة اللغة العربية الوزارية — دور أول 2023 (نصوص القواعد والأدب الموثقة)',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تحتوي على أسئلة قواعد وأدب وإملاء موثقة + موضوعات إنشاء بالنمط الرسمي.'
  },
  {
    id: 'AR-2024-WZR', subjectId: 'arabic', year: 2024, examType: 'wzr', round: 'دور أول',
    source: 'ورقة الإسلامية والعربية المدمجة — دور أول 2024',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم أسئلة القواعد والأدب والإنشاء الموثقة من الدور الأول 2024.'
  },
  {
    id: 'AR-2025-TMH', subjectId: 'arabic', year: 2025, examType: 'tmh', round: 'تمهيدي',
    source: 'ورقة الإسلامية والعربية المدمجة — تمهيدي 2025',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'مقتطفات موثقة من تمهيدي 2025 + تدريبات مشتقة وفق توزيع الدرجات.'
  },

  // 3. اللغة الإنجليزية (3 أوراق)
  {
    id: 'EN-2023-TMH', subjectId: 'english', year: 2023, examType: 'tmh', round: 'تمهيدي',
    source: 'أرشيف اللغة الإنجليزية — تمهيدي 2023 (ملحق المنهج العراقي)',
    coverageStatus: 'scan_archive_gap_noted',
    coverageNote: 'الورقة الرسمية لعام 2023 متاحة كصورة ممسوحة في الأرشيف الخارجي؛ الأسئلة المعروضة هنا مشتقة بدقة من كتاب الطالب والنمط الوزاري دون ادعاء أنها النص الحرفي المصوّر.'
  },
  {
    id: 'EN-2024-WZR', subjectId: 'english', year: 2024, examType: 'wzr', round: 'دور أول',
    source: 'أرشيف اللغة الإنجليزية الوزاري — دور أول 2024',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم أسئلة القطع والقواعد والتعاريف الموثقة.'
  },
  {
    id: 'EN-2025-TMH', subjectId: 'english', year: 2025, examType: 'tmh', round: 'تمهيدي',
    source: 'أرشيف اللغة الإنجليزية — تمهيدي 2025',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'أسئلة تمهيدي 2025 الموثقة (الوقت، القصة، المفردات) مع استكمال القطعة والإنشاء.'
  },

  // 4. الرياضيات (3 أوراق)
  {
    id: 'MT-2023-WZR', subjectId: 'math', year: 2023, examType: 'wzr', round: 'دور أول',
    source: 'أرشيف الرياضيات الوزاري — دور أول 2023',
    coverageStatus: 'scan_archive_gap_noted',
    coverageNote: 'الورقة الكاملة لعام 2023 متوفرة كصورة ممسوحة؛ تم بناء الأسئلة هنا وفق فصول المنهج والنمط الوزاري الرسمي.'
  },
  {
    id: 'MT-2024-WZR', subjectId: 'math', year: 2024, examType: 'wzr', round: 'دور أول',
    source: 'أرشيف الرياضيات الوزاري — دور أول 2024',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تتضمن مسائل موثقة من الدور الأول والتمهيدي 2024.'
  },
  {
    id: 'MT-2025-WZR', subjectId: 'math', year: 2025, examType: 'wzr', round: 'دور ثالث / تمهيدي',
    source: 'ورقة الرياضيات 2025 (أرشيف المنصة المرجعي)',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم أسئلة موثقة من ورقة 2025 (المتتابعات، التحليل، نقطة المنتصف، الاحتمالات).'
  },

  // 5. الأحياء (3 أوراق)
  {
    id: 'BI-2023-TMH', subjectId: 'biology', year: 2023, examType: 'tmh', round: 'تمهيدي',
    source: 'أرشيف الأحياء — تمهيدي 2023',
    coverageStatus: 'scan_archive_gap_noted',
    coverageNote: 'الورقة المصوّرة متاحة في الأرشيف الخارجي؛ الأسئلة هنا مشتقة من المنهج المعتمد والنمط التمهيدي.'
  },
  {
    id: 'BI-2024-WZR', subjectId: 'biology', year: 2024, examType: 'wzr', round: 'دور أول',
    source: 'أرشيف الأحياء الوزاري — دور أول / ثاني 2024',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم أسئلة موثقة (الجهاز الهيكلي، العضلي، المقارنات، الرسومات).'
  },
  {
    id: 'BI-2025-TMH', subjectId: 'biology', year: 2025, examType: 'tmh', round: 'تمهيدي',
    source: 'ورقة الأحياء التمهيدي 2025 (المنهج المخفف 11 فصلاً)',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم أسئلة موثقة من تمهيدي 2025 (قناة هافرس، الزغابات، الرسم).'
  },

  // 6. الكيمياء (3 أوراق)
  {
    id: 'CH-2023-WZR', subjectId: 'chemistry', year: 2023, examType: 'wzr', round: 'دور ثاني',
    source: 'أرشيف الكيمياء الوزاري — 2023',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم أسئلة تحضير الأمونيا وحامض الكبريتيك والمعادلات.'
  },
  {
    id: 'CH-2024-WZR', subjectId: 'chemistry', year: 2024, examType: 'wzr', round: 'دور أول',
    source: 'أرشيف الكيمياء الوزاري — دور أول 2024',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم مسألة الترتيب الإلكتروني الموثقة وأسئلة الزمر.'
  },
  {
    id: 'CH-2025-TMH', subjectId: 'chemistry', year: 2025, examType: 'tmh', round: 'تمهيدي',
    source: 'أرشيف الكيمياء — تمهيدي 2025',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم أسئلة أوفباو وتعليل الألمنيوم والعضوية.'
  },

  // 7. الفيزياء (3 أوراق)
  {
    id: 'PH-2023-TMH', subjectId: 'physics', year: 2023, examType: 'tmh', round: 'تمهيدي',
    source: 'أرشيف الفيزياء — تمهيدي 2023',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم أسئلة عوامل مقاومة الموصل والتعاريف.'
  },
  {
    id: 'PH-2024-WZR', subjectId: 'physics', year: 2024, examType: 'wzr', round: 'دور أول',
    source: 'أرشيف الفيزياء الوزاري — دور أول 2024',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم تعليل سيارات الوقود ومسائل التيار والمحولة.'
  },
  {
    id: 'PH-2025-TMH', subjectId: 'physics', year: 2025, examType: 'tmh', round: 'تمهيدي',
    source: 'أرشيف الفيزياء — تمهيدي 2025',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم مسألة قانون أوم ومقارنة المحولة الرافعة والخافضة.'
  },

  // 8. الاجتماعيات (3 أوراق)
  {
    id: 'SO-2023-TMH', subjectId: 'social', year: 2023, examType: 'tmh', round: 'تمهيدي',
    source: 'أرشيف الاجتماعيات — تمهيدي 2023',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم أسئلة الجغرافية والتضاريس (قمة هلكرد) والتاريخ.'
  },
  {
    id: 'SO-2024-WZR', subjectId: 'social', year: 2024, examType: 'wzr', round: 'دور أول',
    source: 'أرشيف الاجتماعيات الوزاري — دور أول 2024',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم تعريف ثورة العشرين وأسئلة الوطنية والخريطة.'
  },
  {
    id: 'SO-2025-TMH', subjectId: 'social', year: 2025, examType: 'tmh', round: 'تمهيدي',
    source: 'أرشيف الاجتماعيات — تمهيدي 2025',
    coverageStatus: 'verified_excerpt',
    coverageNote: 'تضم أسئلة الأنهار (شط العرب) والتعاريف الموثقة.'
  }
];
