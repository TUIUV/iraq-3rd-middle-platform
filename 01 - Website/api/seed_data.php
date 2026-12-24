<?php
/**
 * البيانات التأسيسية الأصيلة لمنصة طلاب الثالث المتوسط الخارجي في العراق
 * تحافظ على جميع روابط الكتب الدراسية السبعة (8 كتب مع الجزء الثاني للعربي) وأنماط الامتحانات الحقيقية.
 */

function seed_platform_database(PDO $pdo): void
{
    $pdo->beginTransaction();
    try {
        // 1. المستخدمون الافتراضيون (المالك + مشرف)
        $insUser = $pdo->prepare(
            "INSERT INTO users (username, email, password_hash, full_name, role, permissions_json, bio, notification_prefs_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        );
        $defaultPrefs = json_encode(['malzama' => true, 'book' => true, 'exam' => true, 'announcement' => true, 'reminder' => true], JSON_UNESCAPED_UNICODE);
        $ownerPerms = json_encode(['all' => true], JSON_UNESCAPED_UNICODE);
        $modPerms = json_encode(['manage_chat' => true, 'delete_messages' => true, 'review_reports' => true, 'help_students' => true], JSON_UNESCAPED_UNICODE);

        $insUser->execute([
            DEFAULT_OWNER_USERNAME,
            DEFAULT_OWNER_EMAIL,
            password_hash(DEFAULT_OWNER_PASS, PASSWORD_BCRYPT),
            'إدارة المنصة (المالك)',
            'owner',
            $ownerPerms,
            'مالك ومشرف عام منصة طلاب الثالث المتوسط الخارجي في العراق',
            $defaultPrefs
        ]);
        $ownerId = (int)$pdo->lastInsertId();

        $insUser->execute([
            'mod_ali',
            'mod@iraq3edu.local',
            password_hash('Mod@2027!', PASSWORD_BCRYPT),
            'أ. علي العراقي (مشرف)',
            'moderator',
            $modPerms,
            'مشرف الدردشة الطلابية ومساعدة الطلبة',
            $defaultPrefs
        ]);

        // 2. المواد الدراسية والكتب (المنهج العراقي الرسمي — نفس الروابط المعتمدة في المشروع القديم)
        $subjects = [
            [
                'id' => 'islamic',
                'name' => 'التربية الإسلامية',
                'subtitle' => '5 وحدات دراسية + أحكام التلاوة',
                'edition_year' => '2025-2026',
                'cover_color' => '#0F766E',
                'book_url' => 'https://drive.google.com/file/d/1PlARYg-UIsUMXSSAzNDppvXQQ5jD6Ojj/preview',
                'download_url' => 'https://drive.google.com/uc?export=download&id=1PlARYg-UIsUMXSSAzNDppvXQQ5jD6Ojj',
                'book_url_2' => null,
                'download_url_2' => null,
                'chapters' => ['أحكام التلاوة والوحدة الأولى', 'الوحدة الثانية', 'الوحدة الثالثة', 'الوحدة الرابعة', 'الوحدة الخامسة'],
                'sort_order' => 1,
                'pattern' => [
                    'mergedWith' => 'arabic',
                    'tmh' => [
                        'durationMin' => 180, 'total' => 41, 'answerable' => 25,
                        'skipRule' => 'في الامتحان المدمج: 25 درجة للتربية الإسلامية (الآيات 10 + الحديث 5 + المعاني 5 + الدروس 5)',
                        'sections' => [
                            ['name' => 'أحكام التلاوة والآيات الحفظ', 'marks' => 10],
                            ['name' => 'الأحاديث النبوية الشريفة', 'marks' => 5],
                            ['name' => 'معاني المفردات', 'marks' => 5],
                            ['name' => 'التهذيب والأبحاث والمناقشات', 'marks' => 5]
                        ]
                    ],
                    'wzr' => [
                        'durationMin' => 180, 'total' => 42, 'answerable' => 25,
                        'skipRule' => 'الورقة المدمجة: 25 درجة إسلامية + 75 درجة عربية = 100',
                        'sections' => [
                            ['name' => 'الآيات والأحكام', 'marks' => 10],
                            ['name' => 'الأحاديث الشريفة', 'marks' => 5],
                            ['name' => 'المعاني', 'marks' => 5],
                            ['name' => 'الدروس والمناقشات', 'marks' => 5]
                        ]
                    ]
                ]
            ],
            [
                'id' => 'arabic',
                'name' => 'اللغة العربية',
                'subtitle' => 'الجزء الأول والجزء الثاني (قواعد، أدب، إملاء)',
                'edition_year' => '2025-2026',
                'cover_color' => '#B45309',
                'book_url' => 'https://drive.google.com/file/d/1lS_3PNIDHB1IU5Gfn-poQSrtgBz5-R5K/preview',
                'download_url' => 'https://drive.google.com/uc?export=download&id=1lS_3PNIDHB1IU5Gfn-poQSrtgBz5-R5K',
                'book_url_2' => 'https://drive.google.com/file/d/1FYDfDGs9HEx-MSKbxZSWueLaFbbJh5XY/preview',
                'download_url_2' => 'https://drive.google.com/uc?export=download&id=1FYDfDGs9HEx-MSKbxZSWueLaFbbJh5XY',
                'chapters' => ['الميزان الصرفي والأبواب', 'المصادر', 'اسم الفاعل وصيغ المبالغة', 'الصفة المشبهة واسم المفعول', 'اسم التفضيل والآلة', 'أدوات الشرط والعدد', 'النعت والعطف والتوكيد', 'الأدب الحديث والشعراء', 'الإملاء وعلامات الترقيم'],
                'sort_order' => 2,
                'pattern' => [
                    'mergedWith' => 'islamic',
                    'tmh' => [
                        'durationMin' => 180, 'total' => 95, 'answerable' => 75,
                        'skipRule' => 'في الامتحان المدمج: 75 درجة للعربية (القواعد 35 + الأدب 20 + الإملاء 10 + الإنشاء 10-20)',
                        'sections' => [
                            ['name' => 'القواعد والصرف', 'marks' => 35],
                            ['name' => 'الأدب والنصوص', 'marks' => 20],
                            ['name' => 'الإملاء', 'marks' => 10],
                            ['name' => 'الإنشاء (موضوعان يُختار واحد)', 'marks' => 10]
                        ]
                    ],
                    'wzr' => [
                        'durationMin' => 180, 'total' => 95, 'answerable' => 75,
                        'skipRule' => 'الإنشاء دائماً فرعان يُجاب عن واحد فقط',
                        'sections' => [
                            ['name' => 'القواعد', 'marks' => 35],
                            ['name' => 'الأدب', 'marks' => 20],
                            ['name' => 'الإملاء', 'marks' => 10],
                            ['name' => 'الإنشاء', 'marks' => 10]
                        ]
                    ]
                ]
            ],
            [
                'id' => 'eng_sb',
                'name' => 'اللغة الإنكليزية',
                'subtitle' => 'Student Book & Activity Book (8 Units)',
                'edition_year' => '2025-2026',
                'cover_color' => '#1D4ED8',
                'book_url' => 'https://drive.google.com/file/d/1fAiLoY5K34ZYXIswZt--segU7Bcov3WL/preview',
                'download_url' => 'https://drive.google.com/uc?export=download&id=1fAiLoY5K34ZYXIswZt--segU7Bcov3WL',
                'book_url_2' => null,
                'download_url_2' => null,
                'chapters' => ['Unit 1: Describing People & Cars', 'Unit 2: Spare Time & Invitations', 'Unit 3: Our World & Animals', 'Unit 4: Review & Writing', 'Unit 5: Media & Past Tenses', 'Unit 6: Jobs & Relative Pronouns', 'Unit 7: Countries & Passive', 'Unit 8: Review & Literature'],
                'sort_order' => 3,
                'pattern' => [
                    'tmh' => [
                        'durationMin' => 180, 'total' => 130, 'answerable' => 100,
                        'skipRule' => 'Q1 Reading (25) + Q2 Grammar (20) + Q3 Vocabulary (20) + Q4 Story Time (10) + Q5 Spelling (10) + Q6 Writing (15)',
                        'sections' => [
                            ['name' => 'Reading Comprehension & Textbook', 'marks' => 25],
                            ['name' => 'Grammar & Functions', 'marks' => 20],
                            ['name' => 'Vocabulary & Definitions', 'marks' => 20],
                            ['name' => 'Story Time & Spelling', 'marks' => 20],
                            ['name' => 'Writing (1 of 2)', 'marks' => 15]
                        ]
                    ],
                    'wzr' => [
                        'durationMin' => 180, 'total' => 131, 'answerable' => 100,
                        'skipRule' => 'Do as required (choose 5) + Choose correct (5)',
                        'sections' => [
                            ['name' => 'Reading & Textbook', 'marks' => 25],
                            ['name' => 'Grammar & Functions', 'marks' => 20],
                            ['name' => 'Vocabulary & Matching', 'marks' => 20],
                            ['name' => 'Story Time & Punctuation', 'marks' => 20],
                            ['name' => 'Writing', 'marks' => 15]
                        ]
                    ]
                ]
            ],
            [
                'id' => 'math',
                'name' => 'الرياضيات',
                'subtitle' => '6 فصول دراسية (جبر، معادلات، هندسة، احتمالات)',
                'edition_year' => '2025-2026',
                'cover_color' => '#7C3AED',
                'book_url' => 'https://drive.google.com/file/d/1qbVd-4KXvagqPDBGKvb5LHgt6toJgv6b/preview',
                'download_url' => 'https://drive.google.com/uc?export=download&id=1qbVd-4KXvagqPDBGKvb5LHgt6toJgv6b',
                'book_url_2' => null,
                'download_url_2' => null,
                'chapters' => ['العلاقات والمتباينات', 'المقادير الجبرية', 'المعادلات', 'الهندسة الإحداثية', 'الهندسة والقياس', 'الإحصاء والاحتمالات'],
                'sort_order' => 4,
                'pattern' => [
                    'tmh' => [
                        'durationMin' => 180, 'total' => 145, 'answerable' => 100,
                        'skipRule' => '6 أسئلة (ترك سؤال واحد أو الإجابة على 5 أسئلة)، لكل سؤال 20 درجة عبر فرعين',
                        'sections' => [
                            ['name' => 'الفصل الأول والثاني (الجبر والمتباينات)', 'marks' => 40],
                            ['name' => 'الفصل الثالث والرابع (المعادلات والميل)', 'marks' => 35],
                            ['name' => 'الفصل الخامس والسادس (الهندسة والاحتمالات)', 'marks' => 25]
                        ]
                    ],
                    'wzr' => [
                        'durationMin' => 180, 'total' => 150, 'answerable' => 100,
                        'skipRule' => 'صعوبة متوسطة مع أسئلة اختيار من متعدد في س5',
                        'sections' => [
                            ['name' => 'الجبر والمتباينات', 'marks' => 35],
                            ['name' => 'المعادلات والهندسة الإحداثية', 'marks' => 35],
                            ['name' => 'الهندسة والاحتمالات', 'marks' => 30]
                        ]
                    ]
                ]
            ],
            [
                'id' => 'social',
                'name' => 'الاجتماعيات',
                'subtitle' => 'الجغرافية، التاريخ الحديث، التربية الوطنية',
                'edition_year' => '2025-2026',
                'cover_color' => '#C2410C',
                'book_url' => 'https://drive.google.com/file/d/1LeZ_N46AAFJ1DuKCjzuikmnVZyJlaZ9M/preview',
                'download_url' => 'https://drive.google.com/uc?export=download&id=1LeZ_N46AAFJ1DuKCjzuikmnVZyJlaZ9M',
                'book_url_2' => null,
                'download_url_2' => null,
                'chapters' => ['الجغرافية الطبيعية والبشرية للعراق', 'التاريخ الحديث والمعاصر للعراق', 'التربية الوطنية'],
                'sort_order' => 5,
                'pattern' => [
                    'tmh' => [
                        'durationMin' => 180, 'total' => 146, 'answerable' => 100,
                        'skipRule' => 'الإجابة عن 5 أسئلة من أصل 6، لكل سؤال 20 درجة (رسم الخريطة سؤال ثابت)',
                        'sections' => [
                            ['name' => 'الجغرافية', 'marks' => 45],
                            ['name' => 'التاريخ', 'marks' => 40],
                            ['name' => 'التربية الوطنية', 'marks' => 15]
                        ]
                    ],
                    'wzr' => [
                        'durationMin' => 180, 'total' => 145, 'answerable' => 100,
                        'skipRule' => 'تعاريف + تعاليل + صح/خطأ + فراغات + خريطة العراق',
                        'sections' => [
                            ['name' => 'الجغرافية', 'marks' => 45],
                            ['name' => 'التاريخ', 'marks' => 40],
                            ['name' => 'التربية الوطنية', 'marks' => 15]
                        ]
                    ]
                ]
            ],
            [
                'id' => 'bio',
                'name' => 'الأحياء',
                'subtitle' => 'جسم الإنسان وصحته (11 فصلاً)',
                'edition_year' => '2025-2026',
                'cover_color' => '#15803D',
                'book_url' => 'https://drive.google.com/file/d/1ysKoVZsHRRXPiI1l9vuOsoA-bGXGS_Jn/preview',
                'download_url' => 'https://drive.google.com/uc?export=download&id=1ysKoVZsHRRXPiI1l9vuOsoA-bGXGS_Jn',
                'book_url_2' => null,
                'download_url_2' => null,
                'chapters' => ['الجهاز الهيكلي', 'الجهاز العضلي', 'الجهاز الهضمي', 'جهاز الدوران', 'الجهاز التنفسي', 'الإخراج', 'الجهاز التناسلي', 'الجهاز العصبي', 'أعضاء الحس', 'الإفراز', 'المناعة'],
                'sort_order' => 6,
                'pattern' => [
                    'tmh' => [
                        'durationMin' => 180, 'total' => 137, 'answerable' => 100,
                        'skipRule' => 'ترك سؤال واحد من 6 أسئلة، تركيز كبير على الفصول الخمسة الأولى والرسومات',
                        'sections' => [
                            ['name' => 'التعاريف والتعاليل والوظائف', 'marks' => 45],
                            ['name' => 'المقارنات والتعداد والفراغات', 'marks' => 35],
                            ['name' => 'الرسومات والأمراض', 'marks' => 20]
                        ]
                    ],
                    'wzr' => [
                        'durationMin' => 180, 'total' => 145, 'answerable' => 100,
                        'skipRule' => 'سؤال الرسم إلزامي أو ضمن الفروع (مقطع في العظم / الزغابة / الخلية العصبية)',
                        'sections' => [
                            ['name' => 'التعاريف والمصطلحات', 'marks' => 40],
                            ['name' => 'الوظائف والمقارنات', 'marks' => 40],
                            ['name' => 'الرسومات والتعاليل', 'marks' => 20]
                        ]
                    ]
                ]
            ],
            [
                'id' => 'chem',
                'name' => 'الكيمياء',
                'subtitle' => '9 فصول دراسية (التركيب الذري، الزمر، العضوية)',
                'edition_year' => '2025-2026',
                'cover_color' => '#0369A1',
                'book_url' => 'https://drive.google.com/file/d/1vXtmz2ide5OYw9SaPWlTD9uoY5XrGev_/preview',
                'download_url' => 'https://drive.google.com/uc?export=download&id=1vXtmz2ide5OYw9SaPWlTD9uoY5XrGev_',
                'book_url_2' => null,
                'download_url_2' => null,
                'chapters' => ['التركيب الذري للمادة', 'الزمرتان الأولى والثانية', 'الزمرة الثالثة', 'المحاليل والتعبير عن التركيز', 'الزمرة الرابعة', 'مدخل في الكيمياء العضوية', 'الزمرة الخامسة', 'الزمرة السادسة', 'الزمرة السابعة'],
                'sort_order' => 7,
                'pattern' => [
                    'tmh' => [
                        'durationMin' => 180, 'total' => 140, 'answerable' => 100,
                        'skipRule' => 'مسألة ثابتة من الفصل الأول (الترتيب الإلكتروني) ومسألة تركيز من الفصل الرابع',
                        'sections' => [
                            ['name' => 'مسائل الفصل الأول والرابع', 'marks' => 25],
                            ['name' => 'المعادلات الكيميائية والتحاضير', 'marks' => 35],
                            ['name' => 'التعاريف والتعاليل والمقارنات', 'marks' => 40]
                        ]
                    ],
                    'wzr' => [
                        'durationMin' => 180, 'total' => 145, 'answerable' => 100,
                        'skipRule' => '6 أسئلة يُجاب عن 5، لكل سؤال 20 درجة',
                        'sections' => [
                            ['name' => 'المسائل والترتيب الإلكتروني', 'marks' => 25],
                            ['name' => 'المعادلات والكشوفات', 'marks' => 35],
                            ['name' => 'الشرحيات والمقارنات', 'marks' => 40]
                        ]
                    ]
                ]
            ],
            [
                'id' => 'phys',
                'name' => 'الفيزياء',
                'subtitle' => '9 فصول دراسية (الكهربائية، المغناطيسية، المحولة)',
                'edition_year' => '2025-2026',
                'cover_color' => '#4338CA',
                'book_url' => 'https://drive.google.com/file/d/1PyplRUAV3wArCjmfjQHU-Gw2loXRUBGj/preview',
                'download_url' => 'https://drive.google.com/uc?export=download&id=1PyplRUAV3wArCjmfjQHU-Gw2loXRUBGj',
                'book_url_2' => null,
                'download_url_2' => null,
                'chapters' => ['الكهربائية الساكنة', 'المغناطيسية', 'التيار الكهربائي', 'البطارية والقوة الدافعة', 'الطاقة والقدرة الكهربائية', 'الكهربائية والمغناطيسية', 'المحولة الكهربائية', 'تكنولوجيا مصادر الطاقة', 'فيزياء الجو والاتصالات'],
                'sort_order' => 8,
                'pattern' => [
                    'tmh' => [
                        'durationMin' => 180, 'total' => 143, 'answerable' => 100,
                        'skipRule' => 'المسائل الحسابية (30-38 درجة) من فصول (1، 3، 5، 7) + الشرحيات والنشاط',
                        'sections' => [
                            ['name' => 'المسائل الحسابية والقوانين', 'marks' => 35],
                            ['name' => 'الأنشطة والتجارب', 'marks' => 15],
                            ['name' => 'التعاريف والتعاليل والمقارنات', 'marks' => 50]
                        ]
                    ],
                    'wzr' => [
                        'durationMin' => 180, 'total' => 145, 'answerable' => 100,
                        'skipRule' => 'الإجابة عن 5 أسئلة من 6، سؤال الاختيارات ثابت في س1 أو س2',
                        'sections' => [
                            ['name' => 'المسائل الحسابية', 'marks' => 35],
                            ['name' => 'الاختيارات والصح والخطأ', 'marks' => 20],
                            ['name' => 'الشرحيات والتعاليل', 'marks' => 45]
                        ]
                    ]
                ]
            ]
        ];

        $insSub = $pdo->prepare(
            "INSERT INTO subjects (id, name, subtitle, edition_year, cover_color, book_url, download_url, book_url_2, download_url_2, chapters_json, exam_pattern_json, sort_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        );
        foreach ($subjects as $s) {
            $insSub->execute([
                $s['id'], $s['name'], $s['subtitle'], $s['edition_year'], $s['cover_color'],
                $s['book_url'], $s['download_url'], $s['book_url_2'], $s['download_url_2'],
                json_encode($s['chapters'], JSON_UNESCAPED_UNICODE),
                json_encode($s['pattern'], JSON_UNESCAPED_UNICODE),
                $s['sort_order']
            ]);
        }

        // 3. بنك الأسئلة المركزي (أسئلة رسمية موثقة + أسئلة تدريبية بالنمط الوزاري + أسئلة المشروع القديم)
        $questions = get_authentic_seed_questions();
        $legacyFile = __DIR__ . '/legacy_questions.php';
        if (is_file($legacyFile)) {
            $legacyQs = require $legacyFile;
            if (is_array($legacyQs)) {
                $seenPrompts = [];
                foreach ($questions as $q) {
                    $seenPrompts[mb_strtolower(trim($q['prompt']), 'UTF-8')] = true;
                }
                foreach ($legacyQs as $lq) {
                    $k = mb_strtolower(trim((string)($lq['prompt'] ?? '')), 'UTF-8');
                    if ($k !== '' && !isset($seenPrompts[$k])) {
                        $seenPrompts[$k] = true;
                        $questions[] = $lq;
                    }
                }
            }
        }
        $insQ = $pdo->prepare(
            "INSERT INTO questions (legacy_id, subject_id, chapter, topic, section, q_type, difficulty, prompt, options_json, correct_answer, explanation, keywords_json, marks, source_type, exam_type, year, round_label, is_approved, is_important, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)"
        );
        foreach ($questions as $idx => $q) {
            $insQ->execute([
                $q['legacy_id'] ?? ('Q-' . ($idx + 1)),
                $q['subject_id'],
                $q['chapter'] ?? 1,
                $q['topic'] ?? '',
                $q['section'] ?? '',
                $q['q_type'] ?? 'mcq',
                $q['difficulty'] ?? 'medium',
                $q['prompt'],
                isset($q['options']) ? json_encode($q['options'], JSON_UNESCAPED_UNICODE) : null,
                $q['correct_answer'],
                $q['explanation'] ?? '',
                json_encode($q['keywords'] ?? [], JSON_UNESCAPED_UNICODE),
                $q['marks'] ?? 5,
                $q['source_type'] ?? 'official',
                $q['exam_type'] ?? 'both',
                $q['year'] ?? null,
                $q['round_label'] ?? null,
                $q['is_important'] ?? 1,
                $ownerId
            ]);
        }

        // 4. إعدادات المنصة (تاريخ الامتحان الخارجي 10 فبراير 2027 قابل للتعديل من لوحة المالك)
        $settings = [
            'platform_name' => 'منصة طلاب الثالث المتوسط الخارجي',
            'platform_tagline' => 'بوابتك المتكاملة للنجاح في الامتحان التمهيدي والوزاري العراقي',
            'exam_date' => '2027-02-10T08:00:00+03:00',
            'exam_date_label' => 'الامتحانات الخارجية التمهيدية — 10 شباط 2027',
            'welcome_message' => 'أهلاً بك يا بطل في رحلتك نحو النجاح! نظّم وقتك، تدرّب على النمط الوزاري الحقيقي، وتابع تقدمك خطوة بخطوة.',
            'chat_spam_cooldown' => '3',
            'allow_registration' => '1'
        ];
        $insSet = $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)");
        foreach ($settings as $k => $v) {
            $insSet->execute([$k, $v]);
        }

        // 5. النصائح الدراسية
        $tips = [
            ['الامتحان الوزاري', 'استراتيجية الترك الذكية في الورقة الامتحانية', 'اقرأ الأسئلة الستة بهدوء خلال أول 5 دقائق قبل البدء بالكتابة. حدد السؤال الأصعب لتركه بالكامل (ترك سؤال واحد من 6)، واستفد من ترك الفرع داخل كل سؤال لضمان أعلى درجة ممكنة.'],
            ['تنظيم الوقت', 'توزيع الوقت المثالي لطلاب الخارجي', 'خصص 25 دقيقة لكل سؤال من الأسئلة الخمسة المطلوبة (المجموع ساعتان و5 دقائق)، ليتبقى لديك وقت كافٍ للمراجعة والتأكد من عدم نسيان أي فرع أو رسم.'],
            ['الدمج الوزاري', 'كيف تتعامل مع ورقة الإسلامية والعربي المدمجة؟', 'ابدأ بفرع التربية الإسلامية (25 درجة) لأنه أسرع في الحل ومضمون الدرجة إذا حفظت الآيات والأحاديث حرفياً، ثم انتقل بهدوء لقواعد اللغة العربية والأدب والإنشاء (75 درجة).'],
            ['التمهيدي', 'أهمية الفصول الأولى في الامتحان التمهيدي', 'في مواد العلوم (الأحياء، الكيمياء، الفيزياء) تتركز نسبة كبيرة من درجات التمهيدي في الفصول الأربعة الأولى؛ أتقنها أولاً لتضمن التأهل للوزاري ثم أكمل بقية الفصول.']
        ];
        $insTip = $pdo->prepare("INSERT INTO tips (category, title, body) VALUES (?, ?, ?)");
        foreach ($tips as $t) {
            $insTip->execute($t);
        }

        // 6. إعلانات الإدارة
        $pdo->prepare("INSERT INTO announcements (title, body, priority, is_active, created_by) VALUES (?, ?, ?, 1, ?)")
            ->execute([
                'إطلاق الإصدار الشامل الجديد للمنصة',
                'تم تحديث قسم امتحني ليدعم الامتحان المدمج (الإسلامية + العربية) والتمييز بين الأسئلة الوزارية الرسمية والأسئلة التدريبية، مع إضافة مكتبة الملازم والملخصات والدردشة الطلابية.',
                'important',
                $ownerId
            ]);
        $pdo->prepare("INSERT INTO announcements (title, body, priority, is_active, created_by) VALUES (?, ?, ?, 1, ?)")
            ->execute([
                'تنبيه موعد الامتحانات الخارجية 2027',
                'تم ضبط العداد التنازلي الرسمي على موعد 10 فبراير 2027. استثمر كل يوم في حل نموذج وزاري واحد على الأقل.',
                'urgent',
                $ownerId
            ]);

        // 7. أوامر البوت التلقائي في الدردشة
        $botCmds = [
            ['/اوامر', 'قائمة الأوامر', "مرحباً بكم في بوت منصة الثالث المتوسط الخارجي!\nالأوامر المتاحة:\n• /موعد — عرض موعد الامتحانات والعداد التنازلي\n• /امتحان — إرشادات قسم امتحني والدمج\n• /كتب — رابط سريع للكتب المنهجية السبعة\n• /ملازم — الوصول للملازم والملخصات\n• /نصيحة — نصيحة دراسية سريعة"],
            ['/موعد', 'موعد الامتحانات', 'موعد الامتحانات الخارجية التمهيدية المحدد حالياً هو 10 فبراير 2027. تابع العداد التنازلي في الصفحة الرئيسية واستثمر وقتك بالمراجعة اليومية.'],
            ['/امتحان', 'دليل قسم امتحني', 'في قسم (امتحني) يمكنك اختيار الامتحان المدمج (إسلامية 25 + عربي 75 = 100) أو اختيار كل مادة منفردة، بنمطين: التمهيدي والوزاري التدريبي.'],
            ['/كتب', 'الكتب الدراسية', 'جميع الكتب الرسمية للمنهج العراقي (الإسلامية، العربي بجزأيه، الإنكليزي، الرياضيات، الاجتماعيات، الأحياء، الكيمياء، الفيزياء) متوفرة في قسم الكتب للمعاينة والتحميل المباشر.'],
            ['/ملازم', 'الملازم والملخصات', 'تصفح قسم الملازم والملخصات للحصول على أحدث ملازم الأساتذة وملخصات الفصول بصيغة PDF.'],
            ['/نصيحة', 'نصيحة دراسية', 'نصيحة اليوم: لا تدرس بشكل عشوائي! ابدأ بحل الأسئلة الوزارية لكل فصل بعد قراءته مباشرة، وراجع أخطاءك في سجل الإحصائيات بملفك الشخصي.']
        ];
        $insBot = $pdo->prepare("INSERT INTO bot_commands (command_trigger, title, response_text, is_active) VALUES (?, ?, ?, 1)");
        foreach ($botCmds as $bc) {
            $insBot->execute($bc);
        }

        // 8. رسالة ترحيبية مثبتة من البوت في الدردشة
        $pdo->prepare("INSERT INTO chat_messages (user_id, is_bot, content, is_pinned) VALUES (NULL, 1, ?, 1)")
            ->execute(["أهلاً بكم في الدردشة الطلابية لطلبة الثالث المتوسط الخارجي 🇮🇶\nالتزموا بالاحترام المتبادل ومساعدة زملائكم. اكتب /اوامر للتعرف على خدمات البوت التلقائي."]);

        // 9. إشعار ترحيبي عام
        $pdo->prepare("INSERT INTO notifications (user_id, type, title, body, link_section) VALUES (NULL, 'announcement', ?, ?, 'exams')")
            ->execute([
                'مرحباً بكم في المنصة المحدثة',
                'يمكنكم الآن خوض الامتحان المدمج (الإسلامية والعربية) والاطلاع على سجل درجاتكم وتقارير الأداء في الملف الشخصي.'
            ]);

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}

function get_authentic_seed_questions(): array
{
    return [
        // ==================== التربية الإسلامية ====================
        [
            'legacy_id' => 'IS-OF-2025-1', 'subject_id' => 'islamic', 'chapter' => 1, 'topic' => 'أحكام التلاوة — المد المتصل', 'section' => 'أحكام التلاوة',
            'q_type' => 'mcq', 'difficulty' => 'easy',
            'prompt' => 'ما حكم المد في كلمة (السَّمَاءُ) وكم مقدار مده؟',
            'options' => ['مد متصل واجب يُمد بمقدار 4 أو 5 حركات', 'مد منفصل جائز يُمد حركتين', 'مد بدل يُمد حركتين فقط', 'مد طبيعي لا يزيد عن حركتين'],
            'correct_answer' => 'مد متصل واجب يُمد بمقدار 4 أو 5 حركات',
            'explanation' => 'اجتمع حرف المد (الألف) والهمزة في كلمة واحدة (السماء) لذا فهو مد متصل واجب يمد 4-5 حركات.',
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'both', 'year' => 2025, 'round_label' => 'تمهيدي'
        ],
        [
            'legacy_id' => 'IS-OF-2024-2', 'subject_id' => 'islamic', 'chapter' => 1, 'topic' => 'أحكام التلاوة — المد المنفصل', 'section' => 'أحكام التلاوة',
            'q_type' => 'tf', 'difficulty' => 'easy',
            'prompt' => 'يقع المد المنفصل عندما يأتي حرف المد في آخر الكلمة الأولى والهمزة في أول الكلمة الثانية.',
            'options' => ['صح', 'خطأ'],
            'correct_answer' => 'صح',
            'explanation' => 'نعم، مثل (إِنَّا أَعْطَيْنَاكَ) وحكمه جائز يمد 4 أو 5 حركات.',
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2024, 'round_label' => 'دور أول'
        ],
        [
            'legacy_id' => 'IS-OF-2025-3', 'subject_id' => 'islamic', 'chapter' => 1, 'topic' => 'سورة الحشر — الآيات الحفظ', 'section' => 'القرآن الكريم',
            'q_type' => 'blank', 'difficulty' => 'medium',
            'prompt' => 'أكمل الآية الكريمة من سورة الحشر: (لَوْ أَنزَلْنَا هَٰذَا الْقُرْآنَ عَلَىٰ جَبَلٍ لَّرَأَيْتَهُ خَاشِعًا مُّتَصَدِّعًا مِّنْ ......)',
            'correct_answer' => 'خشية الله',
            'explanation' => 'نص الآية 21 من سورة الحشر: (مِّنْ خَشْيَةِ اللَّهِ ۚ وَتِلْكَ الْأَمْثَالُ نَضْرِبُهَا لِلنَّاسِ لَعَلَّهُمْ يَتَفَكَّرُونَ).',
            'keywords' => ['خشية الله'],
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'both', 'year' => 2025, 'round_label' => 'دور أول'
        ],
        [
            'legacy_id' => 'IS-OF-2024-4', 'subject_id' => 'islamic', 'chapter' => 2, 'topic' => 'معاني المفردات القرآنية', 'section' => 'المعاني',
            'q_type' => 'mcq', 'difficulty' => 'medium',
            'prompt' => 'ما معنى كلمة (الأَثَامَ) أو (خَاشِعًا مُتَصَدِّعًا) في القرآن الكريم؟ معنى (مُتَصَدِّعًا) هو:',
            'options' => ['متشققاً من هيبة القرآن', 'مرتفعاً شامخاً', 'ساكناً لا يتحرك', 'مضيئاً بالأنوار'],
            'correct_answer' => 'متشققاً من هيبة القرآن',
            'explanation' => 'المتصدع: المتشقق من خشية الله وعظمة القرآن الكريم.',
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'tmh', 'year' => 2024, 'round_label' => 'تمهيدي'
        ],
        [
            'legacy_id' => 'IS-OF-2025-5', 'subject_id' => 'islamic', 'chapter' => 4, 'topic' => 'الحديث الشريف — بر الوالدين', 'section' => 'الأحاديث',
            'q_type' => 'def', 'difficulty' => 'medium',
            'prompt' => 'عرّف (بر الوالدين) واذكر أثره في حياة المسلم.',
            'correct_answer' => 'بر الوالدين هو الإحسان إليهما وطاعتهما في غير معصية الله والرفق بهما، وقد قرن الله طاعتهما بعبادته وهو سبب لرضا الله ودخول الجنة والبركة في الرزق والعمر.',
            'explanation' => 'من نقاط المناقشات المهمة في الوحدة الرابعة.',
            'keywords' => ['الإحسان', 'طاعتهما', 'الرفق', 'الجنة'],
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2025, 'round_label' => 'دور ثاني'
        ],
        [
            'legacy_id' => 'IS-AI-2026-6', 'subject_id' => 'islamic', 'chapter' => 3, 'topic' => 'أركان الإسلام — الزكاة والخمس', 'section' => 'الدروس',
            'q_type' => 'tf', 'difficulty' => 'easy',
            'prompt' => 'تجب الزكاة على الفقير والمحتاج لتطهير أموالهم.',
            'options' => ['صح', 'خطأ'],
            'correct_answer' => 'خطأ',
            'explanation' => 'خطأ؛ تجب الزكاة على الغني القادر الذي يبلغ ماله النصاب، وتُعطى للفقير والمحتاج.',
            'marks' => 5, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],
        [
            'legacy_id' => 'IS-AI-2026-7', 'subject_id' => 'islamic', 'chapter' => 5, 'topic' => 'التهذيب — الغيبة والنميمة', 'section' => 'الدروس',
            'q_type' => 'explain', 'difficulty' => 'medium',
            'prompt' => 'علل: حرّم الإسلام الغيبة والنميمة أشد التحريم.',
            'correct_answer' => 'لأنها تمزق وحدة المجتمع وتنشر الكراهية والعداوة وتنتهك أعراض الناس وتفسد العلاقات الأخوية.',
            'explanation' => 'سؤال تعليلي متكرر في أسئلة المناقشات.',
            'keywords' => ['وحدة المجتمع', 'الكراهية', 'أعراض الناس'],
            'marks' => 5, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],
        [
            'legacy_id' => 'IS-OF-2023-8', 'subject_id' => 'islamic', 'chapter' => 1, 'topic' => 'القلقلة', 'section' => 'أحكام التلاوة',
            'q_type' => 'blank', 'difficulty' => 'easy',
            'prompt' => 'حروف القلقلة خمسة مجموعة في عبارة ......',
            'correct_answer' => 'قطب جد',
            'explanation' => 'حروف القلقلة هي: ق، ط، ب، ج، د (قطب جد).',
            'keywords' => ['قطب جد'],
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'tmh', 'year' => 2023, 'round_label' => 'تمهيدي'
        ],

        // ==================== اللغة العربية ====================
        [
            'legacy_id' => 'AR-OF-2025-1', 'subject_id' => 'arabic', 'chapter' => 1, 'topic' => 'الميزان الصرفي', 'section' => 'القواعد',
            'q_type' => 'mcq', 'difficulty' => 'medium',
            'prompt' => 'ما الوزن الصرفي الصحيح لكلمة (قِفْ) و(اسْتَغْفِرْ) على التوالي؟',
            'options' => ['عِلْ — اسْتَفْعِلْ', 'فِلْ — اسْتَفْعَلَ', 'عُلْ — فَعَّلَ', 'فَعْ — تَفَعَّلْ'],
            'correct_answer' => 'عِلْ — اسْتَفْعِلْ',
            'explanation' => '(قِفْ) من (وَقَفَ) حُذفت فاؤه (الواو) فيبقى (عِلْ). و(استغفر) على وزن (استفعل).',
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'both', 'year' => 2025, 'round_label' => 'تمهيدي'
        ],
        [
            'legacy_id' => 'AR-OF-2024-2', 'subject_id' => 'arabic', 'chapter' => 1, 'topic' => 'أبواب الفعل الثلاثي', 'section' => 'القواعد',
            'q_type' => 'mcq', 'difficulty' => 'medium',
            'prompt' => 'من أي باب من أبواب الفعل الثلاثي الفعل (نَصَرَ — يَنْصُرُ)؟',
            'options' => ['الباب الأول (فَعَلَ - يَفْعُلُ)', 'الباب الثاني (فَعَلَ - يَفْعِلُ)', 'الباب الثالث (فَعَلَ - يَفْعَلُ)', 'الباب الرابع (فَعِلَ - يَفْعَلُ)'],
            'correct_answer' => 'الباب الأول (فَعَلَ - يَفْعُلُ)',
            'explanation' => 'نَصَرَ (فتح العين في الماضي) يَنْصُرُ (ضم العين في المضارع) وهو الباب الأول (نصر ينصر).',
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2024, 'round_label' => 'دور أول'
        ],
        [
            'legacy_id' => 'AR-OF-2025-3', 'subject_id' => 'arabic', 'chapter' => 3, 'topic' => 'اسم الفاعل وصيغ المبالغة', 'section' => 'القواعد',
            'q_type' => 'tf', 'difficulty' => 'easy',
            'prompt' => 'يُصاغ اسم الفاعل من الفعل غير الثلاثي على وزن (فاعل).',
            'options' => ['صح', 'خطأ'],
            'correct_answer' => 'خطأ',
            'explanation' => 'خطأ؛ يُصاغ من غير الثلاثي على وزن مضارعه مع إبدال حرف المضارعة ميماً مضمومة وكسر ما قبل الآخر، مثل: أَكْرَمَ -> مُكْرِم.',
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'tmh', 'year' => 2025, 'round_label' => 'تمهيدي'
        ],
        [
            'legacy_id' => 'AR-OF-2024-4', 'subject_id' => 'arabic', 'chapter' => 4, 'topic' => 'اسم المفعول', 'section' => 'القواعد',
            'q_type' => 'blank', 'difficulty' => 'easy',
            'prompt' => 'اسم المفعول من الفعل الثلاثي (كَتَبَ) هو ......، ويعمل عمل فعله المبني للمجهول فيرفع ......',
            'correct_answer' => 'مكتوب / نائب فاعل',
            'explanation' => 'من الثلاثي على وزن (مفعول) = مكتوب، ويرفع نائب فاعل.',
            'keywords' => ['مكتوب', 'نائب فاعل'],
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'both', 'year' => 2024, 'round_label' => 'دور ثاني'
        ],
        [
            'legacy_id' => 'AR-OF-2025-5', 'subject_id' => 'arabic', 'chapter' => 8, 'topic' => 'الأدب — معروف الرصافي', 'section' => 'الأدب',
            'q_type' => 'mcq', 'difficulty' => 'easy',
            'prompt' => 'ما عنوان قصيدة الشاعر معروف الرصافي المقررة في منهج الثالث المتوسط؟',
            'options' => ['الأرملة المرضعة', 'فلسطين', 'إلى ولدي', 'المساء'],
            'correct_answer' => 'الأرملة المرضعة',
            'explanation' => 'قصيدة (الأرملة المرضعة) لمعروف الرصافي من روائع الشعر الاجتماعي.',
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2025, 'round_label' => 'دور أول'
        ],
        [
            'legacy_id' => 'AR-AI-2026-6', 'subject_id' => 'arabic', 'chapter' => 9, 'topic' => 'الإملاء — همزة الوصل والقطع', 'section' => 'الإملاء',
            'q_type' => 'compare', 'difficulty' => 'medium',
            'prompt' => 'قارن بين همزة الوصل وهمزة القطع من حيث النطق والرسم مع مثال لكل منهما.',
            'correct_answer' => 'همزة الوصل: تُنطق في بدء الكلام وتسقط في وصله ولا يُرسم فوقها همزة مثل (استعمل، الكتاب). همزة القطع: تُنطق في بدء الكلام وفي وصله وتُرسم (أ، إ) مثل (أكرم، إسلام).',
            'explanation' => 'مقارنة إملائية أساسية في الورقة الوزارية.',
            'keywords' => ['تُنطق', 'تسقط', 'ترسم', 'استعمل'],
            'marks' => 6, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],
        [
            'legacy_id' => 'AR-AI-2026-7', 'subject_id' => 'arabic', 'chapter' => 8, 'topic' => 'الأدب — الشعر الحر', 'section' => 'الأدب',
            'q_type' => 'tf', 'difficulty' => 'easy',
            'prompt' => 'يُعد الشاعر العراقي بدر شاكر السياب من أبرز رواد الشعر الحر في الأدب العربي الحديث.',
            'options' => ['صح', 'خطأ'],
            'correct_answer' => 'صح',
            'explanation' => 'نعم، مع نازك الملائكة في أواخر الأربعينيات.',
            'marks' => 5, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],
        [
            'legacy_id' => 'AR-OF-2023-8', 'subject_id' => 'arabic', 'chapter' => 6, 'topic' => 'أدوات الشرط الجازمة', 'section' => 'القواعد',
            'q_type' => 'mcq', 'difficulty' => 'medium',
            'prompt' => 'أي الجمل الآتية تحتوي على أداة شرط جازمة لفعلين مضارعين؟',
            'options' => ['إنْ تدرسْ تنجحْ', 'إذا جاءَ الربيعُ أزهرتِ الأرضُ', 'لولا الهواءُ لهلكَ الناسُ', 'كلّما اجتهدتَ تقدمتَ'],
            'correct_answer' => 'إنْ تدرسْ تنجحْ',
            'explanation' => '(إنْ) حرف شرط جازم يجزم فعل الشرط وجوابه، أما (إذا، لولا، كلما) فهي أدوات شرط غير جازمة.',
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2023, 'round_label' => 'دور أول'
        ],

        // ==================== اللغة الإنكليزية ====================
        [
            'legacy_id' => 'EN-OF-2025-1', 'subject_id' => 'eng_sb', 'chapter' => 1, 'topic' => 'Unit 1 — Panther 3.0D', 'section' => 'Textbook Passages',
            'q_type' => 'tf', 'difficulty' => 'easy',
            'prompt' => 'The Panther 3.0D has seats for 8 people and is very safe.',
            'options' => ['True', 'False'],
            'correct_answer' => 'True',
            'explanation' => 'In Unit 1 (Car of the Year), the Panther 3.0D seats 8 people and has airbags and ABS.',
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'tmh', 'year' => 2025, 'round_label' => 'تمهيدي'
        ],
        [
            'legacy_id' => 'EN-OF-2024-2', 'subject_id' => 'eng_sb', 'chapter' => 3, 'topic' => 'Unit 3 — The Fastest Living Things', 'section' => 'Textbook Passages',
            'q_type' => 'mcq', 'difficulty' => 'easy',
            'prompt' => 'What is the fastest bird in the natural world according to Unit 3?',
            'options' => ['The Falcon (240 kph)', 'The Eagle (120 kph)', 'The Swan (90 kph)', 'The Ostrich (70 kph)'],
            'correct_answer' => 'The Falcon (240 kph)',
            'explanation' => 'Falcons can dive at 240 kph.',
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2024, 'round_label' => 'دور أول'
        ],
        [
            'legacy_id' => 'EN-OF-2025-3', 'subject_id' => 'eng_sb', 'chapter' => 1, 'topic' => 'Telling the time', 'section' => 'Grammar & Functions',
            'q_type' => 'mcq', 'difficulty' => 'easy',
            'prompt' => 'Tell the time: 15:10',
            'options' => ['It is three ten', 'It is five ten', 'It is half past three', 'It is ten to three'],
            'correct_answer' => 'It is three ten',
            'explanation' => '15 - 12 = 3, so 15:10 is 3:10 (three ten / ten past three).',
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'both', 'year' => 2025, 'round_label' => 'تمهيدي'
        ],
        [
            'legacy_id' => 'EN-AI-2026-4', 'subject_id' => 'eng_sb', 'chapter' => 2, 'topic' => 'Preferences & Invitations', 'section' => 'Grammar & Functions',
            'q_type' => 'blank', 'difficulty' => 'medium',
            'prompt' => "Complete with the correct verb form: I'd rather ...... to the beach. (go / going / to go)",
            'correct_answer' => 'go',
            'explanation' => "After (I'd rather), we always use the base verb (infinitive without to).",
            'keywords' => ['go'],
            'marks' => 5, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],
        [
            'legacy_id' => 'EN-OF-2024-5', 'subject_id' => 'eng_sb', 'chapter' => 6, 'topic' => 'Relative Pronouns & Definitions', 'section' => 'Vocabulary',
            'q_type' => 'def', 'difficulty' => 'easy',
            'prompt' => 'Define a Dentist (Use: looks after people\'s teeth).',
            'correct_answer' => "A dentist is someone who looks after people's teeth.",
            'explanation' => 'Definition pattern: A [job] is someone who + [verb-s...].',
            'keywords' => ['someone who', 'looks after', 'teeth'],
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2024, 'round_label' => 'دور ثاني'
        ],
        [
            'legacy_id' => 'EN-AI-2026-6', 'subject_id' => 'eng_sb', 'chapter' => 7, 'topic' => 'Passive Voice', 'section' => 'Grammar & Functions',
            'q_type' => 'mcq', 'difficulty' => 'medium',
            'prompt' => 'Choose the correct passive form: Cotton and sugar ...... in Sudan.',
            'options' => ['are grown', 'is grown', 'grows', 'growing'],
            'correct_answer' => 'are grown',
            'explanation' => 'Subject (Cotton and sugar) is plural, Present Simple Passive = are + past participle (grown).',
            'marks' => 5, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],

        // ==================== الرياضيات ====================
        [
            'legacy_id' => 'MT-OF-2025-1', 'subject_id' => 'math', 'chapter' => 1, 'topic' => 'المتتابعات الحسابية', 'section' => 'س1',
            'q_type' => 'mcq', 'difficulty' => 'medium',
            'prompt' => 'جد الحد الخامس في المتتابعة الحسابية التي حدها العام Uₙ = 10 - 4n:',
            'options' => ['-10', '10', '-6', '6'],
            'correct_answer' => '-10',
            'explanation' => 'U₅ = 10 - 4(5) = 10 - 20 = -10.',
            'marks' => 10, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2025, 'round_label' => 'دور ثالث'
        ],
        [
            'legacy_id' => 'MT-OF-2024-2', 'subject_id' => 'math', 'chapter' => 2, 'topic' => 'التحليل — المربع الكامل', 'section' => 'س2',
            'q_type' => 'mcq', 'difficulty' => 'medium',
            'prompt' => 'ما ناتج تحليل المقدار الجبري: 4x² + 24x + 36 ؟',
            'options' => ['4(x + 3)²', '(x + 6)²', '4(x - 3)²', '(2x - 6)²'],
            'correct_answer' => '4(x + 3)²',
            'explanation' => 'نستخرج العامل المشترك 4 فيصبح 4(x² + 6x + 9) = 4(x + 3)².',
            'marks' => 10, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2024, 'round_label' => 'دور أول'
        ],
        [
            'legacy_id' => 'MT-OF-2025-3', 'subject_id' => 'math', 'chapter' => 4, 'topic' => 'الهندسة الإحداثية — نقطة المنتصف', 'section' => 'س5',
            'q_type' => 'mcq', 'difficulty' => 'easy',
            'prompt' => 'جد إحداثيي نقطة منتصف القطعة المستقيمة الواصلة بين النقطتين (-4, -3) و (8, -1):',
            'options' => ['(2, -2)', '(4, -4)', '(2, 2)', '(-2, 2)'],
            'correct_answer' => '(2, -2)',
            'explanation' => 'M = ((-4+8)/2 , (-3-1)/2) = (4/2 , -4/2) = (2, -2).',
            'marks' => 10, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2025, 'round_label' => 'تمهيدي'
        ],
        [
            'legacy_id' => 'MT-AI-2026-4', 'subject_id' => 'math', 'chapter' => 3, 'topic' => 'المعادلات التربيعية — المميز', 'section' => 'س3',
            'q_type' => 'tf', 'difficulty' => 'medium',
            'prompt' => 'إذا كان المميز (Δ = b² - 4ac) سالباً فإن للمعادلة التربيعية جذرين حقيقيين متساويين.',
            'options' => ['صح', 'خطأ'],
            'correct_answer' => 'خطأ',
            'explanation' => 'خطأ؛ إذا كان المميز سالباً (Δ < 0) فليس للمعادلة حل في مجموعة الأعداد الحقيقية R.',
            'marks' => 5, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],
        [
            'legacy_id' => 'MT-AI-2026-5', 'subject_id' => 'math', 'chapter' => 4, 'topic' => 'المستقيمات المتوازية والمتعامدة', 'section' => 'س4',
            'q_type' => 'blank', 'difficulty' => 'easy',
            'prompt' => 'يكون المستقيمان متعامدين إذا كان حاصل ضرب ميليهما يساوي ......',
            'correct_answer' => '-1',
            'explanation' => 'm₁ × m₂ = -1 للمستقيمين المتعامدين، أما المتوازيان فـ m₁ = m₂.',
            'keywords' => ['-1'],
            'marks' => 5, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],
        [
            'legacy_id' => 'MT-OF-2024-6', 'subject_id' => 'math', 'chapter' => 6, 'topic' => 'الاحتمالات', 'section' => 'س6',
            'q_type' => 'problem', 'difficulty' => 'medium',
            'prompt' => 'كيس يحتوي على 5 كرات زرقاء و4 كرات حمراء و6 كرات صفراء. ما احتمال سحب كرة حمراء واحدة عشوائياً؟',
            'correct_answer' => 'مجموع الكرات = 5 + 4 + 6 = 15 كرة. احتمال سحب كرة حمراء P(R) = 4 / 15.',
            'explanation' => 'الاحتمال = عدد عناصر الحدث ÷ عدد عناصر فضاء العينة.',
            'keywords' => ['15', '4/15', '4 / 15'],
            'marks' => 10, 'source_type' => 'official', 'exam_type' => 'tmh', 'year' => 2024, 'round_label' => 'تمهيدي'
        ],

        // ==================== الاجتماعيات ====================
        [
            'legacy_id' => 'SO-OF-2025-1', 'subject_id' => 'social', 'chapter' => 1, 'topic' => 'الجغرافية — الأنهار والسدود', 'section' => 'س1',
            'q_type' => 'mcq', 'difficulty' => 'easy',
            'prompt' => 'أين يلتقي نهرا دجلة والفرات لتكوين شط العرب؟',
            'options' => ['عند منطقة كرمة علي شمال البصرة', 'عند مدينة الكوت', 'عند مدينة الناصرية', 'عند مدينة سامراء'],
            'correct_answer' => 'عند منطقة كرمة علي شمال البصرة',
            'explanation' => 'يلتقي دجلة والفرات في كرمة علي شمال البصرة ويكوّنان شط العرب الذي يصب في الخليج العربي.',
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'both', 'year' => 2025, 'round_label' => 'تمهيدي'
        ],
        [
            'legacy_id' => 'SO-OF-2024-2', 'subject_id' => 'social', 'chapter' => 2, 'topic' => 'التاريخ — ثورة العشرين', 'section' => 'س2',
            'q_type' => 'def', 'difficulty' => 'medium',
            'prompt' => 'عرّف ثورة العشرين واذكر تاريخ اندلاعها.',
            'correct_answer' => 'ثورة وطنية شاملة اندلعت في العراق بتاريخ 30 حزيران 1920 ضد الاحتلال البريطاني بقيادة العشائر العراقية والمرجعية الدينية والمثقفين للمطالبة بالاستقلال.',
            'explanation' => 'من الثوابت الوزارية في مادة التاريخ.',
            'keywords' => ['1920', 'الاحتلال البريطاني', 'الاستقلال'],
            'marks' => 10, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2024, 'round_label' => 'دور أول'
        ],
        [
            'legacy_id' => 'SO-AI-2026-3', 'subject_id' => 'social', 'chapter' => 1, 'topic' => 'الجغرافية — التضاريس', 'section' => 'س3',
            'q_type' => 'tf', 'difficulty' => 'easy',
            'prompt' => 'تمتد المنطقة الجبلية في الأجزاء الجنوبية والغربية من العراق.',
            'options' => ['صح', 'خطأ'],
            'correct_answer' => 'خطأ',
            'explanation' => 'خطأ؛ تمتد المنطقة الجبلية في الأجزاء الشمالية والشمالية الشرقية من العراق.',
            'marks' => 5, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],
        [
            'legacy_id' => 'SO-AI-2026-4', 'subject_id' => 'social', 'chapter' => 3, 'topic' => 'التربية الوطنية — المواطنة', 'section' => 'س4',
            'q_type' => 'def', 'difficulty' => 'easy',
            'prompt' => 'عرّف المواطنة.',
            'correct_answer' => 'هي انتماء الإنسان إلى وطنه الذي يعيش فيه ويحمل جنسيته، والتمتع بالحقوق والالتزام بالواجبات تجاه الوطن.',
            'explanation' => 'تعريف أساسي في الباب الثالث (التربية الوطنية).',
            'keywords' => ['انتماء', 'وطن', 'حقوق', 'واجبات'],
            'marks' => 5, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],
        [
            'legacy_id' => 'SO-OF-2023-5', 'subject_id' => 'social', 'chapter' => 1, 'topic' => 'الجغرافية — القمة الجبلية', 'section' => 'س4',
            'q_type' => 'blank', 'difficulty' => 'easy',
            'prompt' => 'أعلى قمة جبلية في العراق هي قمة ...... ضمن سلسلة جبال حصاروست ويبلغ ارتفاعها 3600م.',
            'correct_answer' => 'هلكرد',
            'explanation' => 'قمة هلكرد هي أعلى قمة في العراق ضمن سلسلة جبال حصاروست في أربيل.',
            'keywords' => ['هلكرد'],
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'tmh', 'year' => 2023, 'round_label' => 'تمهيدي'
        ],

        // ==================== الأحياء ====================
        [
            'legacy_id' => 'BI-OF-2025-1', 'subject_id' => 'bio', 'chapter' => 1, 'topic' => 'الجهاز الهيكلي — تركيب العظم', 'section' => 'التعاريف',
            'q_type' => 'def', 'difficulty' => 'easy',
            'prompt' => 'عرّف: قناة هافرس',
            'correct_answer' => 'قناة مركزية توجد في وسط الخلايا العظمية مرتبة بشكل دوائر متحدة المركز تمر خلالها الأوعية الدموية والأعصاب.',
            'explanation' => 'تعريف وزاري متكرر من الفصل الأول.',
            'keywords' => ['قناة', 'الخلايا العظمية', 'الأوعية الدموية'],
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'both', 'year' => 2025, 'round_label' => 'تمهيدي'
        ],
        [
            'legacy_id' => 'BI-OF-2024-2', 'subject_id' => 'bio', 'chapter' => 1, 'topic' => 'الجهاز الهيكلي — عدد العظام', 'section' => 'الاختيارات',
            'q_type' => 'mcq', 'difficulty' => 'easy',
            'prompt' => 'كم يبلغ عدد عظام جسم الإنسان البالغ وعدد الفقرات العنقية على التوالي؟',
            'options' => ['206 عظمة — 7 فقرات عنقية', '210 عظمة — 12 فقرة عنقية', '206 عظمة — 12 فقرة عنقية', '196 عظمة — 5 فقرات عنقية'],
            'correct_answer' => '206 عظمة — 7 فقرات عنقية',
            'explanation' => 'عدد عظام الجسم 206 عظمة، والفقرات العنقية 7، الصدرية 12، القطنية 5، العجزية 5، العصعصية 4.',
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2024, 'round_label' => 'دور أول'
        ],
        [
            'legacy_id' => 'BI-OF-2025-3', 'subject_id' => 'bio', 'chapter' => 3, 'topic' => 'الجهاز الهضمي — الزغابات', 'section' => 'الوظائف',
            'q_type' => 'def', 'difficulty' => 'medium',
            'prompt' => 'ما هي الزغابات وما وظيفتها؟',
            'correct_answer' => 'بروزات دقيقة توجد بأعداد هائلة في الجدار الداخلي للأمعاء الدقيقة وظيفتها إكمال الهضم وامتصاص المواد الغذائية المهضومة ودفع الفضلات.',
            'explanation' => 'من أهم تراكيب الفصل الثالث.',
            'keywords' => ['بروزات', 'الأمعاء الدقيقة', 'امتصاص'],
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'tmh', 'year' => 2025, 'round_label' => 'تمهيدي'
        ],
        [
            'legacy_id' => 'BI-AI-2026-4', 'subject_id' => 'bio', 'chapter' => 4, 'topic' => 'جهاز الدوران — فصائل الدم', 'section' => 'صح وخطأ',
            'q_type' => 'tf', 'difficulty' => 'easy',
            'prompt' => 'يُعد صاحب فصيلة الدم (O) واهباً عاماً لجميع فصائل الدم.',
            'options' => ['صح', 'خطأ'],
            'correct_answer' => 'صح',
            'explanation' => 'صح؛ لأن كريات الدم الحمر لفصيلة O لا تحتوي على مستضدات، بينما (AB) مستلم عام.',
            'marks' => 5, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],
        [
            'legacy_id' => 'BI-OF-2024-5', 'subject_id' => 'bio', 'chapter' => 2, 'topic' => 'الجهاز العضلي', 'section' => 'المقارنات',
            'q_type' => 'compare', 'difficulty' => 'medium',
            'prompt' => 'قارن بين العضلات الهيكلية والعضلات الملساء.',
            'correct_answer' => 'الهيكلية: حمراء مخططة إرادية متعددة النوى ترتبط بالعظام. الملساء: غير مخططة لا إرادية أحادية النواة توجد في جدران الأعضاء الداخلية.',
            'explanation' => 'مقارنة وزارية مهمة جداً في الفصل الثاني.',
            'keywords' => ['مخططة', 'إرادية', 'لا إرادية', 'النوى'],
            'marks' => 8, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2024, 'round_label' => 'دور ثاني'
        ],
        [
            'legacy_id' => 'BI-AI-2026-6', 'subject_id' => 'bio', 'chapter' => 6, 'topic' => 'الإخراج', 'section' => 'التعداد',
            'q_type' => 'list', 'difficulty' => 'easy',
            'prompt' => 'عدّد أنواع الإخراج في جسم الإنسان.',
            'correct_answer' => '1. الإخراج الكلوي (البولي)\n2. الإخراج الجلدي (التعرق)\n3. الإخراج الرئوي (ثنائي أوكسيد الكاربون)\n4. الإخراج الهضمي (البراز)',
            'explanation' => 'أربعة أنواع رئيسية للإخراج في الفصل السادس.',
            'keywords' => ['الكلوي', 'الجلدي', 'الرئوي', 'الهضمي'],
            'marks' => 6, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],

        // ==================== الكيمياء ====================
        [
            'legacy_id' => 'CH-OF-2025-1', 'subject_id' => 'chem', 'chapter' => 1, 'topic' => 'التركيب الذري — مبدأ أوفباو', 'section' => 'التعاريف',
            'q_type' => 'def', 'difficulty' => 'easy',
            'prompt' => 'عرّف مبدأ أوفباو.',
            'correct_answer' => 'ينص على أن مستويات الطاقة الثانوية تُملأ بالإلكترونات حسب تسلسل طاقتها من الأوطأ إلى الأعلى.',
            'explanation' => 'أحد أهم تعاريف الفصل الأول.',
            'keywords' => ['مستويات الطاقة', 'الأوطأ', 'الأعلى'],
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'both', 'year' => 2025, 'round_label' => 'تمهيدي'
        ],
        [
            'legacy_id' => 'CH-OF-2024-2', 'subject_id' => 'chem', 'chapter' => 1, 'topic' => 'الترتيب الإلكتروني', 'section' => 'المسائل',
            'q_type' => 'mcq', 'difficulty' => 'medium',
            'prompt' => 'ما الترتيب الإلكتروني لذرة الصوديوم (₁₁Na) وما رقم الدورة والزمرة؟',
            'options' => ['1s² 2s² 2p⁶ 3s¹ — الدورة الثالثة، الزمرة الأولى', '1s² 2s² 2p⁶ 3s² — الدورة الثالثة، الزمرة الثانية', '1s² 2s² 2p⁵ 3s² — الدورة الثانية، الزمرة السابعة', '1s² 2s² 2p⁶ 3s¹ — الدورة الأولى، الزمرة الثالثة'],
            'correct_answer' => '1s² 2s² 2p⁶ 3s¹ — الدورة الثالثة، الزمرة الأولى',
            'explanation' => 'أكبر عدد كم رئيسي n=3 (الدورة الثالثة)، وعدد إلكترونات الغلاف الأخير = 1 (الزمرة الأولى).',
            'marks' => 8, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2024, 'round_label' => 'دور أول'
        ],
        [
            'legacy_id' => 'CH-OF-2025-3', 'subject_id' => 'chem', 'chapter' => 3, 'topic' => 'الألمنيوم — السلوك الأمفوتيري', 'section' => 'التعاليل',
            'q_type' => 'explain', 'difficulty' => 'medium',
            'prompt' => 'علل: لا يستمر تفاعل الألمنيوم مع حامض النتريك المخفف والمركز.',
            'correct_answer' => 'بسبب تكون طبقة من أوكسيده (Al₂O₃) تعزل الحامض عن الفلز فيتوقف التفاعل.',
            'explanation' => 'تعليل وزاري ثابت في الفصل الثالث.',
            'keywords' => ['طبقة', 'أوكسيده', 'تعزل'],
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'tmh', 'year' => 2025, 'round_label' => 'تمهيدي'
        ],
        [
            'legacy_id' => 'CH-AI-2026-4', 'subject_id' => 'chem', 'chapter' => 6, 'topic' => 'الكيمياء العضوية — الميثان والأثيلين', 'section' => 'المقارنات',
            'q_type' => 'compare', 'difficulty' => 'medium',
            'prompt' => 'قارن بين غاز الميثان (CH₄) وغاز الأثيلين (C₂H₄) من حيث التشبع والتفاعل مع ماء البروم الأحمر.',
            'correct_answer' => 'الميثان: هيدروكربون مشبع بأواصر تساهمية مفردة لا يزيل لون ماء البروم الأحمر. الأثيلين: غير مشبع يحتوي آصرة تساهمية مزدوجة يزيل لون ماء البروم الأحمر.',
            'explanation' => 'سؤال كشف ومقارنة مهم في الفصل السادس.',
            'keywords' => ['مشبع', 'مزدوجة', 'ماء البروم'],
            'marks' => 6, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],
        [
            'legacy_id' => 'CH-OF-2023-5', 'subject_id' => 'chem', 'chapter' => 7, 'topic' => 'تحضير الأمونيا صناعياً', 'section' => 'الفراغات',
            'q_type' => 'blank', 'difficulty' => 'easy',
            'prompt' => 'يُحضر غاز الأمونيا صناعياً بطريقة ......، بينما يُحضر حامض الكبريتيك صناعياً بطريقة ......',
            'correct_answer' => 'هابر / التلامس',
            'explanation' => 'الأمونيا بطريقة هابر، وحامض الكبريتيك بطريقة التلامس، والكبريت بطريقة فراش.',
            'keywords' => ['هابر', 'التلامس'],
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2023, 'round_label' => 'دور ثاني'
        ],

        // ==================== الفيزياء ====================
        [
            'legacy_id' => 'PH-OF-2025-1', 'subject_id' => 'phys', 'chapter' => 3, 'topic' => 'قانون أوم والمقاومة الكهربائية', 'section' => 'المسائل',
            'q_type' => 'mcq', 'difficulty' => 'medium',
            'prompt' => 'مصباح كهربائي مقاومته (6 Ω) ربط مع مصدر فرق جهده (12 V). ما مقدار التيار المار فيه؟',
            'options' => ['2 A', '0.5 A', '72 A', '18 A'],
            'correct_answer' => '2 A',
            'explanation' => 'حسب قانون أوم: I = V / R = 12 / 6 = 2 أمبير.',
            'marks' => 8, 'source_type' => 'official', 'exam_type' => 'both', 'year' => 2025, 'round_label' => 'تمهيدي'
        ],
        [
            'legacy_id' => 'PH-OF-2024-2', 'subject_id' => 'phys', 'chapter' => 1, 'topic' => 'الكهربائية الساكنة', 'section' => 'التعاليل',
            'q_type' => 'explain', 'difficulty' => 'easy',
            'prompt' => 'علل: تجهز سيارات نقل الوقود بسلاسل معدنية في مؤخرتها تلامس الأرض.',
            'correct_answer' => 'لتفريغ الشحنات الكهربائية الساكنة المتولدة من احتكاك الوقود بجدران الخزان إلى الأرض منعاً لحدوث شرارة كهربائية قد تسبب انفجاراً.',
            'explanation' => 'أشهر تعليل وزاري في الفصل الأول.',
            'keywords' => ['تفريغ', 'الشحنات', 'شرارة'],
            'marks' => 5, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2024, 'round_label' => 'دور أول'
        ],
        [
            'legacy_id' => 'PH-OF-2025-3', 'subject_id' => 'phys', 'chapter' => 7, 'topic' => 'المحولة الكهربائية', 'section' => 'المقارنات',
            'q_type' => 'compare', 'difficulty' => 'medium',
            'prompt' => 'قارن بين المحولة الرافعة والمحولة الخافضة.',
            'correct_answer' => 'المحولة الرافعة: عدد لفات ملفها الثانوي أكبر من الابتدائي (N2 > N1)، ترفع الفولطية وتخفض التيار. المحولة الخافضة: عدد لفات الثانوي أقل من الابتدائي (N2 < N1)، تخفض الفولطية وترفع التيار.',
            'explanation' => 'من الثوابت الوزارية في الفصل السابع.',
            'keywords' => ['الثانوي', 'الابتدائي', 'ترفع', 'تخفض'],
            'marks' => 8, 'source_type' => 'official', 'exam_type' => 'wzr', 'year' => 2025, 'round_label' => 'دور أول'
        ],
        [
            'legacy_id' => 'PH-AI-2026-4', 'subject_id' => 'phys', 'chapter' => 3, 'topic' => 'أجهزة القياس الكهربائية', 'section' => 'صح وخطأ',
            'q_type' => 'tf', 'difficulty' => 'easy',
            'prompt' => 'يربط جهاز الأميتر على التوازي في الدائرة الكهربائية لقياس مقدار التيار.',
            'options' => ['صح', 'خطأ'],
            'correct_answer' => 'خطأ',
            'explanation' => 'خطأ؛ يربط الأميتر على التوالي في الدائرة الكهربائية، بينما يربط الفولطمتر على التوازي.',
            'marks' => 5, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],
        [
            'legacy_id' => 'PH-AI-2026-5', 'subject_id' => 'phys', 'chapter' => 7, 'topic' => 'خسائر المحولة', 'section' => 'الفراغات',
            'q_type' => 'blank', 'difficulty' => 'medium',
            'prompt' => 'تُصنع نواة المحولة الكهربائية بشكل صفائح رقيقة معزولة ومكبوسة لتقليل خسائر ......',
            'correct_answer' => 'التيارات الدوامة',
            'explanation' => 'صفائح الحديد المطاوع المعزولة تقلل خسائر التيارات الدوامة.',
            'keywords' => ['التيارات الدوامة', 'الدوامة'],
            'marks' => 5, 'source_type' => 'ai_pattern', 'exam_type' => 'both'
        ],
        [
            'legacy_id' => 'PH-OF-2023-6', 'subject_id' => 'phys', 'chapter' => 3, 'topic' => 'عوامل مقاومة الموصل', 'section' => 'التعداد',
            'q_type' => 'list', 'difficulty' => 'easy',
            'prompt' => 'عدد العوامل التي يتوقف عليها مقدار مقاومة الموصل.',
            'correct_answer' => '1. درجة الحرارة\n2. طول الموصل (تناسب طردي)\n3. مساحة المقطع العرضي للموصل (تناسب عكسي)\n4. نوع المادة',
            'explanation' => 'أربعة عوامل أساسية في الفصل الثالث.',
            'keywords' => ['درجة الحرارة', 'طول', 'مساحة', 'نوع'],
            'marks' => 6, 'source_type' => 'official', 'exam_type' => 'tmh', 'year' => 2023, 'round_label' => 'تمهيدي'
        ],
    ];
}
