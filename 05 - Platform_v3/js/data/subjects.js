/**
 * تعريف المواد الثماني للمنهج العراقي (الثالث المتوسط الخارجي)
 * مع البنية الامتحانية الحقيقية لكل مادة وروابط الكتب الرسمية.
 */
export const SUBJECTS = [
  {
    id: 'islamic',
    name: 'التربية الإسلامية',
    shortName: 'الإسلامية',
    color: '#0f766e',
    mergedWith: 'arabic',
    durationMin: 60, // عند الامتحان منفرداً (وفي المدمج 180 دقيقة للورقة الكاملة)
    bookUrl: 'https://drive.google.com/file/d/1PlARYg-UIsUMXSSAzNDppvXQQ5jD6Ojj/preview',
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1PlARYg-UIsUMXSSAzNDppvXQQ5jD6Ojj',
    chapters: [
      'أحكام التلاوة والوحدة الأولى',
      'الوحدة الثانية',
      'الوحدة الثالثة',
      'الوحدة الرابعة',
      'الوحدة الخامسة'
    ],
    examNature: 'تبدأ بالآيات القرآنية الحفظ وأحكام التلاوة، تليها الأحاديث النبوية الشريفة بنصها الحرفي، ثم معاني المفردات وأسئلة المناقشات والتهذيب.',
    pattern: {
      tmh: {
        totalMarks: 25,
        note: 'في الورقة المدمجة مع العربية: 25 درجة للتربية الإسلامية',
        sections: [
          { name: 'أحكام التلاوة والقرآن الكريم (الحفظ)', marks: 10 },
          { name: 'الحديث النبوي الشريف', marks: 5 },
          { name: 'معاني المفردات القرآنية والحديثية', marks: 5 },
          { name: 'التهذيب والأبحاث ونقاط المناقشات', marks: 5 }
        ]
      },
      wzr: {
        totalMarks: 25,
        note: 'الورقة الوزارية المدمجة: 25 درجة إسلامية + 75 درجة عربية = 100',
        sections: [
          { name: 'القرآن الكريم وأحكام التلاوة', marks: 10 },
          { name: 'الأحاديث النبوية الشريفة', marks: 5 },
          { name: 'معاني المفردات', marks: 5 },
          { name: 'الدروس والمناقشات', marks: 5 }
        ]
      }
    }
  },
  {
    id: 'arabic',
    name: 'اللغة العربية',
    shortName: 'العربية',
    color: '#b45309',
    mergedWith: 'islamic',
    durationMin: 120,
    bookUrl: 'https://drive.google.com/file/d/1lS_3PNIDHB1IU5Gfn-poQSrtgBz5-R5K/preview',
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1lS_3PNIDHB1IU5Gfn-poQSrtgBz5-R5K',
    bookUrl2: 'https://drive.google.com/file/d/1FYDfDGs9HEx-MSKbxZSWueLaFbbJh5XY/preview',
    downloadUrl2: 'https://drive.google.com/uc?export=download&id=1FYDfDGs9HEx-MSKbxZSWueLaFbbJh5XY',
    chapters: [
      'الميزان الصرفي وأبواب الثلاثي',
      'المصادر',
      'اسم الفاعل وصيغ المبالغة',
      'الصفة المشبهة واسم المفعول',
      'اسم التفضيل واسم الآلة',
      'أدوات الشرط والعدد',
      'النعت والعطف والتوكيد',
      'الأدب الحديث والشعراء',
      'الإملاء وعلامات الترقيم والإنشاء'
    ],
    examNature: 'تتكوّن من أربعة فروع متميزة: القواعد والصرف (الميزان والمشتقات)، الأدب والنصوص والشعراء، الإملاء، والإنشاء (موضوعان يُختار أحدهما).',
    pattern: {
      tmh: {
        totalMarks: 75,
        note: '75 درجة ضمن الورقة المدمجة مع الإسلامية (ترك فرع في الإنشاء)',
        sections: [
          { name: 'القواعد والصرف', marks: 35 },
          { name: 'الأدب والنصوص', marks: 20 },
          { name: 'الإملاء وعلامات الترقيم', marks: 10 },
          { name: 'الإنشاء (يُختار موضوع واحد)', marks: 10 }
        ]
      },
      wzr: {
        totalMarks: 75,
        note: '75 درجة ضمن الورقة الوزارية المدمجة',
        sections: [
          { name: 'القواعد والصرف', marks: 35 },
          { name: 'الأدب والنصوص', marks: 20 },
          { name: 'الإملاء', marks: 10 },
          { name: 'الإنشاء', marks: 10 }
        ]
      }
    }
  },
  {
    id: 'english',
    name: 'اللغة الإنجليزية',
    shortName: 'الإنجليزية',
    color: '#1d4ed8',
    durationMin: 180,
    ltr: true,
    bookUrl: 'https://drive.google.com/file/d/1fAiLoY5K34ZYXIswZt--segU7Bcov3WL/preview',
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1fAiLoY5K34ZYXIswZt--segU7Bcov3WL',
    chapters: [
      'Unit 1: Describing People & Cars',
      'Unit 2: Spare Time & Invitations',
      'Unit 3: Our World & Animals',
      'Unit 4: Review & Writing',
      'Unit 5: Media & Past Tenses',
      'Unit 6: Jobs & Relative Pronouns',
      'Unit 7: Countries & Passive',
      'Unit 8: Review & Literature'
    ],
    examNature: 'تُعرض وتُحل بالاتجاه الإنجليزي (LTR) وتشمل: قطعة الفهم والاستيعاب (Q1)، القواعد والوظائف (Q2)، المفردات والتعاريف (Q3)، القصص والإملاء والتنقيط (Q4)، والإنشاء (Q5).',
    pattern: {
      tmh: {
        totalMarks: 100,
        note: '6 أسئلة رئيسية مع ترك ضمني في الفروع واختيار إنشاء واحد من اثنين',
        sections: [
          { name: 'Q1: Reading Comprehension & Textbook', marks: 25 },
          { name: 'Q2: Grammar & Functions', marks: 20 },
          { name: 'Q3: Vocabulary & Definitions', marks: 20 },
          { name: 'Q4: Story Time & Spelling/Punctuation', marks: 20 },
          { name: 'Q5: Writing (Choose 1 of 2)', marks: 15 }
        ]
      },
      wzr: {
        totalMarks: 100,
        note: 'Q2 يشمل (Do as required) و (Choose the correct)',
        sections: [
          { name: 'Q1: Reading & Textbook', marks: 25 },
          { name: 'Q2: Grammar & Functions', marks: 20 },
          { name: 'Q3: Vocabulary & Matching', marks: 20 },
          { name: 'Q4: Story Time & Spelling', marks: 20 },
          { name: 'Q5: Writing', marks: 15 }
        ]
      }
    }
  },
  {
    id: 'math',
    name: 'الرياضيات',
    shortName: 'الرياضيات',
    color: '#6d28d9',
    durationMin: 180,
    bookUrl: 'https://drive.google.com/file/d/1qbVd-4KXvagqPDBGKvb5LHgt6toJgv6b/preview',
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1qbVd-4KXvagqPDBGKvb5LHgt6toJgv6b',
    chapters: [
      'العلاقات والمتباينات في الأعداد الحقيقية',
      'المقادير الجبرية والتحليل',
      'المعادلات',
      'الهندسة الإحداثية',
      'الهندسة والقياس',
      'الإحصاء والاحتمالات'
    ],
    examNature: 'تعتمد على المسائل الحسابية والبرهان والرموز الرياضية، مع توفير مساحة واضحة لخطوات الحل والناتج النهائي.',
    pattern: {
      tmh: {
        totalMarks: 100,
        note: '6 أسئلة يُجاب عن 5 (لكل سؤال 20 درجة عبر فرعين)',
        sections: [
          { name: 'الفصل الأول والثاني (المتتابعات والتحليل)', marks: 40 },
          { name: 'الفصل الثالث والرابع (المعادلات والميل)', marks: 35 },
          { name: 'الفصل الخامس والسادس (الهندسة والاحتمالات)', marks: 25 }
        ]
      },
      wzr: {
        totalMarks: 100,
        note: 'يتضمن سؤال الاختيار من متعدد وسؤال الهندسة الإحداثية',
        sections: [
          { name: 'الجبر والمتباينات', marks: 35 },
          { name: 'المعادلات والهندسة الإحداثية', marks: 35 },
          { name: 'الهندسة والاحتمالات', marks: 30 }
        ]
      }
    }
  },
  {
    id: 'biology',
    name: 'الأحياء',
    shortName: 'الأحياء',
    color: '#15803d',
    durationMin: 180,
    bookUrl: 'https://drive.google.com/file/d/1ysKoVZsHRRXPiI1l9vuOsoA-bGXGS_Jn/preview',
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1ysKoVZsHRRXPiI1l9vuOsoA-bGXGS_Jn',
    chapters: [
      'الجهاز الهيكلي',
      'الجهاز العضلي',
      'الجهاز الهضمي',
      'جهاز الدوران',
      'الجهاز التنفسي',
      'الإخراج',
      'الجهاز التناسلي',
      'الجهاز العصبي',
      'أعضاء الحس',
      'الإفراز',
      'المناعة'
    ],
    examNature: 'تجمع بين التعاريف والتعاليل والمقارنات والوظائف والتراكيب، وتتميز بوجود سؤال الرسم العلمي مع التأشير على الأجزاء.',
    pattern: {
      tmh: {
        totalMarks: 100,
        note: 'ترك سؤال واحد من 6 أسئلة — تركيز على الفصول الخمسة الأولى والرسومات',
        sections: [
          { name: 'التعاريف والتعاليل والوظائف', marks: 45 },
          { name: 'المقارنات والتعداد والفراغات', marks: 35 },
          { name: 'الرسومات العلمية والتأشير', marks: 20 }
        ]
      },
      wzr: {
        totalMarks: 100,
        note: 'سؤال الرسم والتأشير أساسي (مقطع في العظم / الزغابة / الخلية العصبية)',
        sections: [
          { name: 'التعاريف والمصطلحات', marks: 40 },
          { name: 'الوظائف والمقارنات', marks: 40 },
          { name: 'الرسومات والتعاليل', marks: 20 }
        ]
      }
    }
  },
  {
    id: 'chemistry',
    name: 'الكيمياء',
    shortName: 'الكيمياء',
    color: '#0369a1',
    durationMin: 180,
    bookUrl: 'https://drive.google.com/file/d/1vXtmz2ide5OYw9SaPWlTD9uoY5XrGev_/preview',
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1vXtmz2ide5OYw9SaPWlTD9uoY5XrGev_',
    chapters: [
      'التركيب الذري للمادة',
      'الزمرتان الأولى والثانية',
      'الزمرة الثالثة',
      'المحاليل والتعبير عن التركيز',
      'الزمرة الرابعة',
      'مدخل في الكيمياء العضوية',
      'الزمرة الخامسة',
      'الزمرة السادسة',
      'الزمرة السابعة'
    ],
    examNature: 'تركّز على المعادلات الكيميائية الموزونة، مسائل الترتيب الإلكتروني والتركيز، التحاضير المختبرية والصناعية، والتعاليل والمقارنات.',
    pattern: {
      tmh: {
        totalMarks: 100,
        note: 'مسألة ثابتة من الفصل الأول (الترتيب الإلكتروني) ومسألة تركيز من الفصل الرابع',
        sections: [
          { name: 'مسائل الفصل الأول والرابع', marks: 25 },
          { name: 'المعادلات الكيميائية والتحاضير', marks: 35 },
          { name: 'التعاريف والتعاليل والمقارنات', marks: 40 }
        ]
      },
      wzr: {
        totalMarks: 100,
        note: '6 أسئلة يُجاب عن 5، لكل سؤال 20 درجة',
        sections: [
          { name: 'المسائل والترتيب الإلكتروني', marks: 25 },
          { name: 'المعادلات والكشوفات', marks: 35 },
          { name: 'الشرحيات والمقارنات', marks: 40 }
        ]
      }
    }
  },
  {
    id: 'physics',
    name: 'الفيزياء',
    shortName: 'الفيزياء',
    color: '#4338ca',
    durationMin: 180,
    bookUrl: 'https://drive.google.com/file/d/1PyplRUAV3wArCjmfjQHU-Gw2loXRUBGj/preview',
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1PyplRUAV3wArCjmfjQHU-Gw2loXRUBGj',
    chapters: [
      'الكهربائية الساكنة',
      'المغناطيسية',
      'التيار الكهربائي',
      'البطارية والقوة الدافعة الكهربائية',
      'الطاقة والقدرة الكهربائية',
      'الكهربائية والمغناطيسية',
      'المحولة الكهربائية',
      'تكنولوجيا مصادر الطاقة',
      'فيزياء الجو وتقنية الاتصالات'
    ],
    examNature: 'توازن بين المسائل الحسابية (القانون والتعويض والوحدة) من فصول (1، 3، 5، 7)، والأنشطة/التجارب، والتعاليل والتعاريف.',
    pattern: {
      tmh: {
        totalMarks: 100,
        note: 'المسائل الحسابية (30-35 درجة) + الأنشطة (15) + الشرحيات والتعاريف',
        sections: [
          { name: 'المسائل الحسابية والقوانين', marks: 35 },
          { name: 'الأنشطة والتجارب', marks: 15 },
          { name: 'التعاريف والتعاليل والمقارنات', marks: 50 }
        ]
      },
      wzr: {
        totalMarks: 100,
        note: 'الإجابة عن 5 أسئلة من 6، سؤال الاختيارات ثابت',
        sections: [
          { name: 'المسائل الحسابية', marks: 35 },
          { name: 'الاختيارات والصح والخطأ', marks: 20 },
          { name: 'الشرحيات والتعاليل', marks: 45 }
        ]
      }
    }
  },
  {
    id: 'social',
    name: 'الاجتماعيات',
    shortName: 'الاجتماعيات',
    color: '#c2410c',
    durationMin: 180,
    bookUrl: 'https://drive.google.com/file/d/1LeZ_N46AAFJ1DuKCjzuikmnVZyJlaZ9M/preview',
    downloadUrl: 'https://drive.google.com/uc?export=download&id=1LeZ_N46AAFJ1DuKCjzuikmnVZyJlaZ9M',
    chapters: [
      'الجغرافية الطبيعية والبشرية للعراق',
      'التاريخ الحديث والمعاصر للعراق',
      'التربية الوطنية'
    ],
    examNature: 'تضم الجغرافية والتاريخ والتربية الوطنية، وتشمل التعاريف والتعاليل والتعدادات والتواريخ وسؤال خريطة العراق.',
    pattern: {
      tmh: {
        totalMarks: 100,
        note: 'الإجابة عن 5 أسئلة من 6، لكل سؤال 20 درجة (رسم الخريطة ثابت)',
        sections: [
          { name: 'الجغرافية والخريطة', marks: 45 },
          { name: 'التاريخ الحديث والمعاصر', marks: 40 },
          { name: 'التربية الوطنية', marks: 15 }
        ]
      },
      wzr: {
        totalMarks: 100,
        note: 'تعاريف + تعاليل + صح/خطأ + فراغات + خريطة العراق',
        sections: [
          { name: 'الجغرافية', marks: 45 },
          { name: 'التاريخ', marks: 40 },
          { name: 'التربية الوطنية', marks: 15 }
        ]
      }
    }
  }
];

export const SUBJECT_MAP = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));
