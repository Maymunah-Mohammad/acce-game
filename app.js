(() => {
  'use strict';

  /* محاور الوصولية العشرة في المشروع مع التعريف ونقاط التركيز والمخرجات */
  const WCAG_TOPICS = [
    {
      id: 'navigation-predictability',
      ar: 'التنقل وقابلية التنبؤ',
      en: 'Navigation & Predictability',
      count: 9,
      duration: '5 دقائق',
      desc: 'اتساق القوائم ووضوح الروابط والعناوين وتوقع سلوك الواجهة.',
      definition:
        'يتناول هذا المحور قدرة المستخدم على التنقّل داخل الموقع بسلاسة وفهم مكانه الحالي وتوقّع ما سيحدث عند النقر أو التركيز على أي عنصر دون مفاجآت مربكة.',
      focusAreas: [
        'غرض الروابط الواضح (Link Purpose)',
        'اتساق قوائم التنقل والتعريف',
        'وضوح العناوين والتسميات',
        'تعدّد طرق الوصول وتحديد الموقع',
        'ثبات موضع المساعدة (Consistent Help)',
        'السلوك المتوقع عند التركيز والإدخال',
      ],
      outcomes: [
        'تمييز الروابط الغامضة مثل «اضغط هنا» واستبدالها بوصف واضح لوجهتها.',
        'اكتشاف تغيّر السياق المفاجئ عند التركيز أو الإدخال الذي يربك قارئات الشاشة.',
        'تصميم هيكل تنقل متّسق يمكّن المستخدم من معرفة موقعه والوصول لهدفه بأكثر من طريقة.',
      ],
    },
    {
      id: 'interactive-focus',
      ar: 'التركيز التفاعلي',
      en: 'Interactive Focus',
      count: 7,
      duration: '4 دقائق',
      desc: 'وضوح مؤشر التركيز وترتيبه ودعم لوحة المفاتيح دون فخاخ.',
      definition:
        'يركّز هذا المحور على تجربة مستخدمي لوحة المفاتيح وأدوات الإدخال البديلة، لضمان إمكانية الوصول لكل عنصر تفاعلي مع مؤشر تركيز واضح ومرتب وغير محجوب.',
      focusAreas: [
        'التحكّم الكامل بلوحة المفاتيح (Keyboard)',
        'منع فخاخ لوحة المفاتيح (No Keyboard Trap)',
        'وضوح ومظهر مؤشر التركيز',
        'عدم حجب عنصر التركيز (Focus Not Obscured)',
        'الترتيب المنطقي للتنقل بـ Tab',
        'المحتوى الظاهر عند التمرير أو التركيز',
      ],
      outcomes: [
        'رصد العناصر التي لا يمكن الوصول إليها أو الخروج منها عبر لوحة المفاتيح.',
        'التحقق من وضوح حلقة التركيز وعدم اختفائها خلف الشريط العلوي أو النوافذ المنبثقة.',
        'تقييم التسلسل المنطقي للتنقل وسلوك القوائم الظاهرة عند التمرير أو التركيز.',
      ],
    },
    {
      id: 'forms-friction',
      ar: 'النماذج وتقليل العوائق',
      en: 'Forms & Friction',
      count: 6,
      duration: '4 دقائق',
      desc: 'وضوح التسميات ومنع الأخطاء وتسهيل تسجيل الدخول وإدخال البيانات.',
      definition:
        'يهدف هذا المحور إلى جعل تعبئة النماذج وتسجيل الدخول تجربة ميسّرة خالية من الإحباط عبر تسميات واضحة ورسائل خطأ مفيدة وتقليل التكرار والعبء الذهني.',
      focusAreas: [
        'التسميات والتعليمات الواضحة للحقول',
        'تحديد الأخطاء واقتراح تصحيحها',
        'منع الأخطاء في العمليات الحساسة',
        'تجنّب تكرار إدخال البيانات (Redundant Entry)',
        'المصادقة الميسّرة (Accessible Auth)',
      ],
      outcomes: [
        'التمييز بين التسمية الدائمة الواضحة والنص المؤقت (Placeholder) الذي يختفي عند الكتابة.',
        'صياغة رسائل خطأ دقيقة تشرح المشكلة وتقترح الحل بدلاً من الاكتفاء بلون أحمر.',
        'اكتشاف عوائق تسجيل الدخول المعقّدة والخطوات المكررة التي ترهق المستخدم.',
      ],
    },
    {
      id: 'color-appearance',
      ar: 'الألوان والمظهر',
      en: 'Color & Appearance',
      count: 6,
      duration: '4 دقائق',
      desc: 'تباين النصوص وعناصر الواجهة وعدم الاعتماد على اللون وحده.',
      definition:
        'يهتم هذا المحور بوضوح الرؤية البصرية لضعاف البصر وذوي عمى الألوان، عبر تحقيق نسب تباين كافية للنصوص والمكوّنات وتقديم إشارات بصرية إضافية بجانب اللون.',
      focusAreas: [
        'تباين النصوص الأساسي (AA — 4.5:1)',
        'تباين النصوص المعزّز (AAA — 7:1)',
        'تباين مكونات الواجهة والأيقونات (3:1)',
        'عدم الاعتماد على اللون وحده (Use of Color)',
      ],
      outcomes: [
        'اكتشاف النصوص الباهتة وحدود الحقول والأزرار ذات التباين غير الكافي.',
        'التأكد من وجود أيقونات أو نصوص أو أنماط مرافقة للون في التنبيهات والرسوم البيانية.',
        'الموازنة بين جمال لوحة الألوان وسهولة القراءة في مختلف ظروف الإضاءة.',
      ],
    },
    {
      id: 'typography-reading',
      ar: 'الطباعة والقراءة',
      en: 'Typography & Reading',
      count: 6,
      duration: '4 دقائق',
      desc: 'تباعد النصوص وتكبير الخط وتجنب النصوص المدمجة في الصور.',
      definition:
        'يركّز هذا المحور على راحة القراءة ومرونة النصوص، بحيث يستطيع المستخدم تكبير الخط أو تعديل التباعد دون تداخل أو انقطاع، مع تعليمات مفهومة للجميع.',
      focusAreas: [
        'مرونة تباعد الأسطر والفقرات (Text Spacing)',
        'تكبير النص حتى 200% دون فقدان المحتوى',
        'تجنّب النصوص المدمجة داخل الصور',
        'تجنّب التعليمات الحسية وحدها (الشكل/الموقع)',
      ],
      outcomes: [
        'التفريق بين النصوص الحقيقية القابلة للتكبير والبحث وبين صور النصوص الثابتة.',
        'رصد انكسار التصميم أو تداخل الجمل عند تكبير الخط أو زيادة تباعد السطور.',
        'كتابة إرشادات واضحة لا تعتمد على «الزر الأخضر على اليسار» فقط.',
      ],
    },
    {
      id: 'animation-motion',
      ar: 'الحركة والرسوم المتحركة',
      en: 'Animation & Motion',
      count: 6,
      duration: '4 دقائق',
      desc: 'تجنب الوميض وإتاحة الإيقاف المؤقت والتحكم في التوقيت.',
      definition:
        'يعالج هذا المحور سلامة المستخدمين الذين يعانون من الحساسية البصرية أو الدوار الحركي أو يحتاجون وقتاً إضافياً لقراءة المحتوى المتحرك والتفاعل معه.',
      focusAreas: [
        'تجنّب الوميض السريع (Three Flashes)',
        'إتاحة الإيقاف المؤقت أو الإخفاء',
        'التحكّم في المؤقتات والمهل الزمنية',
        'احترام تفضيل تقليل الحركة (Reduced Motion)',
      ],
      outcomes: [
        'تمييز المؤثرات الحركية والوميض الذي قد يسبّب إجهاداً بصرياً أو نوبات صحية.',
        'التأكد من وجود أدوات إيقاف للمحتوى المتجدد تلقائياً وخيارات تمديد الوقت.',
        'بناء حركات تفاعلية هادئة تحترم إعدادات تقليل الحركة في نظام المستخدم.',
      ],
    },
    {
      id: 'layout-structure',
      ar: 'التخطيط والبنية',
      en: 'Layout & Structure',
      count: 6,
      duration: '4 دقائق',
      desc: 'التسلسل المنطقي للمحتوى وإعادة التدفق ودعم اتجاهات الشاشة.',
      definition:
        'يركّز هذا المحور على متانة البنية التخطيطية للصفحة بحيث تتكيّف بسلاسة مع مختلف المقاسات والاتجاهات وتحافظ على ترتيب قراءة منطقي بصرياً وبرمجياً.',
      focusAreas: [
        'إعادة التدفق دون تمرير أفقي (Reflow)',
        'دعم الاتجاه الطولي والعرضي (Orientation)',
        'التسلسل المنطقي للمحتوى (Meaningful Sequence)',
      ],
      outcomes: [
        'اكتشاف الصفحات التي تجبر المستخدم على التمرير الأفقي عند التكبير أو على الجوال.',
        'تجنّب قفل الشاشة على اتجاه واحد يعيق مستخدمي الحوامل المثبّتة.',
        'ضمان تطابق ترتيب القراءة في قارئ الشاشة مع التسلسل البصري الصحيح.',
      ],
    },
    {
      id: 'media-images',
      ar: 'الوسائط والصور',
      en: 'Media & Images',
      count: 6,
      duration: '4 دقائق',
      desc: 'النصوص البديلة للصور والترجمة النصية والتحكم بالصوت.',
      definition:
        'يتناول هذا المحور إتاحة الصور والفيديوهات والمقاطع الصوتية عبر بدائل نصية دقيقة وترجمة واضحة وتحكّم مباشر بالصوت التلقائي.',
      focusAreas: [
        'النصوص البديلة للمحتوى غير النصي (Alt Text)',
        'الترجمة النصية المتزامنة للفيديو (Captions)',
        'التحكّم بالصوت التلقائي (Audio Control)',
      ],
      outcomes: [
        'التمييز بين الصور المعلوماتية التي تحتاج نصاً بديلاً والزخرفية التي تُخفى عن قارئ الشاشة.',
        'اكتشاف الفيديوهات المفتقرة للترجمة النصية التي تحرم ضعاف السمع من المحتوى.',
        'التأكد من إمكانية إيقاف أو خفض أي صوت يعمل تلقائياً دون التشويش على قارئ الشاشة.',
      ],
    },
    {
      id: 'input-gestures',
      ar: 'الإدخال والإيماءات',
      en: 'Input & Gestures',
      count: 6,
      duration: '4 دقائق',
      desc: 'بدائل بسيطة لإيماءات السحب والحركة دون تعقيد.',
      definition:
        'يركّز هذا المحور على تمكين المستخدمين الذين يواجهون صعوبة في الإيماءات المعقّدة أو السحب المستمر أو تحريك الجهاز من تنفيذ كل المهام بنقرة بسيطة.',
      focusAreas: [
        'بدائل إيماءات المؤشر متعددة الأصابع',
        'بدائل حركات السحب والإفلات (Dragging)',
        'بدائل التفعيل بهزّ أو إمالة الجهاز (Motion Actuation)',
      ],
      outcomes: [
        'رصد التفاعلات التي تعتمد حصراً على السحب أو التكبير بإصبعين دون أزرار بديلة.',
        'توفير أزرار نقرة واحدة للتحريك أو الترتيب أو التكبير لسهولة الاستخدام الحركي.',
        'تجنّب تفعيل إجراءات غير مقصودة بسبب حركة الجهاز مع إتاحة تعطيلها.',
      ],
    },
    {
      id: 'touch-targets',
      ar: 'اللمس وأحجام الأهداف',
      en: 'Touch & Targets',
      count: 6,
      duration: '4 دقائق',
      desc: 'أحجام الأزرار ومساحات اللمس الكافية لتجنب النقرات الخاطئة.',
      definition:
        'يهدف هذا المحور إلى جعل الأزرار والروابط سهلة النقر واللمس بدقة لذوي الصعوبات الحركية ومستخدمي الهواتف في الحركة، عبر مقاسات ومسافات مريحة.',
      focusAreas: [
        'الحد الأدنى لحجم الهدف (WCAG 2.2 AA — 24×24px)',
        'الحجم المعزّز المريح للّمس (AAA — 44×44px)',
        'المسافات الكافية بين الأزرار المتجاورة',
      ],
      outcomes: [
        'تمييز الأزرار الصغيرة والمتلاصقة التي تسبّب نقرات خاطئة متكررة.',
        'تطبيق الحد الأدنى المعتمد في WCAG 2.2 والوصول للمقاس المريح 44×44 بكسل.',
      ],
    },
    {
      id: 'arabic-rtl',
      ar: 'الوصولية العربية والـ RTL',
      en: 'Arabic & RTL Accessibility',
      count: 6,
      duration: '4 دقائق',
      isCommunityNew: true,
      tribute: {
        badge: 'إضافة مجتمعية',
        prefix: 'فكرة المحور من',
        name: 'Mohamed Elabbasy',
        credentials: 'NN/G • PMP',
        avatar: 'assets/tribute-mohamed-elabbasy.jpg',
        url: 'https://www.linkedin.com/in/maelabbasy/',
        note: 'أُضيف هذا المحور استلهاماً من اقتراحه القيّم حول فصل ارتفاع السطر العربي وتحديات الوصولية في واجهات الـ RTL.',
      },
      desc: 'ارتفاع السطر العربي، سلامة اتصال الحروف، عكس الأسهم، وعزل النصوص ثنائية الاتجاه.',
      definition:
        'محور عربي مخصّص يعالج أبرز تحديات الوصولية اليومية في واجهات اليمين-إلى-اليسار (RTL) والنص العربي، مثل ارتفاع السطر والتشكيل وتباعد الأحرف والاتجاه المزدوج (BiDi) وتنسيق النماذج.',
      focusAreas: [
        'فصل ارتفاع السطر العربي عن اللاتيني (Arabic Line Height)',
        'تجنّب تقطّع الحروف العربية بسبب تباعد الأحرف (Letter Spacing)',
        'عكس الأسهم ومسارات التنقّل والخطوات في RTL',
        'عزل الأرقام والأكواد والنصوص الإنجليزية المختلطة (BiDi)',
        'المحاذاة لليمين مقابل الضبط الكامل وتنسيق أيقونات النماذج',
      ],
      outcomes: [
        'ضبط Design Tokens خاصة بالنص العربي لراحة القراءة دون تداخل التشكيل والحروف.',
        'اكتشاف أخطاء عكس الاتجاه وتداخل الأيقونات وتبعثر الأرقام في الواجهات المعرّبة.',
        'بناء واجهات عربية أصيلة وسهلة القراءة متوافقة مع WCAG 2.2 وخصائص CSS المنطقية.',
      ],
    },
    {
      id: 'ux-writing',
      ar: 'كتابة تجربة المستخدم (UX Writing)',
      en: 'UX Writing & Microcopy',
      count: 20,
      duration: '8 دقائق',
      desc: 'وضوح الروابط والأزرار، رسائل الأخطاء البناءة، بساطة اللغة، النصوص البديلة، وصيغ المخاطبة الشاملة.',
      definition:
        'محور متكامل يركّز على جودة النصوص التفاعلية (Microcopy) ومعايير WCAG النصية، من تسمية الروابط والأزرار ورسائل الخطأ والإرشادات، إلى بساطة اللغة والاتساق والنصوص البديلة وحالات الفراغ والمخاطبة الشاملة بالعربية.',
      focusAreas: [
        'وضوح الروابط والأزرار الوصفية (Link Purpose & Labels)',
        'النماذج ورسائل الخطأ البناءة والتعليمات المسبقة',
        'الاتساق في التسمية وبساطة اللغة وتوضيح الاختصارات',
        'النصوص البديلة للأيقونات والصور الزخرفية وعناوين الصفحات',
        'وسم اللغات الأجنبية (lang) وصيغ المخاطبة العربية المرنة والحالات الفارغة',
      ],
      outcomes: [
        'صياغة روابط وأزرار وصفية واضحة تغني عن عبارات «اقرأ المزيد» و«اضغط هنا» و«نعم/لا».',
        'كتابة رسائل خطأ وتعليمات نماذج تساعد المستخدم على التصحيح والوقاية من الأخطاء المكلفة.',
        'تطبيق بساطة اللغة والاتساق والشمول اللغوي العربي والنصوص البديلة الدقيقة لقارئات الشاشة.',
      ],
    },
    {
      id: 'ai-chatbots',
      ar: 'واجهات الذكاء الاصطناعي والمحادثات',
      en: 'AI & Chatbots Accessibility',
      count: 6,
      duration: '4 دقائق',
      desc: 'تمييز المتحدثين، إيقاف التوليد، إعلان الردود لقارئ الشاشة، وشفافية المصادر.',
      definition:
        'محور عصري يواكب #عام_الذكاء_الاصطناعي ويركّز على تصميم محادثات ومساعدين أذكياء متاحين للجميع عبر تمييز المتحدثين، التحكّم بتدفّق النص، إعلان الردود بهدوء لقارئ الشاشة، وتوثيق المصادر.',
      focusAreas: [
        'تمييز رسائل المستخدم عن المساعد الذكي بغير اللون والموقع',
        'زر إيقاف توليد الرد المتدفّق (Stop Generating)',
        'استخدام aria-live="polite" بدل المقاطعة المستمرة',
        'إتاحة أزرار النسخ والتقييم للوحة المفاتيح واللمس',
        'شفافية الذكاء الاصطناعي وتوثيق المصادر ووضوح حقل الإدخال',
      ],
      outcomes: [
        'بناء واجهات محادثة ذكية مريحة لقارئات الشاشة ولوحة المفاتيح دون تشويش.',
        'تطبيق مبادئ الشفافية وتوثيق المصادر وإعطاء المستخدم تحكّماً كاملاً بتدفّق الردود.',
      ],
    },
    {
      id: 'cognitive-adhd',
      ar: 'الوصولية المعرفية وتخفيف التشتّت',
      en: 'Cognitive & ADHD-Friendly UX',
      count: 6,
      duration: '4 دقائق',
      desc: 'تقسيم النماذج لخطوات، تقليل المشتّتات، تجزئة النص، وتجنّب تكرار الإدخال.',
      definition:
        'يهدف هذا المحور إلى تقليل العبء الذهني والتوتر على ذوي تشتّت الانتباه (ADHD) وعسر القراءة وكبار السن، عبر تجارب هادئة وواضحة ومقسّمة إلى خطوات صغيرة.',
      focusAreas: [
        'تقسيم النماذج الطويلة إلى خطوات مرقّمة',
        'تجنّب النوافذ المنبثقة والإشعارات المتزامنة',
        'تجزئة المحتوى في نقاط قصيرة بدل جدران النص',
        'توضيح الوقت والمستندات المطلوبة قبل البدء',
        'تجنّب تكرار إدخال البيانات (WCAG 2.2 — 3.3.7) وإشعارات غير متلاشية',
      ],
      outcomes: [
        'تحويل النماذج والصفحات المرهقة إلى تجارب هادئة وسريعة الاستيعاب.',
        'تطبيق معايير W3C COGA وWCAG 2.2 للذاكرة والانتباه في المنتجات اليومية.',
      ],
    },
    {
      id: 'dark-mode-contrast',
      ar: 'الوضع الداكن والتباين العالي',
      en: 'Dark Mode & High Contrast',
      count: 6,
      duration: '4 دقائق',
      desc: 'تباين النصوص والأزرار والحدود وألوان الأخطاء والشعارات في الوضع الليلي والتباين العالي.',
      definition:
        'يركّز هذا المحور على أبرز أخطاء تصميم الوضع الداكن (Dark Mode) ووضع التباين العالي للنظام (Forced Colors)، لضمان راحة العين ووضوح كل عنصر وزر وحدّ وشعار.',
      focusAreas: [
        'تباين النصوص المريح وتجنّب البهتان ووهج العين',
        'تمييز حدود البطاقات وحقول الإدخال دون الاعتماد على الظلال',
        'تكييف ألوان الأزرار ورسائل الخطأ للخلفيات الداكنة',
        'توفير نسخ فاتحة واضحة للشعارات والأيقونات',
        'التوافق مع وضع التباين العالي للنظام (Forced Colors)',
      ],
      outcomes: [
        'تصميم وضع داكن حقيقي متوافق مع WCAG 2.2 لا مجرد عكس عشوائي للألوان.',
        'ضمان ثبات حدود الأزرار وحلقات التركيز حتى في أوضاع التباين العالي للأنظمة.',
      ],
    },
    {
      id: 'ecommerce-checkout',
      ar: 'التجارة الإلكترونية والدفع',
      en: 'E-Commerce & Checkout A11y',
      count: 6,
      duration: '4 دقائق',
      desc: 'تسمية الألوان، وضوح أسعار الخصم، إشعارات السلة، المقاسات، وملخّص الفاتورة.',
      definition:
        'يتناول هذا المحور رحلة التسوّق والدفع الإلكتروني من صفحة المنتج حتى إتمام الشراء، لإزالة العوائق التي تمنع المتسوقين من اختيار الألوان والمقاسات وفهم الأسعار وإتمام الطلب بثقة.',
      focusAreas: [
        'إظهار أسماء الألوان نصياً بجانب دوائر الألوان',
        'توضيح السعر الحالي والسعر السابق لقارئ الشاشة',
        'إشعارات الحالة الفورية عند الإضافة إلى السلة',
        'مقاسات أزرار تعديل الكمية وتوضيح نفاد المقاسات',
        'شفافية ملخّص الفاتورة وخيار التعديل قبل الدفع',
      ],
      outcomes: [
        'اكتشاف العوائق الخفية التي تسبّب تخلّي المتسوقين عن السلة أو ارتكاب أخطاء شراء.',
        'بناء متاجر إلكترونية شاملة ترفع الرضا والمبيعات مع التوافق الكامل مع WCAG 2.2.',
      ],
    },
    {
      id: 'dataviz-dashboards',
      ar: 'البيانات ولوحات التحكم',
      en: 'Data Viz & Dashboards A11y',
      count: 6,
      duration: '4 دقائق',
      desc: 'الخطوط والأنماط الآمنة لعمى الألوان، اتجاه مؤشرات KPI، محاذاة الأرقام، وجداول الجوال.',
      definition:
        'يركّز هذا المحور على جعل الرسوم البيانية ومؤشرات الأداء (KPIs) ولوحات التحكم مفهومة للجميع عبر التسميات المباشرة والأنماط المميّزة ومحاذاة الأرقام والبدائل الجدولية.',
      focusAreas: [
        'تمييز الخطوط البيانية بالأنماط والأشكال والتسميات المباشرة',
        'لوحات حالة آمنة لعمى الألوان مع نصوص صريحة',
        'إبراز اتجاه مؤشرات KPI بالسهم والإشارة والنص',
        'توحيد ومحاذاة الأرقام المالية (tabular-nums)',
        'تكييف الجداول العريضة للجوال وتوفير بديل جدول/CSV للرسوم',
      ],
      outcomes: [
        'تصميم لوحات تحكم ورسوم بيانية واضحة حتى بدون الاعتماد على اللون وحده.',
        'إتاحة البيانات المعقّدة على الجوال ولمستخدمي قارئات الشاشة ببدائل جدولية نظيفة.',
      ],
    },
    {
      id: 'mobile-app-a11y',
      ar: 'الوصولية في تطبيقات الجوال',
      en: 'Mobile App Accessibility',
      count: 6,
      duration: '4 دقائق',
      desc: 'تسمية شريط التنقل السفلي، تكبير خط النظام، لوحة المفاتيح، بدائل السحب، وإغلاق القوائم.',
      definition:
        'محور تطبيقي يعالج أبرز تحديات الوصولية اليومية في تطبيقات iOS وAndroid، مثل شريط التنقل السفلي وتكبير خط النظام (Dynamic Type) وعدم حجب الأزرار بلوحة المفاتيح وبدائل السحب.',
      focusAreas: [
        'إرفاق تسميات نصية لأيقونات شريط التنقل السفلي',
        'دعم تكبير خط النظام (Dynamic Type) دون قصّ النصوص',
        'رفع أزرار الإجراء فوق لوحة المفاتيح الافتراضية',
        'بدائل النقرة الواحدة لإيماءات السحب (Swipe) واللوحات السفلية',
        'دعم الاتجاهين الطولي والعرضي في التطبيقات',
      ],
      outcomes: [
        'رصد الأخطاء الشائعة في تطبيقات الهواتف الذكية التي تعيق الملايين يومياً.',
        'تصميم تجارب جوال مرنة ومريحة للمس والقراءة والتكبير والاستخدام بيد واحدة.',
      ],
    },
  ];

  /* لوحة الصدارة الاحتياطية (فارغة — تعرض نتائج اللاعبين الحقيقيين فقط) */
  const DEFAULT_LEADERBOARD = [];

  const STORAGE_KEY = 'accessibility_game_leaderboard_v2';
  const PROGRESS_STORAGE_KEY = 'accessibility_game_progress_v1';
  const PLAYER_NAME_STORAGE_KEY = 'accessibility_game_player_name_v1';
  const REPLAY_COOLDOWN_MS = 24 * 60 * 60 * 1000; /* 24 ساعة */
  const PUBLIC_GAME_URL = 'https://accessibility-game.up.railway.app';
  const VIEW_LABELS = {
    home: 'الصفحة الرئيسية',
    challenges: 'صفحة التحديات',
    events: 'الفعاليات الجماعية',
    play: 'ساحة التحدّي',
    blog: 'المقالات',
    leaderboard: 'لوحة الصدارة',
    profile: 'ملفي وإنجازاتي',
  };

  /* مقالات المدونة الافتراضية (تُحدَّث ديناميكياً من ملف blog-data.json) */
  const FALLBACK_BLOG_ARTICLES = [
    {
      slug: 'wcag-3',
      featured: true,
      category: 'standards',
      categoryLabel: 'معايير W3C',
      date: 'نوفمبر 2026',
      readTime: '5 دقائق قراءة',
      title: 'متى يصدر معيار WCAG 3.0؟ وما أبرز التغييرات الجذرية فيه؟',
      excerpt:
        'دليل شامل حول الجدول الزمني المتوقع لإصدار WCAG 3.0، وآخر تحديثات مسودة W3C، وكيف ينتقل بنا من قواعد «نجاح/فشل» التقليدية إلى نموذج النتائج وقياس التباين الحديث APCA.',
      calloutTitle: 'الخلاصة السريعة حول موعد الإصدار',
      calloutText:
        'لا يزال معيار WCAG 3.0 في مرحلة مسودة العمل (W3C Working Draft) مع أحدث تحديث رئيسي نُشر في سبتمبر 2026، وتُقدَّر التوصية الرسمية النهائية (W3C Recommendation) حول عام 2028 أو ما بعده. وحتى صدوره، يظل WCAG 2.2 AA هو المعيار العملي والقانوني المعتمد.',
      sections: [
        {
          heading: 'متى يتم إصدار WCAG 3.0 رسمياً؟',
          paragraphs: [
            'تعمل مجموعة إرشادات الوصولية (AGWG) في اتحاد الويب العالمي W3C على تطوير معيار WCAG 3.0 ليكون الجيل القادم الذي يخلف سلسلة WCAG 2.x تدريجياً.',
            'شهد عام 2026 تحديثين بارزين لمسودة العمل (في مارس ثم سبتمبر 2026)، لكن المعيار لم يصل بعد إلى مرحلة الاعتماد النهائي. وتشير تقديرات خبراء الوصولية إلى أن الاعتماد الرسمي النهائي متوقع قرابة عام 2028 أو لاحقاً، ولذلك لا يُعدّ حالياً متطلباً قانونياً ملزماً في أي دولة.',
          ],
        },
        {
          heading: 'أبرز التغييرات والمزايا الجديدة في WCAG 3.0',
          paragraphs: [
            'لا يقتصر WCAG 3.0 على إضافة معايير جديدة فحسب، بل يُعيد تصميم فلسفة قياس الوصولية الرقمية بالكامل لتكون أكثر واقعية وشمولاً:',
          ],
          points: [
            {
              label: 'التحوّل إلى «النتائج والمتطلبات» (Outcomes & Requirements):',
              text: 'بدلاً من معايير النجاح الثنائية الصارمة (ناجح/فاشل)، يركّز المعيار على النتيجة التي يختبرها المستخدم فعلياً، ويقسّم البنود إلى متطلبات أساسية (Core) وأخرى إضافية (Supplemental) مع طرق تطبيق مخصصة لكل تقنية.',
            },
            {
              label: 'وسوم شدّة الأثر (Severity Tags):',
              text: 'تصنيف تأثير العوائق على المستخدم إلى درجات واضحة: الضرر الجسدي (Physical Harm)، والمخاطرة (Risk)، والعائق الكامل (Barrier)، والاحتكاك (Friction) لمساعدة الفرق على ترتيب أولويات الإصلاح.',
            },
            {
              label: 'نموذج امتثال وتقارير أكثر مرونة:',
              text: 'طوّرت مسودات 2026 النموذج ليعتمد خط أساس موحّداً للامتثال عند استيفاء المتطلبات الأساسية، مع استخدام مستويات (برونزي / فضي / ذهبي) كإطار للإفصاح عن التقدّم، وإضافة «التأكيدات» (Assertions) لتوثيق اختبارات المستخدمين والعمليات الداخلية.',
            },
            {
              label: 'نطاق أوسع يتجاوز صفحات الويب التقليدية:',
              text: 'صُمِّم ليشمل تطبيقات الويب، وتطبيقات الهواتف الذكية، وأدوات التأليف، والواقع الافتراضي والمعزّز (VR/AR)، وتقنيات إنترنت الأشياء.',
            },
            {
              label: 'ثورة في قياس التباين (APCA) والوصولية الإدراكية:',
              text: 'يوسّع المعيار التغطية للصعوبات الإدراكية والتعلمية وضعف البصر، ويستكشف نماذج تباين حديثة مثل APCA التي تأخذ في الاعتبار حجم الخط وسماكته وإدراك العين البشرية الحقيقي.',
            },
          ],
        },
        {
          heading: 'ماذا تفعل الفرق الرقمية اليوم؟',
          paragraphs: [
            'ينصح خبراء W3C بعدم الانتظار حتى صدور WCAG 3.0؛ فالالتزام الكامل بمعيار WCAG 2.2 (المستوى AA) وتطبيق البنية الدلالية السليمة اليوم هو أفضل أساس يضمن انتقالاً سلساً وسريعاً للمعيار الجديد عند اعتماده.',
          ],
        },
      ],
      takeawayTitle: 'كيف ترتبط لعبتنا بهذا المستقبل؟',
      takeawayText:
        'تغطي التحديات العشرة في «تحدّي الوصولية» الركائز الجوهرية في WCAG 2.2 التي تشكّل حجر الأساس للمتطلبات الأساسية في WCAG 3.0 — خصوصاً التركيز التفاعلي، وتقليل العوائق في النماذج، وتباين النصوص.',
    },
    {
      slug: 'ai-and-accessibility',
      featured: false,
      category: 'ai',
      categoryLabel: 'الذكاء الاصطناعي',
      date: 'نوفمبر 2026',
      readTime: '4 دقائق قراءة',
      title: 'كيف يُعيد الذكاء الاصطناعي التوليدي تشكيل الوصولية الرقمية؟',
      excerpt:
        'نظرة على أحدث مسودات W3C حول وصولية الذكاء الاصطناعي وتعلّم الآلة، ودور نماذج الرؤية واللغة (VLMs) في وصف الرسوم البيانية، والفرق الجوهري بين أدوات المطورين الذكية والإضافات السطحية.',
      calloutTitle: 'الذكاء الاصطناعي كشريك لا كبديل',
      calloutText:
        'في عام الذكاء الاصطناعي 2026، يتجه البحث العلمي نحو دمج الذكاء الاصطناعي داخل بيئة التطوير والتأليف (Shift-Left) لإنتاج شيفرة متاحة من البداية، بدلاً من محاولة ترقيع المواقع بعد نشرها.',
      sections: [
        {
          heading: 'أبرز الاختراقات العلمية الحديثة',
          paragraphs: [
            'تجاوزت تطبيقات الذكاء الاصطناعي في الوصولية مجرد التحقق الآلي من وجود النص البديل، لتدخل مجالات أكثر عمقاً وتأثيراً:',
          ],
          points: [
            {
              label: 'النماذج متعددة الوسائط (VLMs) للرسوم البيانية المعقّدة:',
              text: 'أصبحت قادرة على توليد وصف سياقي دقيق للخرائط والمخططات والصور التعليمية، مع أبحاث متقدمة لمنع الهلوسة وضمان إيجاز الوصف لقارئات الشاشة.',
            },
            {
              label: 'التفاعل المبني على القصد (Intent-Based Navigation):',
              text: 'بدلاً من إجبار ذوي الإعاقات الحركية على التنقل عبر عشرات العناصر البرمجية، تتيح النماذج الحديثة تنفيذ أوامر طبيعية مباشرة مع احترام واجهات الوصولية البرمجية.',
            },
            {
              label: 'تحذير W3C من «الإضافات السطحية» (AI Overlays):',
              text: 'يؤكد الباحثون أن أدوات الترقيع التلقائية فوق المواقع غير المتاحة لا تحقق الامتثال الحقيقي، وأن القيمة الكبرى تكمن في دمج الذكاء الاصطناعي في أدوات التصميم وأنظمة إدارة المحتوى.',
            },
          ],
        },
      ],
      takeawayTitle: 'خلاصة بحثية',
      takeawayText:
        'أقوى استخدام للذكاء الاصطناعي في الوصولية هو تمكين المصممين والمطورين من اكتشاف العوائق وإصلاحها أثناء البناء، مع إبقاء الإنسان وتجارب المستخدمين الحقيقيين في قلب التقييم.',
    },
    {
      slug: 'apca-contrast-science',
      featured: false,
      category: 'research',
      categoryLabel: 'أبحاث وتقنيات',
      date: 'أكتوبر 2026',
      readTime: '4 دقائق قراءة',
      title: 'خوارزمية APCA وعلم تباين الألوان: لماذا لا تكفي نسبة 4.5:1 وحدها؟',
      excerpt:
        'كيف طوّر علماء البصريات نموذجاً إدراكياً جديداً يحسب قابلية القراءة بناءً على سماكة الخط وحجمه وقطبية الخلفية (الوضع الفاتح مقابل الداكن).',
      calloutTitle: 'ما هي APCA؟',
      calloutText:
        'اختصاراً لـ Accessible Perceptual Contrast Algorithm، وهي خوارزمية حديثة قيد الدراسة ضمن جهود WCAG 3.0 لتجاوز القيود الرياضية في معادلة التباين القديمة.',
      sections: [
        {
          heading: 'لماذا احتاج العلم إلى معادلة تباين جديدة؟',
          paragraphs: [
            'اعتمدت معايير WCAG 2.x على نسبة تباين ثابتة (مثل 4.5:1 للنص العادي) لا تفرّق بين نص أبيض على خلفية داكنة أو نص داكن على خلفية فاتحة، ولا تأخذ سماكة الخط بالحسبان بشكل دقيق.',
            'أثبتت الأبحاث البصرية الحديثة أن العين البشرية تدرك التباين بصورة مختلفة تبعاً لثلاثة عوامل مجتمعة: سطوع الخلفية مقابل النص (Polarity)، ووزن الخط (Font Weight)، وحجم الحروف.',
          ],
          points: [
            {
              label: 'التمييز بين الوضع الفاتح والداكن:',
              text: 'تراعي APCA أن التوهج البصري (Halation) في الوضع الداكن يجعل بعض الألوان تبدو أصعب قراءة مما توحي به المعادلة القديمة.',
            },
            {
              label: 'تقييم متدرّج لقيمة Lc:',
              text: 'تُعبّر الخوارزمية عن النتيجة بقيمة تباين إدراكي (مثل Lc 60 أو Lc 75) مرتبطة مباشرة بجدول مقاس وسماكة الخط.',
            },
          ],
        },
      ],
      takeawayTitle: 'تطبيق عملي اليوم',
      takeawayText:
        'يمكنك التحقق من التباين بمعيار WCAG 2.2 (للامتثال الرسمي) مع استخدام حاسبات APCA كفحص إضافي لضمان راحة العين خاصة في الوضع الداكن والخطوط الرفيعة.',
    },
    {
      slug: 'cognitive-and-xr-accessibility',
      featured: false,
      category: 'research',
      categoryLabel: 'أبحاث وتقنيات',
      date: 'أكتوبر 2026',
      readTime: '3 دقائق قراءة',
      title: 'الوصولية الإدراكية والواقع الممتد (XR): آفاق الأبحاث الحديثة',
      excerpt:
        'كيف تساعد تقنيات التكيّف الشخصي (WAI-Adapt) وتبسيط الواجهات وخرائط الفضاء ثلاثي الأبعاد في جعل المستقبل الرقمي متاحاً للجميع.',
      calloutTitle: 'الوصولية ليست بصرية وحركية فقط',
      calloutText:
        'تشير أحدث أوراق W3C إلى أن تخفيف العبء الإدراكي وتخصيص واجهة القراءة يُعدّ من أسرع مجالات أبحاث الوصولية نمواً وتأثيراً.',
      sections: [
        {
          heading: 'اتجاهان يقودان أبحاث المستقبل',
          paragraphs: [
            'تركّز المختبرات البحثية ومجموعات العمل العالمية حالياً على فتح آفاق جديدة لفئتين طالما واجهتا عوائق رقمية صامتة:',
          ],
          points: [
            {
              label: 'التخصيص الإدراكي وتبسيط اللغة (WAI-Adapt):',
              text: 'إتاحة أدوات متصفح ذكية تسمح للمستخدم بتقليل المشتتات، أو إظهار رموز مساعدة مألوفة بجانب الأزرار، أو تلخيص النصوص المعقّدة دون فقدان المعنى.',
            },
            {
              label: 'تمثيل دلالي لبيئات الواقع الممتد (XR):',
              text: 'تحويل الكائنات ثلاثية الأبعاد والصوت المكاني إلى عقد دلالية مفهومة لقارئات الشاشة وأجهزة الإدخال البديلة حتى لا يُستبعد أحد من تجارب الحوسبة المكانية.',
            },
          ],
        },
      ],
      takeawayTitle: 'قاعدة ذهبية في التصميم الشامل',
      takeawayText:
        'الوضوح، وتقليل التشتيت، واللغة البسيطة، والاتساق في التنقل ليست مجرد مزايا لذوي الصعوبات الإدراكية — بل ترفع جودة التجربة لكل مستخدم.',
    },
  ];

  /* عناصر DOM */
  const viewSections = document.querySelectorAll('[data-view]');
  const viewLinks = document.querySelectorAll('[data-view-link]');
  const liveAnnouncer = document.getElementById('live-announcer');

  const menuToggleBtn = document.getElementById('menu-toggle');
  const primaryNav = document.getElementById('primary-nav');
  const headerAuthEl = document.getElementById('header-auth');
  const breadcrumbBar = document.getElementById('breadcrumb-bar');
  const breadcrumbList = document.getElementById('breadcrumb-list');

  const topicsGrid = document.getElementById('topics-grid');
  const challengesGrid = document.getElementById('challenges-grid');

  const blogListContainer = document.getElementById('blog-list-container');
  const newsletterBanner = document.getElementById('newsletter-banner');
  const blogGrid = document.getElementById('blog-grid');
  const blogCount = document.getElementById('blog-count');
  const blogFilterButtons = document.querySelectorAll('[data-blog-filter]');
  const blogReader = document.getElementById('blog-reader');
  const blogArticleContent = document.getElementById('blog-article-content');
  const blogBackBtn = document.getElementById('blog-back-btn');

  const leaderboardBody = document.getElementById('leaderboard-body');
  const leaderboardCount = document.getElementById('leaderboard-count');
  const filterButtons = document.querySelectorAll('[data-filter]');

  const playTopicMeta = document.getElementById('play-topic-meta');
  const playHeading = document.getElementById('play-heading');
  const playSubtitle = document.getElementById('play-subtitle');
  const playShellCard = document.getElementById('play-shell-card');

  const dialogBackdrop = document.getElementById('start-dialog-backdrop');
  const dialogBox = document.getElementById('dialog-box');
  const dialogMeta = document.getElementById('dialog-meta');
  const dialogTitle = document.getElementById('dialog-title');
  const dialogDesc = document.getElementById('dialog-desc');
  const dialogRichBody = document.getElementById('dialog-rich-body');
  const dialogStartTopicBtn = document.getElementById('dialog-start-topic-btn');
  const dialogStartTopicLabel = document.getElementById('dialog-start-topic-label');
  const dialogCloseBtn = document.getElementById('dialog-close-btn');
  const dialogConfirmBtn = document.getElementById('dialog-confirm-btn');
  const dialogLeaderboardBtn = document.getElementById('dialog-leaderboard-btn');
  const dialogExternalLink = document.getElementById('dialog-external-link');
  const dialogExternalLinkText = document.getElementById('dialog-external-link-text');

  let blogArticles = FALLBACK_BLOG_ARTICLES;
  let activeFilter = 'all';
  let activeBlogFilter = 'all';
  let activeTopicInDialog = null;
  let lastFocusedBeforeDialog = null;
  let lastFocusedArticleTrigger = null;
  let activeCooldownTimerId = null;
  let activeRoundTimerId = null;

  /* حالة المصادقة (Google / LinkedIn) */
  let currentUser = null;
  let authLoaded = false;
  let authProviders = { google: false, linkedin: false };
  let authErrorCode = '';

  const AUTH_ERROR_MESSAGES = {
    google_not_configured:
      'تسجيل الدخول بحساب Google غير مفعّل بعد على الخادم (يتطلب إضافة GOOGLE_CLIENT_ID و GOOGLE_CLIENT_SECRET في إعدادات Railway).',
    linkedin_not_configured:
      'تسجيل الدخول عبر LinkedIn غير مفعّل بعد على الخادم (يتطلب إضافة LINKEDIN_CLIENT_ID و LINKEDIN_CLIENT_SECRET في إعدادات Railway).',
    google_failed: 'تعذّر إتمام تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.',
    linkedin_failed: 'تعذّر إتمام تسجيل الدخول عبر LinkedIn. يرجى المحاولة مرة أخرى.',
  };

  function readAndClearAuthError() {
    const params = new URLSearchParams(window.location.search);
    const err = params.get('authError') || '';
    if (err) {
      authErrorCode = err;
      const cleanUrl = `${window.location.pathname}${window.location.hash}`;
      history.replaceState(null, '', cleanUrl);
    }
  }

  function buildOAuthButtonsHtml(returnHash) {
    const encodedReturn = encodeURIComponent(returnHash || window.location.hash || '#challenges');
    return `
      <div class="oauth-buttons">
        <a href="/auth/google?returnTo=${encodedReturn}" class="oauth-btn oauth-btn-google">
          <span class="oauth-icon-wrap" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              <path fill="none" d="M0 0h48v48H0z"/>
            </svg>
          </span>
          <span class="oauth-btn-text">تسجيل الدخول باستخدام Google</span>
        </a>
        <a href="/auth/linkedin?returnTo=${encodedReturn}" class="oauth-btn oauth-btn-linkedin">
          <span class="oauth-icon-wrap" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path fill="#FFFFFF" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
            </svg>
          </span>
          <span class="oauth-btn-text">تسجيل الدخول باستخدام LinkedIn</span>
        </a>
      </div>
    `;
  }

  function openSignInDialog(customReturnHash) {
    const currentHash = window.location.hash || '#home';
    const returnHash =
      typeof customReturnHash === 'string' && customReturnHash.startsWith('#')
        ? customReturnHash
        : currentHash === '' || currentHash === '#' || currentHash === '#home'
          ? '#profile'
          : currentHash;
    const errorHtml =
      authErrorCode && AUTH_ERROR_MESSAGES[authErrorCode]
        ? `<div class="auth-alert" role="alert"><p>${escapeHtml(AUTH_ERROR_MESSAGES[authErrorCode])}</p></div>`
        : '';

    openDialog({
      title: 'تسجيل الدخول',
      desc: 'سجّل دخولك عبر Google أو LinkedIn لحفظ نتائجك في لوحة الصدارة وعرض خريطة مهاراتك في «ملفي وإنجازاتي» (وفق معيار المصادقة الميسّرة WCAG 3.3.8).',
      richHtml: `${errorHtml}${buildOAuthButtonsHtml(returnHash)}`,
      showLeaderboardAction: false,
    });
  }

  function renderHeaderAuth() {
    if (!headerAuthEl) return;

    if (currentUser) {
      const initial = escapeHtml((currentUser.name || 'م').trim().charAt(0));
      const avatarHtml =
        currentUser.avatarUrl && isSafeHttpUrl(currentUser.avatarUrl)
          ? `<img src="${escapeHtml(currentUser.avatarUrl)}" alt="" class="user-avatar" referrerpolicy="no-referrer">`
          : `<span class="user-avatar" aria-hidden="true">${initial}</span>`;

      const adminLinkHtml = currentUser.isAdmin
        ? '<a href="/owner" class="user-admin-link" title="لوحة المدير">لوحة المدير</a>'
        : '';

      headerAuthEl.innerHTML = `
        <div class="user-chip">
          <a href="#profile" class="user-profile-link" id="header-profile-link" title="ملفي وإنجازاتي">
            ${avatarHtml}
            <span class="user-chip-name">${escapeHtml(currentUser.name)}</span>
          </a>
          ${adminLinkHtml}
          <button type="button" class="user-logout-btn" id="header-logout-btn">خروج</button>
        </div>
      `;

      const profileLink = headerAuthEl.querySelector('#header-profile-link');
      if (profileLink) {
        profileLink.addEventListener('click', (e) => {
          e.preventDefault();
          setActiveView('profile', { updateHash: true, moveFocus: true });
        });
      }

      const logoutBtn = headerAuthEl.querySelector('#header-logout-btn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
          try {
            await fetch('/api/auth/logout', { method: 'POST' });
          } catch {
            /* تجاهل أخطاء الشبكة */
          }
          currentUser = null;
          renderHeaderAuth();
          if (
            window.location.hash.startsWith('#play/') ||
            window.location.hash === '#profile' ||
            window.location.hash.startsWith('#u/') ||
            window.location.hash.startsWith('#blog/')
          ) {
            syncViewFromHash();
          }
          announce('تم تسجيل الخروج بنجاح');
        });
      }
      renderNewsletterBanner();
      return;
    }

    headerAuthEl.innerHTML = `
      <button type="button" class="header-login-btn" id="header-login-btn">تسجيل الدخول</button>
    `;
    const loginBtn = headerAuthEl.querySelector('#header-login-btn');
    if (loginBtn) {
      loginBtn.addEventListener('click', () => openSignInDialog());
    }
    renderNewsletterBanner();
  }

  async function loadAuthState() {
    readAndClearAuthError();
    try {
      const response = await fetch('/api/auth/me', { cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        currentUser = data.user || null;
        if (data.providers) {
          authProviders = data.providers;
        }
      }
    } catch {
      /* عند التشغيل بدون خادم */
    } finally {
      authLoaded = true;
      renderHeaderAuth();
      if (currentUser) {
        syncCompletedTopicsToServer().catch(() => {});
      }
      if (
        window.location.hash.startsWith('#play/') ||
        window.location.hash === '#profile' ||
        window.location.hash.startsWith('#u/') ||
        window.location.hash.startsWith('#blog/')
      ) {
        syncViewFromHash();
      } else if (authErrorCode && AUTH_ERROR_MESSAGES[authErrorCode]) {
        openSignInDialog();
      }
    }
  }

  /* مزامنة تلقائية لأي محور مكتمل محلياً ولم يُحفظ بعد في لوحة الصدارة على الخادم */
  let isSyncingCompletedTopics = false;
  async function syncCompletedTopicsToServer() {
    if (!currentUser || isSyncingCompletedTopics) return;
    const progress = loadTopicProgress();
    const completedLocally = WCAG_TOPICS.filter((t) => {
      const st = progress[t.id];
      return st && (st.finished === true || Number(st.completed || 0) >= Number(t.count || 1));
    });
    if (completedLocally.length === 0) return;

    isSyncingCompletedTopics = true;
    try {
      const profileRes = await fetch('/api/profile/me', { cache: 'no-store' });
      if (!profileRes.ok) return;
      const profileData = await profileRes.json().catch(() => ({}));
      const serverTopics =
        profileData && profileData.topicScores && typeof profileData.topicScores === 'object'
          ? profileData.topicScores
          : {};

      let syncedAny = false;
      for (const topic of completedLocally) {
        if (serverTopics[topic.id]) continue;
        const st = progress[topic.id];
        const total = Math.max(1, Number(topic.count || 1));
        const correct = Math.max(0, Math.min(total, Number(st.correctCount || 0)));
        const errors = Math.max(0, total - correct);
        const accuracy = Math.round((correct / total) * 100);
        const durationMs = Math.max(50, Math.round(Number(st.elapsedMs) || total * 12_000));
        const durationSeconds = Number((durationMs / 1000).toFixed(2));
        const score = Math.max(0, Math.round(Number(st.score || 0)));

        const result = await submitScoreToLeaderboard({
          name: currentUser.name,
          topicId: topic.id,
          topic: topic.ar,
          accuracy,
          errors,
          durationSeconds,
          durationMs,
          score,
        });
        if (result.ok && result.mode === 'server') {
          saveTopicProgress(topic.id, {
            savedToLeaderboard: true,
            savedPlayerName: currentUser.name,
          });
          syncedAny = true;
        }
      }

      if (syncedAny) {
        await renderLeaderboard(activeFilter);
        if (
          window.location.hash === '#profile' &&
          window.ProfileModule &&
          typeof window.ProfileModule.openMyProfile === 'function'
        ) {
          window.ProfileModule.openMyProfile();
        }
      }
    } catch {
      /* تجاهل أخطاء الشبكة المؤقتة */
    } finally {
      isSyncingCompletedTopics = false;
    }
  }

  function clearCooldownTimer() {
    if (activeCooldownTimerId !== null) {
      window.clearInterval(activeCooldownTimerId);
      activeCooldownTimerId = null;
    }
  }

  function clearRoundTimer() {
    if (activeRoundTimerId !== null) {
      window.clearInterval(activeRoundTimerId);
      activeRoundTimerId = null;
    }
  }

  function formatTimerClock(totalMs) {
    const safeMs = Math.max(0, Math.round(Number(totalMs) || 0));
    const mins = Math.floor(safeMs / 60_000);
    const secs = Math.floor((safeMs % 60_000) / 1000);
    const centis = Math.floor((safeMs % 1000) / 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
  }

  function getSavedPlayerName() {
    try {
      return localStorage.getItem(PLAYER_NAME_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  }

  function savePlayerName(name) {
    try {
      localStorage.setItem(PLAYER_NAME_STORAGE_KEY, name);
    } catch {
      /* تجاهل أخطاء التخزين */
    }
  }

  function loadTopicProgress() {
    try {
      const saved = localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      /* تجاهل أخطاء التخزين في الوضع الخاص */
    }
    return {};
  }

  function saveTopicProgress(topicId, data) {
    const progress = loadTopicProgress();
    progress[topicId] = {
      started: true,
      currentIndex: 0,
      completed: 0,
      correctCount: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      elapsedMs: 0,
      answers: [],
      completedAt: null,
      finished: false,
      savedToLeaderboard: false,
      ...(progress[topicId] || {}),
      ...data,
    };
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      /* تجاهل أخطاء التخزين في الوضع الخاص */
    }
    return progress[topicId];
  }

  function markTopicStarted(topicId) {
    const existing = loadTopicProgress()[topicId];
    if (existing) return existing;
    return saveTopicProgress(topicId, { started: true, completed: 0, elapsedMs: 0, answers: [] });
  }

  function resetTopicProgress(topicId) {
    clearCooldownTimer();
    return saveTopicProgress(topicId, {
      started: true,
      currentIndex: 0,
      completed: 0,
      correctCount: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      elapsedMs: 0,
      answers: [],
      completedAt: null,
      finished: false,
      savedToLeaderboard: false,
      savedPlayerName: '',
    });
  }

  function formatDurationAr(totalSeconds) {
    const raw = Number(totalSeconds);
    if (!Number.isFinite(raw) || raw <= 0) return '0.00 ث';
    const safe = Math.max(0.05, raw);
    const minutes = Math.floor(safe / 60);
    const rem = Number((safe - minutes * 60).toFixed(2));
    const remStr = rem.toFixed(2);
    if (minutes === 0) return `${remStr} ث`;
    return `${minutes} د ${remStr} ث`;
  }

  function formatTopicsCompletedAr(count) {
    if (count === 1) return 'محور واحد';
    if (count === 2) return 'محوران';
    return `${count} محاور`;
  }

  function formatErrorsAr(errors) {
    const count = Math.max(0, Number(errors) || 0);
    if (count === 0) return 'بلا أخطاء';
    if (count === 1) return 'خطأ واحد';
    if (count === 2) return 'خطآن';
    return `${count} أخطاء`;
  }

  async function submitScoreToLeaderboard({
    name,
    topicId,
    topic,
    accuracy,
    errors,
    durationSeconds,
    durationMs,
    score,
  }) {
    try {
      const response = await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          topicId,
          topic,
          accuracy,
          errors,
          durationSeconds,
          durationMs,
          score,
        }),
      });
      if (response.ok) {
        const saved = await response.json();
        await renderLeaderboard(activeFilter);
        return { ok: true, mode: 'server', entry: saved };
      }
      const errData = await response.json().catch(() => ({}));
      if (response.status >= 400 && response.status < 500) {
        return { ok: false, error: errData.error || 'تعذّر حفظ النتيجة، تحقق من البيانات.' };
      }
    } catch {
      /* حفظ احتياطي محلي عند التشغيل بدون خادم */
    }

    const localEntries = getLocalLeaderboardData().slice();
    const newEntry = {
      name,
      topicId,
      topic,
      accuracy,
      errors,
      durationSeconds,
      score,
      period: 'week',
    };
    localEntries.push(newEntry);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localEntries));
    } catch {
      /* تجاهل أخطاء التخزين */
    }
    await renderLeaderboard(activeFilter);
    return { ok: true, mode: 'local', entry: newEntry };
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isSafeHttpUrl(url) {
    return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
  }

  function formatChallengeCount(count) {
    return count === 2 ? 'تحدّيان' : `${count} تحديات`;
  }

  /* الإعلان لقارئات الشاشة */
  function announce(message) {
    if (!liveAnnouncer) return;
    liveAnnouncer.textContent = '';
    window.requestAnimationFrame(() => {
      liveAnnouncer.textContent = message;
    });
  }

  /* تحديث مسار التنقل (Breadcrumbs — WCAG 2.4.8 Location) */
  function renderBreadcrumbs(items) {
    if (!breadcrumbBar || !breadcrumbList) return;
    if (!Array.isArray(items) || items.length <= 1) {
      breadcrumbBar.hidden = true;
      breadcrumbList.innerHTML = '';
      return;
    }

    breadcrumbList.innerHTML = '';
    const fragment = document.createDocumentFragment();

    items.forEach((item, index) => {
      const isLast = index === items.length - 1;
      const li = document.createElement('li');
      li.className = 'breadcrumb-item';

      if (index > 0) {
        const sep = document.createElement('span');
        sep.className = 'breadcrumb-sep';
        sep.setAttribute('aria-hidden', 'true');
        sep.textContent = '‹';
        li.appendChild(sep);
      }

      if (isLast) {
        const span = document.createElement('span');
        span.className = 'breadcrumb-current';
        span.setAttribute('aria-current', 'page');
        span.textContent = item.label;
        li.appendChild(span);
      } else {
        const a = document.createElement('a');
        a.className = 'breadcrumb-link';
        a.href = item.href || '#home';
        a.textContent = item.label;
        a.addEventListener('click', (event) => {
          event.preventDefault();
          setActiveView(item.view, {
            updateHash: true,
            moveFocus: true,
            articleSlug: item.articleSlug || null,
            topicId: item.topicId || null,
          });
        });
        li.appendChild(a);
      }

      fragment.appendChild(li);
    });

    breadcrumbList.appendChild(fragment);
    breadcrumbBar.hidden = false;
  }

  /* التنقل بين الصفحات (الرئيسية / التحديات / الفعاليات / ساحة اللعب / المقالات / لوحة الصدارة / ملفي) */
  function setActiveView(
    viewName,
    {
      updateHash = true,
      moveFocus = false,
      articleSlug = null,
      topicId = null,
      eventSubPath = '',
      publicUserId = null,
    } = {}
  ) {
    clearCooldownTimer();
    clearRoundTimer();
    const validViews = ['home', 'challenges', 'events', 'play', 'blog', 'leaderboard', 'profile'];
    const targetView = validViews.includes(viewName) ? viewName : 'home';

    if (targetView !== 'events' && window.EventsModule && typeof window.EventsModule.cleanup === 'function') {
      window.EventsModule.cleanup();
    }

    viewSections.forEach((section) => {
      const isMatch = section.dataset.view === targetView;
      section.hidden = !isMatch;
    });

    viewLinks.forEach((link) => {
      const isNavLink = link.classList.contains('nav-link');
      const navTarget = targetView === 'play' ? 'challenges' : targetView;
      const isMatch = link.dataset.viewLink === navTarget;
      if (isNavLink) {
        link.classList.toggle('is-active', isMatch);
        if (isMatch) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      }
    });

    if (targetView === 'home') {
      renderBreadcrumbs([]);
    } else if (targetView === 'challenges') {
      renderBreadcrumbs([
        { label: 'الرئيسية', view: 'home', href: '#home' },
        { label: 'التحديات' },
      ]);
    } else if (targetView === 'leaderboard') {
      renderBreadcrumbs([
        { label: 'الرئيسية', view: 'home', href: '#home' },
        { label: 'لوحة الصدارة' },
      ]);
      renderLeaderboard(activeFilter);
    }

    if (targetView === 'events') {
      if (window.EventsModule && typeof window.EventsModule.openRoute === 'function') {
        window.EventsModule.openRoute(eventSubPath);
      } else {
        renderBreadcrumbs([
          { label: 'الرئيسية', view: 'home', href: '#home' },
          { label: 'الفعاليات' },
        ]);
      }
    }

    if (targetView === 'blog') {
      if (articleSlug) {
        showBlogArticle(articleSlug, { updateHash: false, moveFocus });
      } else {
        showBlogList({ updateHash: false, moveFocus: false });
      }
    }

    if (targetView === 'play') {
      const topic = WCAG_TOPICS.find((t) => t.id === topicId) || WCAG_TOPICS[0];
      renderBreadcrumbs([
        { label: 'الرئيسية', view: 'home', href: '#home' },
        { label: 'التحديات', view: 'challenges', href: '#challenges' },
        { label: `محور ${topic.ar}` },
      ]);
      renderPlayArena(topic);
      topicId = topic.id;
    }

    if (targetView === 'profile') {
      if (window.ProfileModule) {
        if (publicUserId) {
          window.ProfileModule.renderPublicProfile(publicUserId);
        } else {
          window.ProfileModule.renderMyProfile();
        }
      }
    }

    if (updateHash) {
      let nextHash = `#${targetView}`;
      if (targetView === 'blog' && articleSlug) nextHash = `#blog/${articleSlug}`;
      if (targetView === 'play' && topicId) nextHash = `#play/${topicId}`;
      if (targetView === 'events' && eventSubPath) nextHash = `#events/${eventSubPath}`;
      if (targetView === 'profile' && publicUserId) nextHash = `#u/${publicUserId}`;
      if (window.location.hash !== nextHash) {
        history.pushState(null, '', nextHash);
      }
    }

    closeMobileMenu();
    window.scrollTo({ top: 0, behavior: 'auto' });

    if (moveFocus && !(targetView === 'blog' && articleSlug)) {
      const heading = document.querySelector(`[data-view="${targetView}"] h1`);
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus();
      }
    }

    if (!(targetView === 'blog' && articleSlug)) {
      announce(`تم الانتقال إلى ${VIEW_LABELS[targetView]}`);
    }
  }

  function syncViewFromHash() {
    const hash = window.location.hash.replace('#', '');
    if (hash === 'challenges') {
      setActiveView('challenges', { updateHash: false });
    } else if (hash === 'events') {
      setActiveView('events', { updateHash: false, eventSubPath: '' });
    } else if (hash.startsWith('events/')) {
      setActiveView('events', { updateHash: false, eventSubPath: hash.slice('events/'.length) });
    } else if (hash.startsWith('play/')) {
      const topicId = hash.slice('play/'.length);
      const exists = WCAG_TOPICS.some((t) => t.id === topicId);
      if (exists) {
        setActiveView('play', { updateHash: false, topicId });
      } else {
        setActiveView('challenges', { updateHash: false });
      }
    } else if (hash === 'blog') {
      setActiveView('blog', { updateHash: false });
    } else if (hash.startsWith('blog/')) {
      const slug = hash.slice('blog/'.length);
      const exists = blogArticles.some((article) => article.slug === slug);
      setActiveView('blog', { updateHash: false, articleSlug: exists ? slug : null });
    } else if (hash === 'leaderboard') {
      setActiveView('leaderboard', { updateHash: false });
    } else if (hash === 'profile') {
      setActiveView('profile', { updateHash: false });
    } else if (hash.startsWith('u/')) {
      const uid = hash.slice('u/'.length).replace(/\D/g, '');
      if (uid) {
        setActiveView('profile', { updateHash: false, publicUserId: uid });
      } else {
        setActiveView('profile', { updateHash: false });
      }
    } else {
      setActiveView('home', { updateHash: false });
    }
  }

  /* قائمة الجوال */
  function closeMobileMenu() {
    if (!menuToggleBtn || !primaryNav) return;
    primaryNav.classList.remove('is-open');
    menuToggleBtn.setAttribute('aria-expanded', 'false');
    menuToggleBtn.setAttribute('aria-label', 'فتح قائمة التنقل');
  }

  function toggleMobileMenu() {
    if (!menuToggleBtn || !primaryNav) return;
    const isOpen = primaryNav.classList.toggle('is-open');
    menuToggleBtn.setAttribute('aria-expanded', String(isOpen));
    menuToggleBtn.setAttribute('aria-label', isOpen ? 'إغلاق قائمة التنقل' : 'فتح قائمة التنقل');
  }

  /* بطاقة الإهداء والتقدير للمحاور المُضافة باقتراحات مجتمعية */
  function buildTopicTributeHtml(topic, { compact = false } = {}) {
    if (!topic || !topic.tribute) return '';
    const tr = topic.tribute;
    if (compact) {
      return `
        <a
          href="${escapeHtml(tr.url)}"
          target="_blank"
          rel="noopener noreferrer"
          class="topic-tribute-inline"
          aria-label="${escapeHtml(`${tr.prefix} ${tr.name} — فتح حساب LinkedIn`)}"
        >
          <img
            src="${escapeHtml(tr.avatar)}"
            alt=""
            class="topic-tribute-avatar-sm"
            width="24"
            height="24"
            loading="lazy"
          >
          <span>${escapeHtml(tr.prefix)} <strong dir="ltr">${escapeHtml(tr.name)}</strong></span>
        </a>
      `;
    }
    return `
      <aside class="topic-tribute-card" aria-label="تقدير وشكر لصاحب اقتراح المحور">
        <img
          src="${escapeHtml(tr.avatar)}"
          alt="${escapeHtml(tr.name)}"
          class="topic-tribute-card-avatar"
          width="54"
          height="54"
          loading="lazy"
        >
        <div class="topic-tribute-card-body">
          <span class="topic-tribute-badge">${escapeHtml(tr.badge)}</span>
          <p class="topic-tribute-heading">
            ${escapeHtml(tr.prefix)}
            <a href="${escapeHtml(tr.url)}" target="_blank" rel="noopener noreferrer" class="topic-tribute-link" dir="ltr">
              ${escapeHtml(tr.name)} (${escapeHtml(tr.credentials)}) ↗
            </a>
          </p>
          <p class="topic-tribute-note">${escapeHtml(tr.note)}</p>
        </div>
      </aside>
    `;
  }

  /* بناء بطاقات المحاور في الصفحة الرئيسية */
  function renderTopics() {
    if (!topicsGrid) return;
    const fragment = document.createDocumentFragment();

    WCAG_TOPICS.forEach((topic) => {
      const countLabel = formatChallengeCount(topic.count);
      const li = document.createElement('li');
      li.className = 'topic-card';
      li.innerHTML = `
        <a
          href="#play/${escapeHtml(topic.id)}"
          class="topic-card-link"
          aria-label="${escapeHtml(`فتح محور ${topic.ar} (${countLabel})`)}"
        >
          <div class="topic-card-top">
            <h3 class="topic-name">${topic.ar}</h3>
            <span class="topic-count">${countLabel}</span>
          </div>
          <p class="topic-en">${topic.en}</p>
        </a>
      `;
      const linkEl = li.querySelector('.topic-card-link');
      linkEl.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        setActiveView('play', { topicId: topic.id, updateHash: true, moveFocus: true });
      });
      fragment.appendChild(li);
    });

    topicsGrid.appendChild(fragment);
  }

  /* بناء بطاقات صفحة التحديات */
  function renderChallenges() {
    if (!challengesGrid) return;
    const fragment = document.createDocumentFragment();

    WCAG_TOPICS.forEach((topic) => {
      const countLabel = formatChallengeCount(topic.count);
      const li = document.createElement('li');
      li.className = 'challenge-card';
      li.innerHTML = `
        <div class="challenge-card-head">
          <div class="topic-card-top">
            <h2 class="challenge-card-title">${topic.ar}</h2>
            <span class="topic-count">${countLabel}</span>
          </div>
          <p class="topic-en">${topic.en}</p>
          <p class="challenge-card-desc">${topic.desc}</p>
          ${buildTopicTributeHtml(topic, { compact: true })}
        </div>
        <button type="button" class="challenge-card-btn">ابدأ المحور</button>
      `;

      const startBtn = li.querySelector('.challenge-card-btn');
      startBtn.addEventListener('click', () => {
        setActiveView('play', { topicId: topic.id, updateHash: true, moveFocus: true });
      });

      fragment.appendChild(li);
    });

    challengesGrid.appendChild(fragment);
  }

  /* قراءة وعرض لوحة الصدارة (من الخادم /api/leaderboard مع احتياطي محلي) */
  function getLocalLeaderboardData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      /* تجاهل أخطاء التخزين في الوضع الخاص */
    }
    return DEFAULT_LEADERBOARD;
  }

  function isBetterLocalAttempt(candidate, currentBest) {
    if (!currentBest) return true;
    const candErr = Number(candidate.errors ?? 0);
    const bestErr = Number(currentBest.errors ?? 0);
    if (candErr !== bestErr) return candErr < bestErr;
    const candDur = Number(candidate.durationSeconds ?? 90);
    const bestDur = Number(currentBest.durationSeconds ?? 90);
    if (candDur !== bestDur) return candDur < bestDur;
    return Number(candidate.accuracy ?? 0) > Number(currentBest.accuracy ?? 0);
  }

  function aggregateLocalLeaderboard(attempts, filter = 'all') {
    const playersMap = new Map();

    attempts.forEach((row) => {
      const playerKey = String(row.name || '').trim().toLowerCase();
      if (!playerKey) return;
      if (!playersMap.has(playerKey)) {
        playersMap.set(playerKey, {
          name: String(row.name).trim(),
          topicsMap: new Map(),
          isRecentWeek: false,
        });
      }
      const player = playersMap.get(playerKey);
      if (row.period === 'week') player.isRecentWeek = true;
      const topicKey = (row.topicId && row.topicId.trim()) || String(row.topic || '').trim();
      const prev = player.topicsMap.get(topicKey);
      if (isBetterLocalAttempt(row, prev)) {
        player.topicsMap.set(topicKey, row);
      }
    });

    const aggregated = [];
    playersMap.forEach((player) => {
      const bestAttempts = Array.from(player.topicsMap.values());
      if (bestAttempts.length === 0) return;

      const topicsCompleted = bestAttempts.length;
      const avgDurationSeconds = Math.round(
        bestAttempts.reduce((sum, a) => sum + Number(a.durationSeconds ?? 90), 0) /
          topicsCompleted
      );
      const avgAccuracy = Math.round(
        bestAttempts.reduce((sum, a) => sum + Number(a.accuracy ?? 0), 0) /
          topicsCompleted
      );

      let standout = bestAttempts[0];
      bestAttempts.forEach((attempt) => {
        if (isBetterLocalAttempt(attempt, standout)) {
          standout = attempt;
        }
      });

      aggregated.push({
        name: player.name,
        topicsCompleted,
        avgDurationSeconds,
        avgAccuracy,
        bestTopic: standout.topic,
        bestTopicErrors: Number(standout.errors ?? 0),
        bestTopicDurationSeconds: Number(standout.durationSeconds ?? 90),
        period: player.isRecentWeek ? 'week' : 'all',
      });
    });

    aggregated.sort((a, b) => {
      if (b.topicsCompleted !== a.topicsCompleted) {
        return b.topicsCompleted - a.topicsCompleted;
      }
      if (a.avgDurationSeconds !== b.avgDurationSeconds) {
        return a.avgDurationSeconds - b.avgDurationSeconds;
      }
      return b.avgAccuracy - a.avgAccuracy;
    });

    const filtered = aggregated.filter((entry) => {
      if (filter === 'week') return entry.period === 'week';
      if (filter === 'perfect') return entry.avgAccuracy >= 95;
      return true;
    });

    return { entries: filtered, total: aggregated.length };
  }

  function paintLeaderboardRows(entries, totalCount) {
    if (!leaderboardBody) return;
    leaderboardBody.innerHTML = '';

    if (!entries || entries.length === 0) {
      const emptyTr = document.createElement('tr');
      emptyTr.innerHTML = `
        <td colspan="6" style="text-align:center; padding: 2rem 1rem; color: var(--ink-secondary); justify-content: center;">
          لا توجد نتائج مسجّلة في هذا التصنيف حتى الآن — أكمل أول محور وكن في صدارة اللوحة!
        </td>
      `;
      leaderboardBody.appendChild(emptyTr);
      if (leaderboardCount) {
        leaderboardCount.textContent =
          totalCount > 0 ? `عرض 0 من ${totalCount} لاعبين` : 'لا يوجد متصدّرون بعد';
      }
      return;
    }

    entries.forEach((entry, index) => {
      const rank = index + 1;
      const rankClass = rank <= 3 ? `rank-${rank}` : '';
      const topMedals = { 1: '🥇', 2: '🥈', 3: '🥉' };
      const medalHtml = topMedals[rank]
        ? `<span class="player-medal" aria-hidden="true">${topMedals[rank]}</span>`
        : '';
      const topicsDone = Number(entry.topicsCompleted || 1);
      const avgTime = formatDurationAr(entry.avgDurationSeconds || 60);
      const bestTopicName = entry.bestTopic || entry.topic || '—';
      const bestMeta = `${formatErrorsAr(entry.bestTopicErrors)} • ${formatDurationAr(
        entry.bestTopicDurationSeconds || entry.avgDurationSeconds || 60
      )}`;
      const accuracyVal = Number(entry.avgAccuracy ?? entry.accuracy ?? 0);

      const safeUid = Number(entry.userId);
      const playerNameHtml =
        Number.isInteger(safeUid) && safeUid > 0
          ? `<a href="#u/${safeUid}" class="player-profile-link" aria-label="${escapeHtml(
              `عرض ملف إنجازات ${entry.name}`
            )}">${medalHtml}<span class="player-profile-link-text">${escapeHtml(
              entry.name
            )}</span></a>`
          : `<span class="player-name-wrap">${medalHtml}<span>${escapeHtml(entry.name)}</span></span>`;

      const tr = document.createElement('tr');
      if (rank <= 3) tr.className = `is-top-rank top-rank-${rank}`;
      tr.innerHTML = `
        <td class="cell-rank" data-label="المركز"><span class="rank-badge ${rankClass}">${rank}</span></td>
        <td class="player-name cell-player" data-label="اللاعب">${playerNameHtml}</td>
        <td data-label="المحاور المكتملة"><span class="topics-done-pill">${escapeHtml(formatTopicsCompletedAr(topicsDone))} من ${WCAG_TOPICS.length}</span></td>
        <td class="time-cell" data-label="معدل الوقت">${escapeHtml(avgTime)}</td>
        <td class="cell-best-topic" data-label="المحور الأبرز">
          <div class="best-topic-cell">
            <span class="best-topic-name">${escapeHtml(bestTopicName)}</span>
            <span class="best-topic-meta">${escapeHtml(bestMeta)}</span>
          </div>
        </td>
        <td data-label="الدقة"><span class="accuracy-pill">${accuracyVal}%</span></td>
      `;
      leaderboardBody.appendChild(tr);
    });

    if (leaderboardCount) {
      leaderboardCount.textContent = `عرض ${entries.length} من ${totalCount} لاعبين`;
    }
  }

  async function renderLeaderboard(filter = 'all') {
    if (!leaderboardBody) return;
    activeFilter = filter;

    try {
      const response = await fetch(`/api/leaderboard?filter=${encodeURIComponent(filter)}`, {
        cache: 'no-store',
      });
      if (response.ok) {
        const data = await response.json();
        if (data && Array.isArray(data.entries)) {
          paintLeaderboardRows(data.entries, Number(data.total ?? data.entries.length));
          return;
        }
      }
    } catch {
      /* استخدام البيانات المحلية عند التشغيل الساكن بدون خادم */
    }

    const localResult = aggregateLocalLeaderboard(getLocalLeaderboardData(), filter);
    paintLeaderboardRows(localResult.entries, localResult.total);
  }

  const POLICY_CONTENT = {
    terms: {
      title: 'شروط الاستخدام',
      desc: 'لعبة «تحدّي الوصولية» مبادرة تعليمية تفاعلية تهدف إلى نشر الوعي بمعايير الوصولية الرقمية WCAG 2.2 ضمن فعاليات #عام_الذكاء_الاصطناعي. يُسمح باستخدام المحتوى لأغراض التعلّم والتدريب غير التجاري مع احترام حقوق الملكية الفكرية.',
    },
    privacy: {
      title: 'سياسة الخصوصية',
      desc: 'نلتزم بحماية خصوصيتك وشفافية التعامل مع بياناتك. عند تسجيل الدخول عبر LinkedIn أو Google، نستخدم بيانات ملفك الأساسي فقط (الاسم، البريد الإلكتروني، والصورة الشخصية) لإنشاء حسابك وعرض اسمك ونتائجك (عدد المحاور المكتملة، معدل الوقت، الدقة، والمحور الأبرز) في لوحة الصدارة على خوادم اللعبة، دون حفظ أي كلمات مرور ودون بيع أو مشاركة بياناتك الشخصية المحدِّدة للهوية مع أي طرف ثالث. كما قد نستخدم البيانات الإحصائية المجمّعة ومجهولة الهوية (التي لا تكشف اسمك أو بريدك الإلكتروني أو هويتك الشخصية بأي شكل) لأغراض تحسين التجربة، وإعداد التحليلات والتقارير العامة، وتطوير المحتوى والخدمات التعليمية والمهنية. لا نرسل أي نشرات بريدية إلا في حال تفعيلك الاختياري لزر الاشتراك في النشرة الدورية لملخصات المقالات؛ وعندها يُرسل البريد مباشرة من خوادمنا عبر مزوّد إرسال بريدي تقني موثوق فقط، مع إمكانية إلغاء الاشتراك بضغطة واحدة في أي وقت. نستخدم ملف تعريف ارتباط آمن (Cookie) لإبقاء جلستك نشطة، والتخزين المحلي في متصفحك لحفظ تقدّمك المؤقت أثناء اللعب. يمكنك تسجيل الخروج أو حذف حسابك وجميع نتائجك نهائياً في أي وقت من صفحة «ملفي وإنجازاتي».',
    },
    accessibility: {
      title: 'بيان الوصولية',
      desc: 'صُمّمت هذه الصفحة وفق معايير WCAG 2.2 (AA / AAA): تباين لوني مرتفع، تنقل كامل بلوحة المفاتيح، أحجام أزرار مريحة لا تقل عن 44 بكسل، دعم قارئات الشاشة، واحترام تفضيل تقليل الحركة.',
    },
    contact: {
      title: 'تواصل معنا',
      desc: 'يسعدني استقبال ملاحظاتكم ومقترحاتكم لتطوير التحديات وتحسين تجربة الوصولية الرقمية في اللعبة.',
      richHtml: `
        <aside class="topic-tribute-card contact-founder-card" aria-label="التعريف بصاحبة المبادرة">
          <img
            src="assets/founder-maymunah.png"
            alt="ميمونة الدغيثر"
            class="topic-tribute-card-avatar contact-founder-avatar"
            width="54"
            height="54"
            loading="lazy"
          >
          <div class="topic-tribute-card-body">
            <span class="topic-tribute-badge">صاحبة المبادرة</span>
            <p class="topic-tribute-heading">
              <a
                href="https://www.linkedin.com/in/maymunah-aldeghaither-1a6700201"
                target="_blank"
                rel="noopener noreferrer"
                class="topic-tribute-link"
              >
                ميمونة الدغيثر ↗
              </a>
            </p>
            <p class="topic-tribute-note">مبادرة تعليمية تفاعلية لتبسيط ونشر ثقافة الوصولية الرقمية ومعايير WCAG 2.2 بالعربية.</p>
          </div>
        </aside>
      `,
      actionLink: {
        label: 'التواصل عبر LinkedIn',
        url: 'https://www.linkedin.com/in/maymunah-aldeghaither-1a6700201',
      },
    },
  };

  /* النافذة الحوارية المتوافقة مع الوصولية (Focus Trap + Escape) */
  function getFocusableElements(container) {
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => !el.hidden && el.offsetParent !== null);
  }

  function openDialog({
    title,
    desc,
    metaHtml = '',
    richHtml = '',
    topicForStart = null,
    showLeaderboardAction = false,
    actionLink = null,
  } = {}) {
    if (!dialogBackdrop) return;
    lastFocusedBeforeDialog = document.activeElement;
    activeTopicInDialog = topicForStart;

    if (dialogBox) {
      dialogBox.classList.toggle('is-topic-brief', Boolean(topicForStart));
      dialogBox.scrollTop = 0;
    }

    if (dialogMeta) {
      if (metaHtml) {
        dialogMeta.innerHTML = metaHtml;
        dialogMeta.hidden = false;
      } else {
        dialogMeta.innerHTML = '';
        dialogMeta.hidden = true;
      }
    }

    if (dialogTitle && title) {
      dialogTitle.textContent = title;
    }
    if (dialogDesc && desc) {
      dialogDesc.textContent = desc;
    }

    if (dialogRichBody) {
      if (richHtml) {
        dialogRichBody.innerHTML = richHtml;
        dialogRichBody.hidden = false;
      } else {
        dialogRichBody.innerHTML = '';
        dialogRichBody.hidden = true;
      }
    }

    if (dialogLeaderboardBtn) {
      dialogLeaderboardBtn.hidden = !showLeaderboardAction;
    }

    const hasStartTopic = Boolean(topicForStart);
    const hasExternalLink = Boolean(actionLink && isSafeHttpUrl(actionLink.url));

    if (dialogStartTopicBtn) {
      if (hasStartTopic) {
        const progress = loadTopicProgress()[topicForStart.id];
        if (dialogStartTopicLabel) {
          if (progress?.finished) {
            dialogStartTopicLabel.textContent = 'عرض نتيجتي';
          } else if (progress?.started) {
            dialogStartTopicLabel.textContent = 'استمرار';
          } else {
            dialogStartTopicLabel.textContent = 'بدء التحدّي';
          }
        }
        dialogStartTopicBtn.hidden = false;
      } else {
        dialogStartTopicBtn.hidden = true;
      }
    }

    if (dialogExternalLink) {
      if (hasExternalLink) {
        dialogExternalLink.href = actionLink.url;
        if (dialogExternalLinkText) {
          dialogExternalLinkText.textContent = actionLink.label;
        }
        dialogExternalLink.hidden = false;
      } else {
        dialogExternalLink.hidden = true;
        dialogExternalLink.removeAttribute('href');
      }
    }

    if (hasStartTopic || hasExternalLink) {
      dialogConfirmBtn.classList.remove('btn-primary');
      dialogConfirmBtn.classList.add('btn-secondary');
      dialogConfirmBtn.textContent = 'إغلاق';
    } else {
      dialogConfirmBtn.classList.add('btn-primary');
      dialogConfirmBtn.classList.remove('btn-secondary');
      dialogConfirmBtn.textContent = 'حسناً، فهمت';
    }

    dialogBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';

    if (dialogStartTopicBtn && !dialogStartTopicBtn.hidden) {
      dialogStartTopicBtn.focus();
    } else if (dialogExternalLink && !dialogExternalLink.hidden) {
      dialogExternalLink.focus();
    } else {
      dialogConfirmBtn.focus();
    }
  }

  function openTopicDialog(topic) {
    const countLabel = formatChallengeCount(topic.count);
    const progress = loadTopicProgress()[topic.id];
    const maxPoints = topic.count * 100;

    let statusPill = '';
    if (progress?.finished) {
      statusPill = `<span class="dialog-meta-status">مكتمل ✓ (${progress.correctCount || 0}/${topic.count})</span>`;
    } else if (progress?.started) {
      const done = progress.completed || 0;
      statusPill = `<span class="dialog-meta-status">${
        done > 0 ? `قيد التقدّم (${done} من ${topic.count})` : 'قيد التقدّم'
      }</span>`;
    }

    const metaHtml = `
      <span class="dialog-meta-pill">${escapeHtml(countLabel)}</span>
      ${statusPill}
      <span class="dialog-meta-en">${escapeHtml(topic.en)}</span>
    `;

    const focusItemsHtml = topic.focusAreas
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');

    const outcomesHtml = topic.outcomes
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');

    const richHtml = `
      ${buildTopicTributeHtml(topic, { compact: false })}
      <dl class="brief-stats" aria-label="ملخص المحور">
        <div class="brief-stat">
          <dt>عدد التحديات</dt>
          <dd>${escapeHtml(countLabel)}</dd>
        </div>
        <div class="brief-stat">
          <dt>الوقت التقريبي</dt>
          <dd>${escapeHtml(topic.duration)}</dd>
        </div>
        <div class="brief-stat">
          <dt>النقاط المتاحة</dt>
          <dd>حتى ${maxPoints.toLocaleString('ar-SA')}+ نقطة</dd>
        </div>
      </dl>

      <div class="brief-section">
        <h3 class="brief-heading">على ماذا يركّز هذا المحور؟</h3>
        <ul class="brief-focus-list">${focusItemsHtml}</ul>
      </div>

      <div class="brief-section">
        <h3 class="brief-heading">المخرجات وما ستتعلّمه</h3>
        <ul class="brief-outcomes-list">${outcomesHtml}</ul>
      </div>
    `;

    openDialog({
      title: `محور ${topic.ar}`,
      desc: topic.definition,
      metaHtml,
      richHtml,
      topicForStart: topic,
      showLeaderboardAction: false,
    });
  }

  function getPerformanceTitle(accuracy) {
    if (accuracy >= 95) return 'خبير وصولية متميّز';
    if (accuracy >= 80) return 'مصمم واعٍ بالوصولية';
    if (accuracy >= 60) return 'متعلّم واعد في الوصولية';
    return 'بداية رائعة نحو التصميم الشامل';
  }

  /* صفحة تعريف وتعليمات المحور الكاملة قبل بدء السؤال الأول (بدون نافذة منبثقة) */
  function renderTopicInstructions(topic, challenges, state) {
    clearCooldownTimer();
    clearRoundTimer();

    /* تحميل صورة السؤال الأول مسبقاً لتظهر فوراً عند الضغط */
    if (challenges[0] && challenges[0].image) {
      const preload = new Image();
      preload.src = encodeURI(challenges[0].image);
    }

    const countLabel = formatChallengeCount(topic.count);
    const maxPoints = topic.count * 100;
    const focusItemsHtml = (topic.focusAreas || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');
    const outcomesHtml = (topic.outcomes || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');

    playShellCard.innerHTML = `
      <div class="topic-intro-card">
        ${buildTopicTributeHtml(topic, { compact: false })}

        <dl class="brief-stats" aria-label="ملخص المحور">
          <div class="brief-stat">
            <dt>عدد التحديات</dt>
            <dd>${escapeHtml(countLabel)}</dd>
          </div>
          <div class="brief-stat">
            <dt>الوقت التقريبي</dt>
            <dd>${escapeHtml(topic.duration)}</dd>
          </div>
          <div class="brief-stat">
            <dt>النقاط المتاحة</dt>
            <dd>حتى ${maxPoints.toLocaleString('ar-SA')}+ نقطة</dd>
          </div>
        </dl>

        <div class="topic-brief-grid">
          <div class="brief-section topic-brief-panel">
            <h2 class="brief-heading">على ماذا يركّز هذا المحور؟</h2>
            <ul class="brief-focus-list">${focusItemsHtml}</ul>
          </div>

          <div class="brief-section topic-brief-panel">
            <h2 class="brief-heading">المخرجات وما ستتعلّمه</h2>
            <ul class="brief-outcomes-list">${outcomesHtml}</ul>
          </div>
        </div>

        <div class="topic-intro-head topic-intro-timer-head">
          <span class="hud-pill hud-pill-step">قبل البدء • ${challenges.length} تحديات</span>
          <h2 class="topic-intro-title">خذ راحتك في القراءة.. الوقت ما يضيع عليك! ⏱️</h2>
          <p class="topic-intro-desc">
            المؤقّت في اللعبة عادل جداً: <strong>ما يحسب وقت قراءة السؤال ولا وقت قراءة الشرح</strong> — يحسب فقط من لحظة ظهور الصورتين إلى لحظة اختيارك!
          </p>
        </div>

        <ol class="topic-intro-steps" aria-label="خطوات كل سؤال وكيفية عمل المؤقت">
          <li class="intro-step-card step-paused">
            <div class="intro-step-top">
              <span class="intro-step-num" aria-hidden="true">1</span>
              <span class="intro-timer-tag is-paused">⏸ المؤقّت متوقّف</span>
            </div>
            <h3>اقرأ السؤال بهدوء</h3>
            <p>اقرأ السؤال على مهلك، ولن يبدأ الوقت أبداً حتى تضغط زر «جاهز — أظهر الخيارين».</p>
          </li>

          <li class="intro-step-card step-running">
            <div class="intro-step-top">
              <span class="intro-step-num" aria-hidden="true">2</span>
              <span class="intro-timer-tag is-running">▶ المؤقّت يعمل</span>
            </div>
            <h3>قارن الصورتين واختر الأفضل</h3>
            <p>يبدأ الوقت من لحظة ظهور البطاقتين ويتوقف فوراً لحظة نقرك على اختيارك.</p>
          </li>

          <li class="intro-step-card step-paused">
            <div class="intro-step-top">
              <span class="intro-step-num" aria-hidden="true">3</span>
              <span class="intro-timer-tag is-paused">⏸ المؤقّت متوقّف</span>
            </div>
            <h3>اقرأ الشرح وتعلّم الفكرة</h3>
            <p>بعد اختيارك يتوقّف الوقت فوراً لتقرأ لماذا كانت الإجابة صحيحة قبل الانتقال للسؤال التالي.</p>
          </li>
        </ol>

        <div class="topic-intro-actions">
          <button type="button" class="btn btn-primary topic-intro-start-btn" id="start-first-round-btn">
            <span>فهمت! ابدأ السؤال الأول</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M19 12H5M5 12L11 6M5 12L11 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <a href="#challenges" class="btn btn-secondary" id="intro-back-challenges-btn">العودة إلى التحديات</a>
        </div>
      </div>
    `;

    const startBtn = playShellCard.querySelector('#start-first-round-btn');
    if (startBtn) {
      startBtn.focus();
      startBtn.addEventListener('click', () => {
        renderChallengeRound(topic, challenges, state);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    const backBtn = playShellCard.querySelector('#intro-back-challenges-btn');
    if (backBtn) {
      backBtn.addEventListener('click', (event) => {
        event.preventDefault();
        setActiveView('challenges', { updateHash: true, moveFocus: true });
      });
    }
  }

  /* عرض جولة تحدّي تفاعلية داخل ساحة المحور */
  function renderChallengeRound(topic, challenges, state) {
    clearRoundTimer();
    const index = Math.min(state.currentIndex || 0, challenges.length - 1);
    const challenge = challenges[index];
    const percent = Math.round((index / challenges.length) * 100);
    const encodedImage = encodeURI(challenge.image);
    const baseElapsedMs = Number(state.elapsedMs || 0);

    /* تحميل الصورة في الخلفية أثناء قراءة السؤال حتى تظهر فوراً دون تأخير */
    const preloader = new Image();
    preloader.src = encodedImage;

    /* ترتيب عشوائي للبطاقتين (أ / ب) حتى لا يكون التصميم الصحيح في نفس الجهة دائماً */
    const goodFirst = Math.random() < 0.5;
    const options = goodFirst
      ? [
          {
            letter: 'أ',
            isGood: true,
            cropClass: 'crop-top-left',
            cropStyle: challenge.goodCropStyle || '',
            alt: challenge.goodAlt,
          },
          {
            letter: 'ب',
            isGood: false,
            cropClass: 'crop-top-right',
            cropStyle: challenge.badCropStyle || '',
            alt: challenge.badAlt,
          },
        ]
      : [
          {
            letter: 'أ',
            isGood: false,
            cropClass: 'crop-top-right',
            cropStyle: challenge.badCropStyle || '',
            alt: challenge.badAlt,
          },
          {
            letter: 'ب',
            isGood: true,
            cropClass: 'crop-top-left',
            cropStyle: challenge.goodCropStyle || '',
            alt: challenge.goodAlt,
          },
        ];

    playShellCard.innerHTML = `
      <div class="play-hud">
        <div class="play-hud-pills">
          <span class="hud-pill hud-pill-step">تحدّي ${index + 1} من ${challenges.length}</span>
          <span class="hud-pill hud-pill-score">النقاط: ${(state.score || 0).toLocaleString('ar-SA')}</span>
          <span class="hud-pill hud-pill-timer-state is-paused" id="challenge-live-timer" aria-live="off">
            <span class="timer-clock-val" dir="ltr">${formatTimerClock(baseElapsedMs)}</span>
            <span class="timer-state-text">⏸ متوقّف لقراءة السؤال</span>
          </span>
          ${
            (state.streak || 0) >= 2
              ? `<span class="hud-pill hud-pill-streak">سلسلة ${state.streak} إجابات متتالية</span>`
              : ''
          }
        </div>
        <span class="topic-count">${percent}%</span>
      </div>

      <div
        class="play-progress-bar"
        role="progressbar"
        aria-valuenow="${percent}"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-label="نسبة التقدّم في محور ${escapeHtml(topic.ar)}"
      >
        <div class="play-progress-fill" style="width: ${percent}%"></div>
      </div>

      <div class="challenge-question-box">
        <h2 class="challenge-prompt">${escapeHtml(challenge.question)}</h2>
        <p class="challenge-hint" id="challenge-stage-hint">اقرأ السؤال بهدوء — المؤقّت متوقّف حتى تضغط على إظهار الخيارين.</p>
      </div>

      <div id="reveal-choices-box" class="reveal-choices-box">
        <p class="reveal-choices-note">عندما تنتهي من قراءة السؤال، اضغط الزر لعرض البطاقتين وبدء احتساب الوقت:</p>
        <button type="button" class="btn btn-primary reveal-choices-btn" id="reveal-choices-btn">
          <span>جاهز — أظهر الخيارين</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M19 12H5M5 12L11 6M5 12L11 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>

      <div id="choice-grid" class="choice-grid" role="group" aria-label="خيارات المقارنة البصرية" hidden>
        ${options
          .map(
            (opt, optIdx) => `
              <button
                type="button"
                class="choice-card"
                data-option-index="${optIdx}"
                data-is-good="${opt.isGood}"
                aria-label="التصميم ${opt.letter}: ${escapeHtml(opt.alt)}"
              >
                <div class="choice-card-top">
                  <span class="choice-label">
                    <span class="choice-letter" aria-hidden="true">${opt.letter}</span>
                    <span>التصميم ${opt.letter}</span>
                  </span>
                  <span class="choice-verdict" hidden></span>
                </div>
                <div class="choice-crop-frame" aria-hidden="true">
                  <img
                    src="${encodedImage}"
                    alt=""
                    class="choice-crop-img ${opt.cropClass}"
                    ${opt.cropStyle ? `style="${escapeHtml(opt.cropStyle)}"` : ''}
                    loading="eager"
                  >
                </div>
              </button>
            `
          )
          .join('')}
      </div>

      <div id="challenge-feedback" class="feedback-panel" hidden aria-live="polite"></div>
    `;

    const choiceGridEl = playShellCard.querySelector('#choice-grid');
    const revealBoxEl = playShellCard.querySelector('#reveal-choices-box');
    const revealBtn = playShellCard.querySelector('#reveal-choices-btn');
    const stageHintEl = playShellCard.querySelector('#challenge-stage-hint');
    const timerPillEl = playShellCard.querySelector('#challenge-live-timer');
    const timerClockEl = timerPillEl && timerPillEl.querySelector('.timer-clock-val');
    const timerStateEl = timerPillEl && timerPillEl.querySelector('.timer-state-text');
    const choiceButtons = playShellCard.querySelectorAll('.choice-card');
    const feedbackEl = playShellCard.querySelector('#challenge-feedback');

    let roundStartedAt = null;
    let roundAnswered = false;

    if (revealBtn) {
      revealBtn.focus();
      revealBtn.addEventListener('click', () => {
        if (roundStartedAt !== null) return;
        roundStartedAt = Date.now();
        if (revealBoxEl) revealBoxEl.hidden = true;
        if (choiceGridEl) choiceGridEl.hidden = false;
        if (stageHintEl) {
          stageHintEl.textContent = 'اختر التصميم المتوافق مع معايير الوصولية الرقمية WCAG 2.2:';
        }
        if (timerPillEl) {
          timerPillEl.classList.remove('is-paused');
          timerPillEl.classList.add('is-running');
        }
        if (timerStateEl) {
          timerStateEl.textContent = '▶ المؤقّت يعمل';
        }

        activeRoundTimerId = window.setInterval(() => {
          if (roundAnswered || roundStartedAt === null) {
            clearRoundTimer();
            return;
          }
          if (timerClockEl) {
            timerClockEl.textContent = formatTimerClock(baseElapsedMs + (Date.now() - roundStartedAt));
          }
        }, 50);

        if (choiceButtons[0]) choiceButtons[0].focus();
        announce('ظهرت البطاقتان الآن وبدأ احتساب الوقت');
      });
    }

    choiceButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (roundAnswered || roundStartedAt === null) return;
        roundAnswered = true;
        clearRoundTimer();

        const pickedGood = btn.dataset.isGood === 'true';
        const roundElapsedMs = Math.max(50, Math.min(Date.now() - roundStartedAt, 300_000));
        const nextElapsedMs = baseElapsedMs + roundElapsedMs;

        if (timerPillEl) {
          timerPillEl.classList.remove('is-running');
          timerPillEl.classList.add('is-paused');
        }
        if (timerClockEl) {
          timerClockEl.textContent = formatTimerClock(nextElapsedMs);
        }
        if (timerStateEl) {
          timerStateEl.textContent = '⏸ متوقّف لقراءة الشرح';
        }
        const nextStreak = pickedGood ? (state.streak || 0) + 1 : 0;
        const streakBonus = pickedGood && nextStreak >= 2 ? 20 : 0;
        const earnedPoints = pickedGood ? 100 + streakBonus : 0;
        const nextScore = (state.score || 0) + earnedPoints;
        const nextCorrect = (state.correctCount || 0) + (pickedGood ? 1 : 0);
        const nextBestStreak = Math.max(state.bestStreak || 0, nextStreak);
        const nextIndex = index + 1;
        const isLast = nextIndex >= challenges.length;
        const nextAnswers = Array.isArray(state.answers) ? state.answers.slice() : [];
        nextAnswers.push({
          challengeId: challenge.id,
          pickedGood,
          earnedPoints,
        });

        const updatedState = saveTopicProgress(topic.id, {
          currentIndex: nextIndex,
          completed: nextIndex,
          correctCount: nextCorrect,
          score: nextScore,
          streak: nextStreak,
          bestStreak: nextBestStreak,
          elapsedMs: nextElapsedMs,
          answers: nextAnswers,
          finished: isLast,
          completedAt: isLast ? Date.now() : state.completedAt || null,
        });

        /* كشف الحالة البصرية والدلالية لكل بطاقة بدون الاعتماد على اللون وحده */
        choiceButtons.forEach((card) => {
          const isCardGood = card.dataset.isGood === 'true';
          const verdict = card.querySelector('.choice-verdict');
          card.disabled = true;

          if (isCardGood) {
            card.classList.add('is-correct-reveal');
            if (verdict) {
              verdict.textContent = '✓ التصميم المتوافق';
              verdict.classList.add('is-good');
              verdict.hidden = false;
            }
          } else if (card === btn) {
            card.classList.add('is-wrong-picked');
            if (verdict) {
              verdict.textContent = '✕ يحتوي على عائق وصولية';
              verdict.classList.add('is-bad');
              verdict.hidden = false;
            }
          } else {
            card.classList.add('is-muted-after');
            if (verdict) {
              verdict.textContent = '✕ يحتوي على عائق وصولية';
              verdict.classList.add('is-bad');
              verdict.hidden = false;
            }
          }
        });

        /* تحديث شريط النقاط والتقدّم فوراً */
        const scorePill = playShellCard.querySelector('.hud-pill-score');
        if (scorePill) {
          scorePill.textContent = `النقاط: ${updatedState.score.toLocaleString('ar-SA')}`;
        }
        const newPercent = Math.round((nextIndex / challenges.length) * 100);
        const progressBar = playShellCard.querySelector('.play-progress-bar');
        const progressFill = playShellCard.querySelector('.play-progress-fill');
        const percentText = playShellCard.querySelector('.topic-count');
        if (progressBar) progressBar.setAttribute('aria-valuenow', String(newPercent));
        if (progressFill) progressFill.style.width = `${newPercent}%`;
        if (percentText) percentText.textContent = `${newPercent}%`;

        /* عرض التغذية الراجعة التعليمية */
        feedbackEl.className = `feedback-panel ${pickedGood ? 'is-correct' : 'is-incorrect'}`;
        feedbackEl.innerHTML = `
          <div class="feedback-head">
            <h3 class="feedback-status">
              ${
                pickedGood
                  ? `إجابة صحيحة! أحسنت (+${earnedPoints} نقطة${streakBonus ? ' مع مكافأة السلسلة' : ''})`
                  : 'إجابة غير موفّقة — التصميم الآخر هو المتوافق مع الوصولية'
              }
            </h3>
            <span class="feedback-wcag-badge">
              WCAG ${escapeHtml(challenge.wcagCode)} (${escapeHtml(challenge.wcagLevel)}) • ${escapeHtml(challenge.criterionAr)}
            </span>
          </div>

          <div class="feedback-details">
            <div class="feedback-box">
              <strong>لماذا ينجح التصميم المتوافق؟</strong>
              <p>${escapeHtml(challenge.whyGood)}</p>
            </div>
            <div class="feedback-box">
              <strong>كيف نصلح العائق في التصميم الآخر؟</strong>
              <p>${escapeHtml(challenge.howToFix)}</p>
            </div>
          </div>

          <div class="feedback-actions">
            <span class="blog-read-time">${escapeHtml(challenge.criterionEn)}</span>
            <button type="button" class="btn btn-primary" id="next-challenge-btn">
              <span>${isLast ? 'عرض النتيجة النهائية' : 'التحدّي التالي'}</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M19 12H5M5 12L11 6M5 12L11 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
        `;
        feedbackEl.hidden = false;

        announce(
          pickedGood
            ? `إجابة صحيحة! حصلت على ${earnedPoints} نقطة. معيار ${challenge.criterionAr}.`
            : `إجابة غير صحيحة. التصميم الآخر هو المتوافق وفق معيار ${challenge.criterionAr}.`
        );

        const nextBtn = feedbackEl.querySelector('#next-challenge-btn');
        if (nextBtn) {
          nextBtn.focus();
          nextBtn.addEventListener('click', () => {
            if (isLast) {
              if (currentUser) {
                renderTopicSummary(topic, challenges, updatedState);
              } else {
                renderAuthGate(topic, challenges, updatedState);
              }
            } else {
              renderChallengeRound(topic, challenges, updatedState);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          });
        }
      });
    });
  }

  function getCountdownParts(remainingMs) {
    const clamped = Math.max(0, remainingMs);
    const totalSeconds = Math.floor(clamped / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const totalHours = Math.floor(totalSeconds / 3600);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return { days, totalHours, hours, minutes, seconds };
  }

  function buildLinkedInShareText({
    topic,
    correct,
    total,
    accuracy,
    errors,
    durationSeconds,
    rankTitle,
    shareUrl,
  }) {
    return [
      `أتممت تحدّي «محور ${topic.ar}» في لعبة تحدّي الوصولية الرقمية!`,
      `• النتيجة: ${correct} من ${total} (${formatErrorsAr(errors)} • دقة ${accuracy}%)`,
      `• الوقت المستغرق: ${formatDurationAr(durationSeconds)}`,
      `• التقييم: ${rankTitle}`,
      '',
      `جرّبوا اختبار مهاراتكم في معايير WCAG 2.2 هنا:`,
      shareUrl || PUBLIC_GAME_URL,
      '',
      '#الوصولية_الرقمية #WCAG #عام_الذكاء_الاصطناعي #صنع_في_السعودية',
    ].join('\n');
  }

  function getNextTopicFor(currentTopicId) {
    if (!Array.isArray(WCAG_TOPICS) || WCAG_TOPICS.length <= 1) return null;
    const currentIndex = WCAG_TOPICS.findIndex((t) => t.id === currentTopicId);
    const startIdx = currentIndex >= 0 ? currentIndex : 0;
    const allProgress = loadTopicProgress();
    const now = Date.now();

    for (let offset = 1; offset < WCAG_TOPICS.length; offset += 1) {
      const candidate = WCAG_TOPICS[(startIdx + offset) % WCAG_TOPICS.length];
      const st = allProgress[candidate.id];
      if (!st || !st.finished) {
        return candidate;
      }
    }

    for (let offset = 1; offset < WCAG_TOPICS.length; offset += 1) {
      const candidate = WCAG_TOPICS[(startIdx + offset) % WCAG_TOPICS.length];
      const st = allProgress[candidate.id];
      const unlockAt = Number(st?.completedAt || 0) + REPLAY_COOLDOWN_MS;
      if (!st?.completedAt || now >= unlockAt) {
        return candidate;
      }
    }

    return WCAG_TOPICS[(startIdx + 1) % WCAG_TOPICS.length];
  }

  /* بوابة تسجيل الدخول الإلزامية قبل عرض النتيجة وإدراج الاسم في لوحة الصدارة */
  function renderAuthGate(topic, challenges, rawState) {
    clearCooldownTimer();

    const state = rawState.completedAt
      ? rawState
      : saveTopicProgress(topic.id, { completedAt: Date.now() });

    const nextTopic = getNextTopicFor(topic.id);
    const returnHash = `#play/${topic.id}`;
    const errorHtml =
      authErrorCode && AUTH_ERROR_MESSAGES[authErrorCode]
        ? `<div class="auth-alert" role="alert"><p>${escapeHtml(AUTH_ERROR_MESSAGES[authErrorCode])}</p></div>`
        : '';

    const setupHintHtml =
      authLoaded && !authProviders.google && !authProviders.linkedin
        ? `<p class="auth-provider-note">ملاحظة للمالك: لتفعيل الأزرار على الخادم، أضيفي مفاتيح <code>GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET</code> و <code>LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET</code> في متغيرات Railway.</p>`
        : '';

    playShellCard.innerHTML = `
      <div class="auth-gate-card">
        <span class="auth-gate-badge">أتممت جميع التحديات (${challenges.length} من ${challenges.length}) ✓</span>
        <h2 class="auth-gate-title">سجّل دخولك لعرض نتيجتك وإدراج اسمك في لوحة الصدارة</h2>
        <p class="auth-gate-desc">
          حفظنا إجاباتك ووقتك في محور «${escapeHtml(topic.ar)}» بأمان! اختر تسجيل الدخول عبر <strong>LinkedIn</strong> أو <strong>حساب Google</strong> لعرض نتيجتك التفصيلية ومراجعة الأجوبة وإدراج اسمك تلقائياً في لوحة الصدارة.
        </p>

        ${errorHtml}
        ${buildOAuthButtonsHtml(returnHash)}
        ${setupHintHtml}

        <div class="summary-actions">
          ${
            nextTopic
              ? `
                <a
                  href="#play/${escapeHtml(nextTopic.id)}"
                  class="btn btn-secondary"
                  id="gate-next-topic-btn"
                  title="محور ${escapeHtml(nextTopic.ar)}"
                  aria-label="انتقل للمحور التالي: محور ${escapeHtml(nextTopic.ar)}"
                >
                  <span>انتقل للمحور التالي</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M19 12H5M5 12L11 6M5 12L11 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </a>
              `
              : ''
          }
          <a href="#challenges" class="btn btn-secondary" id="gate-challenges-btn">العودة إلى التحديات</a>
        </div>
      </div>
    `;

    const gateNextLink = playShellCard.querySelector('#gate-next-topic-btn');
    if (gateNextLink && nextTopic) {
      gateNextLink.addEventListener('click', (event) => {
        event.preventDefault();
        setActiveView('play', { topicId: nextTopic.id, updateHash: true, moveFocus: true });
      });
    }

    const backLink = playShellCard.querySelector('#gate-challenges-btn');
    if (backLink) {
      backLink.addEventListener('click', (event) => {
        event.preventDefault();
        setActiveView('challenges', { updateHash: true, moveFocus: true });
      });
    }

    announce('أتممت التحديات! سجّل دخولك عبر LinkedIn أو Google لعرض نتيجتك وحفظها في لوحة الصدارة.');
  }

  /* شاشة إتمام المحور وحفظ النتيجة التلقائي باسم الحساب والعدّاد التنازلي ومراجعة الأجوبة ومشاركة LinkedIn */
  function renderTopicSummary(topic, challenges, rawState) {
    clearCooldownTimer();

    if (!currentUser) {
      renderAuthGate(topic, challenges, rawState);
      return;
    }

    /* ضمان وجود وقت الإتمام لبدء عدّاد الـ 24 ساعة */
    const state = rawState.completedAt
      ? rawState
      : saveTopicProgress(topic.id, { completedAt: Date.now() });

    const total = challenges.length;
    const correct = state.correctCount || 0;
    const errors = Math.max(0, total - correct);
    const accuracy = Math.round((correct / total) * 100);
    const score = state.score || 0;
    const durationMs = Math.max(50, Math.round(state.elapsedMs || total * 12_000));
    const durationSeconds = Number((durationMs / 1000).toFixed(2));
    const rankTitle = getPerformanceTitle(accuracy);
    const nextTopic = getNextTopicFor(topic.id);
    const accountName = currentUser.name || state.savedPlayerName || '';
    const providerLabel = currentUser.provider === 'linkedin' ? 'LinkedIn' : 'Google';

    const unlockAtMs = Number(state.completedAt) + REPLAY_COOLDOWN_MS;
    const initialRemainingMs = Math.max(0, unlockAtMs - Date.now());
    const isCooldownActive = initialRemainingMs > 0;
    const unlockDateFormatted = new Date(unlockAtMs).toLocaleString('ar-SA', {
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const sharePageUrl = `${PUBLIC_GAME_URL}/share?topic=${encodeURIComponent(
      topic.id
    )}&correct=${correct}&total=${total}&acc=${accuracy}&sec=${durationSeconds}`;
    const shareText = buildLinkedInShareText({
      topic,
      correct,
      total,
      accuracy,
      errors,
      durationSeconds,
      rankTitle,
      shareUrl: sharePageUrl,
    });
    const linkedInShareUrl = `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(
      shareText
    )}`;

    const leaderboardSectionHtml = `
      <div class="play-ready-banner" id="auto-save-status-card" role="status">
        <strong>${
          state.savedToLeaderboard
            ? 'تم إدراج نتيجتك في لوحة الصدارة ✓'
            : 'جاري إدراج نتيجتك في لوحة الصدارة...'
        }</strong>
        <p id="auto-save-status-text">
          ${
            state.savedToLeaderboard
              ? `تم تسجيل نتيجتك باسم «${escapeHtml(accountName)}» (عبر ${providerLabel}) تلقائياً في لوحة الصدارة.`
              : `جاري حفظ نتيجتك باسم «${escapeHtml(accountName)}» (عبر ${providerLabel})...`
          }
        </p>
      </div>
    `;

    const initParts = getCountdownParts(initialRemainingMs);
    const cooldownCardHtml = isCooldownActive
      ? `
        <div class="cooldown-card" id="cooldown-card" aria-label="العدّاد التنازلي لإعادة اختبار المحور">
          <div class="cooldown-header">
            <h3 class="cooldown-title">يمكنك إعادة الإختبار بالمحور بعد :</h3>
            <p class="cooldown-note">متاح مجدداً بتاريخ ${escapeHtml(unlockDateFormatted)}</p>
          </div>
          <div class="countdown-grid" aria-hidden="true">
            <div class="countdown-unit">
              <span class="countdown-num" id="cd-hours">${String(initParts.totalHours).padStart(2, '0')}</span>
              <span class="countdown-label">ساعة</span>
            </div>
            <div class="countdown-unit">
              <span class="countdown-num" id="cd-minutes">${String(initParts.minutes).padStart(2, '0')}</span>
              <span class="countdown-label">دقيقة</span>
            </div>
            <div class="countdown-unit">
              <span class="countdown-num" id="cd-seconds">${String(initParts.seconds).padStart(2, '0')}</span>
              <span class="countdown-label">ثانية</span>
            </div>
          </div>
          <p class="cooldown-note">يمكنك خلال هذه الفترة مراجعة جميع الأجوبة والشرح بالأسفل للاستفادة الكاملة.</p>
        </div>
      `
      : '';

    const answerMap = new Map(
      (Array.isArray(state.answers) ? state.answers : []).map((a) => [a.challengeId, a])
    );

    const reviewItemsHtml = challenges
      .map((ch, idx) => {
        const record = answerMap.get(ch.id);
        let statusBadge = '<span class="feedback-wcag-badge">مراجعة المعيار</span>';
        let itemStateClass = '';
        if (record) {
          if (record.pickedGood) {
            statusBadge = '<span class="choice-verdict is-good">✓ إجابتك كانت صحيحة</span>';
            itemStateClass = 'is-user-correct';
          } else {
            statusBadge = '<span class="choice-verdict is-bad">✕ أخطأت في هذا التحدّي</span>';
            itemStateClass = 'is-user-wrong';
          }
        }
        const encodedImg = encodeURI(ch.image);

        return `
          <article class="review-item ${itemStateClass}">
            <div class="review-item-head">
              <h3 class="review-item-title">${idx + 1}. ${escapeHtml(ch.criterionAr)} (WCAG ${escapeHtml(ch.wcagCode)} • ${escapeHtml(ch.wcagLevel)})</h3>
              ${statusBadge}
            </div>
            <p class="challenge-hint">${escapeHtml(ch.question)}</p>

            <div class="review-compare-grid">
              <div class="review-compare-card is-good-card">
                <span class="choice-verdict is-good">✓ التصميم المتوافق</span>
                <div class="choice-crop-frame">
                  <img src="${encodedImg}" alt="${escapeHtml(ch.goodAlt)}" class="choice-crop-img crop-top-left" ${ch.goodCropStyle ? `style="${escapeHtml(ch.goodCropStyle)}"` : ''} loading="lazy">
                </div>
              </div>
              <div class="review-compare-card is-bad-card">
                <span class="choice-verdict is-bad">✕ يحتوي على عائق وصولية</span>
                <div class="choice-crop-frame">
                  <img src="${encodedImg}" alt="${escapeHtml(ch.badAlt)}" class="choice-crop-img crop-top-right" ${ch.badCropStyle ? `style="${escapeHtml(ch.badCropStyle)}"` : ''} loading="lazy">
                </div>
              </div>
            </div>

            <div class="feedback-details">
              <div class="feedback-box">
                <strong>لماذا ينجح التصميم المتوافق؟</strong>
                <p>${escapeHtml(ch.whyGood)}</p>
              </div>
              <div class="feedback-box">
                <strong>كيف نصلح العائق في التصميم الآخر؟</strong>
                <p>${escapeHtml(ch.howToFix)}</p>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    playShellCard.innerHTML = `
      <div class="summary-panel">
        <div class="summary-hero">
          <span class="summary-rank-pill">${escapeHtml(rankTitle)}</span>
          <h2 class="summary-title">أتممت محور ${escapeHtml(topic.ar)}!</h2>
          <p class="summary-subtitle">
            أجبت بشكل صحيح على ${correct} من ${total} تحديات (${formatErrorsAr(errors)}) خلال ${formatDurationAr(durationSeconds)} بدقة ${accuracy}%.
          </p>
        </div>

        ${buildTopicTributeHtml(topic, { compact: false })}

        <dl class="brief-stats" aria-label="ملخص نتيجتك">
          <div class="brief-stat">
            <dt>الوقت المستغرق</dt>
            <dd>${escapeHtml(formatDurationAr(durationSeconds))}</dd>
          </div>
          <div class="brief-stat">
            <dt>الأخطاء والدقة</dt>
            <dd>${escapeHtml(formatErrorsAr(errors))} (${accuracy}%)</dd>
          </div>
          <div class="brief-stat">
            <dt>مجموع النقاط</dt>
            <dd>${score.toLocaleString('ar-SA')} نقطة</dd>
          </div>
        </dl>

        ${leaderboardSectionHtml}

        <div class="share-card">
          <div class="share-card-top">
            <div class="share-card-text">
              <strong>شارك إنجازك في الوصولية الرقمية</strong>
              <p>انشر نتيجتك على LinkedIn وستظهر بطاقة الموقع تلقائياً في المنشور.</p>
            </div>
            <div class="share-actions">
              <a
                href="${linkedInShareUrl}"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-primary"
                id="share-linkedin-btn"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M4.98 3.5A2.5 2.5 0 1 1 5 8.5a2.5 2.5 0 0 1-.02-5ZM3 9h4v12H3V9Zm7 0h3.8v1.65h.05c.53-1 1.83-2.05 3.77-2.05C21.65 8.6 22 11.1 22 14.35V21h-4v-5.85c0-1.4-.03-3.2-1.95-3.2-1.95 0-2.25 1.52-2.25 3.1V21h-4V9Z"/>
                </svg>
                <span>مشاركة على LinkedIn</span>
              </a>
              <button type="button" class="btn btn-secondary" id="copy-share-text-btn">
                نسخ نص المشاركة
              </button>
            </div>
          </div>

          <p id="share-copy-status" class="share-copy-status" aria-live="polite" hidden></p>
        </div>

        ${cooldownCardHtml}

        <div class="summary-actions">
          ${
            nextTopic
              ? `
                <a
                  href="#play/${escapeHtml(nextTopic.id)}"
                  class="btn btn-primary"
                  id="summary-next-topic-btn"
                  title="محور ${escapeHtml(nextTopic.ar)}"
                  aria-label="انتقل للمحور التالي: محور ${escapeHtml(nextTopic.ar)}"
                >
                  <span>انتقل للمحور التالي</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M19 12H5M5 12L11 6M5 12L11 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </a>
              `
              : ''
          }
          <button
            type="button"
            class="btn btn-secondary"
            id="replay-topic-btn"
            ${isCooldownActive ? 'disabled' : ''}
          >
            ${isCooldownActive ? 'إعادة الاختبار متاحة بعد 24 ساعة' : 'إعادة المحور من جديد'}
          </button>
          <a href="#leaderboard" class="btn btn-secondary" id="summary-leaderboard-btn">استعراض لوحة الصدارة</a>
          <a href="#challenges" class="btn btn-secondary" id="summary-challenges-btn">اختيار محور آخر</a>
        </div>

        <section class="review-section" aria-labelledby="review-section-heading">
          <div class="review-toggle-row">
            <h2 id="review-section-heading" class="brief-heading">مراجعة الأجوبة والشرح (${total} تحديات)</h2>
            <button
              type="button"
              class="btn btn-secondary"
              id="review-toggle-btn"
              aria-expanded="false"
              aria-controls="review-list"
            >
              عرض جميع الأجوبة والشرح
            </button>
          </div>
          <div id="review-list" class="review-list" hidden>
            ${reviewItemsHtml}
          </div>
        </section>
      </div>
    `;

    /* تحديث العدّاد التنازلي كل ثانية عند نشاط فترة الانتظار */
    if (isCooldownActive) {
      const daysEl = playShellCard.querySelector('#cd-days');
      const hoursEl = playShellCard.querySelector('#cd-hours');
      const minsEl = playShellCard.querySelector('#cd-minutes');
      const secsEl = playShellCard.querySelector('#cd-seconds');
      const cooldownCardEl = playShellCard.querySelector('#cooldown-card');
      const replayBtnEl = playShellCard.querySelector('#replay-topic-btn');

      activeCooldownTimerId = window.setInterval(() => {
        const remaining = unlockAtMs - Date.now();
        if (remaining <= 0) {
          clearCooldownTimer();
          if (cooldownCardEl) cooldownCardEl.hidden = true;
          if (replayBtnEl) {
            replayBtnEl.disabled = false;
            replayBtnEl.textContent = 'إعادة المحور من جديد';
          }
          announce('أصبحت إعادة اختبار المحور متاحة الآن');
          return;
        }
        const parts = getCountdownParts(remaining);
        if (hoursEl) hoursEl.textContent = String(parts.totalHours).padStart(2, '0');
        if (minsEl) minsEl.textContent = String(parts.minutes).padStart(2, '0');
        if (secsEl) secsEl.textContent = String(parts.seconds).padStart(2, '0');
      }, 1000);
    }

    /* إدراج النتيجة تلقائياً في لوحة الصدارة باسم الحساب الموثّق (Google أو LinkedIn) */
    if (!state.savedToLeaderboard && currentUser) {
      const statusCard = playShellCard.querySelector('#auto-save-status-card');
      const statusTitle = statusCard?.querySelector('strong');
      const statusText = playShellCard.querySelector('#auto-save-status-text');

      submitScoreToLeaderboard({
        name: currentUser.name,
        topicId: topic.id,
        topic: topic.ar,
        accuracy,
        errors,
        durationSeconds,
        durationMs,
        score,
      }).then((result) => {
        if (result.ok && result.mode === 'server') {
          savePlayerName(currentUser.name);
          saveTopicProgress(topic.id, {
            savedToLeaderboard: true,
            savedPlayerName: currentUser.name,
          });
          if (statusTitle) statusTitle.textContent = 'تم إدراج نتيجتك في لوحة الصدارة ✓';
          if (statusText) {
            statusText.textContent = `تم تسجيل نتيجتك باسم «${currentUser.name}» (عبر ${providerLabel}) تلقائياً في لوحة الصدارة.`;
          }
          announce('تم إدراج نتيجتك تلقائياً في لوحة الصدارة بنجاح');
        } else if (statusText) {
          statusText.textContent =
            result.error || 'تم حفظ نتيجتك محلياً مؤقتاً، وسيُعاد إرسالها للوحة الصدارة تلقائياً عند التحديث.';
        }
      });
    }

    const shareLinkedInBtn = playShellCard.querySelector('#share-linkedin-btn');
    const copyBtn = playShellCard.querySelector('#copy-share-text-btn');
    const copyStatus = playShellCard.querySelector('#share-copy-status');

    if (shareLinkedInBtn) {
      shareLinkedInBtn.addEventListener('click', () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(shareText).catch(() => {});
        }
        if (copyStatus) {
          copyStatus.textContent =
            'تم فتح منشور LinkedIn بنص النتيجة وبطاقة الصورة (وإذا تأخر تحميل معاينة الصورة في LinkedIn اضغطي مسافة واحدة بعد الرابط).';
          copyStatus.hidden = false;
        }
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(shareText);
          if (copyStatus) {
            copyStatus.textContent = 'تم نسخ نص المشاركة بنجاح ✓ يمكنك لصقه مباشرة في LinkedIn.';
            copyStatus.hidden = false;
          }
          announce('تم نسخ نص المشاركة بنجاح');
        } catch {
          if (copyStatus) {
            copyStatus.textContent = 'تعذّر النسخ التلقائي — يمكنك استخدام زر «مشاركة على LinkedIn» مباشرة.';
            copyStatus.hidden = false;
          }
        }
      });
    }

    const reviewToggleBtn = playShellCard.querySelector('#review-toggle-btn');
    const reviewListEl = playShellCard.querySelector('#review-list');
    if (reviewToggleBtn && reviewListEl) {
      reviewToggleBtn.addEventListener('click', () => {
        const isExpanded = reviewToggleBtn.getAttribute('aria-expanded') === 'true';
        const nextExpanded = !isExpanded;
        reviewToggleBtn.setAttribute('aria-expanded', String(nextExpanded));
        reviewListEl.hidden = !nextExpanded;
        reviewToggleBtn.textContent = nextExpanded
          ? 'إخفاء مراجعة الأجوبة'
          : 'عرض جميع الأجوبة والشرح';
        announce(nextExpanded ? 'تم عرض مراجعة جميع الأجوبة والشرح' : 'تم إخفاء مراجعة الأجوبة');
      });
    }

    const nextTopicLink = playShellCard.querySelector('#summary-next-topic-btn');
    if (nextTopicLink && nextTopic) {
      nextTopicLink.addEventListener('click', (event) => {
        event.preventDefault();
        clearCooldownTimer();
        setActiveView('play', { topicId: nextTopic.id, updateHash: true, moveFocus: true });
      });
    }

    const replayBtn = playShellCard.querySelector('#replay-topic-btn');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        if (Date.now() < unlockAtMs) return;
        const freshState = resetTopicProgress(topic.id);
        renderChallengeRound(topic, challenges, freshState);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        announce(`تمت إعادة بدء محور ${topic.ar}`);
      });
    }

    const lbLink = playShellCard.querySelector('#summary-leaderboard-btn');
    if (lbLink) {
      lbLink.addEventListener('click', (event) => {
        event.preventDefault();
        setActiveView('leaderboard', { updateHash: true, moveFocus: true });
      });
    }

    const chLink = playShellCard.querySelector('#summary-challenges-btn');
    if (chLink) {
      chLink.addEventListener('click', (event) => {
        event.preventDefault();
        setActiveView('challenges', { updateHash: true, moveFocus: true });
      });
    }

    announce(`أحسنت! أتممت محور ${topic.ar} بنسبة دقة ${accuracy} بالمئة ومجموع ${score} نقطة.`);
  }

  /* عرض ساحة المحور بعد الضغط على بدء / استمرار */
  function renderPlayArena(topic) {
    if (!playShellCard || !topic) return;
    const progress = markTopicStarted(topic.id);
    const countLabel = formatChallengeCount(topic.count);

    if (playTopicMeta) {
      playTopicMeta.textContent = `${topic.en} • ${countLabel}`;
    }
    if (playHeading) {
      playHeading.textContent = `محور ${topic.ar}`;
    }
    if (playSubtitle) {
      playSubtitle.textContent = topic.definition;
    }

    const topicChallenges =
      (window.ACCESSIBILITY_CHALLENGES && window.ACCESSIBILITY_CHALLENGES[topic.id]) || null;

    if (Array.isArray(topicChallenges) && topicChallenges.length > 0) {
      if (progress.finished) {
        if (currentUser) {
          renderTopicSummary(topic, topicChallenges, progress);
        } else {
          renderAuthGate(topic, topicChallenges, progress);
        }
      } else if ((progress.completed || 0) === 0) {
        renderTopicInstructions(topic, topicChallenges, progress);
      } else {
        renderChallengeRound(topic, topicChallenges, progress);
      }
      return;
    }

    const completed = Math.min(progress.completed || 0, topic.count);
    const percent = Math.round((completed / topic.count) * 100);
    const focusHtml = topic.focusAreas
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');

    playShellCard.innerHTML = `
      <div class="play-progress-row">
        <strong>تقدّمك في هذا المحور: ${completed} من ${topic.count}</strong>
        <span class="topic-count">${percent}%</span>
      </div>
      <div class="play-progress-bar" role="progressbar" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100" aria-label="نسبة إنجاز محور ${escapeHtml(topic.ar)}">
        <div class="play-progress-fill" style="width: ${percent}%"></div>
      </div>

      <div class="brief-section">
        <h2 class="brief-heading">موضوعات التحدّي في هذا المحور</h2>
        <ul class="brief-focus-list">${focusHtml}</ul>
      </div>

      <div class="play-ready-banner">
        <strong>ساحة التحدّي جاهزة لربط جولات اللعب!</strong>
        <p>تم حفظ بدئك لهذا المحور — عند عودتك لصفحة التحديات سيتحوّل زر النافذة تلقائياً إلى «استمرار». قريباً سنضيف جولات هذا المحور أيضاً.</p>
      </div>
    `;
  }

  function closeDialog() {
    if (!dialogBackdrop || dialogBackdrop.hidden) return;
    dialogBackdrop.hidden = true;
    document.body.style.overflow = '';
    if (lastFocusedBeforeDialog && typeof lastFocusedBeforeDialog.focus === 'function') {
      lastFocusedBeforeDialog.focus();
    }
  }

  function handleDialogKeydown(event) {
    if (dialogBackdrop.hidden) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      closeDialog();
      return;
    }

    if (event.key === 'Tab') {
      const focusable = getFocusableElements(dialogBackdrop);
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  /* ربط الأحداث */
  viewLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      setActiveView(link.dataset.viewLink, { updateHash: true, moveFocus: true });
    });
  });

  window.addEventListener('hashchange', syncViewFromHash);

  if (menuToggleBtn) {
    menuToggleBtn.addEventListener('click', toggleMobileMenu);
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && primaryNav && primaryNav.classList.contains('is-open')) {
      closeMobileMenu();
      menuToggleBtn.focus();
    }
    handleDialogKeydown(event);
  });

  /* تحميل المقالات من /api/blog (على Railway) مع احتياطي blog-data.json */
  async function loadBlogArticles() {
    const endpoints = ['/api/blog', './blog-data.json'];
    for (const url of endpoints) {
      try {
        const response = await fetch(url, { cache: 'no-cache' });
        if (!response.ok) continue;
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          blogArticles = data;
          renderBlogList(activeBlogFilter);
          if (window.location.hash.startsWith('#blog/')) {
            syncViewFromHash();
          }
          return;
        }
      } catch {
        /* تجربة المصدر التالي */
      }
    }
  }

  /* بطاقة الاشتراك في النشرة البريدية الدورية لملخصات المقالات */
  function renderNewsletterBanner(statusMessage = '') {
    if (!newsletterBanner) return;

    const isSignedIn = Boolean(currentUser);
    const isSubscribed = Boolean(currentUser && currentUser.newsletterOptIn);
    const userEmail = currentUser && currentUser.email ? currentUser.email : '';

    if (isSignedIn) {
      newsletterBanner.innerHTML = `
        <div class="newsletter-banner-copy">
          <span class="newsletter-pill${isSubscribed ? ' is-subscribed' : ''}">
            ${isSubscribed ? '✓ مشترك في النشرة الدورية' : '✉️ النشرة الدورية للمقالات'}
          </span>
          <h2 id="newsletter-heading" class="newsletter-title">
            ${
              isSubscribed
                ? 'ستصلك خلاصة أحدث مقالات وأبحاث الوصولية دورياً'
                : 'احصل على ملخّص دوري لأحدث أبحاث ومعايير الوصولية'
            }
          </h2>
          <p class="newsletter-desc">
            ${
              isSubscribed
                ? `الاشتراك مفعّل على بريد حسابك ${userEmail ? `<span class="newsletter-email-chip">${escapeHtml(userEmail)}</span>` : ''} — يمكنك الإلغاء بضغطة واحدة في أي وقت.`
                : `بضغطة واحدة نرسل لك خلاصة موثّقة لأحدث مقالات WCAG والأبحاث العلمية على بريد حسابك ${userEmail ? `<span class="newsletter-email-chip">${escapeHtml(userEmail)}</span>` : ''} دون أي رسائل مزعجة.`
            }
          </p>
        </div>
        <div class="newsletter-actions">
          <button
            type="button"
            class="btn ${isSubscribed ? 'btn-secondary' : 'btn-primary'}"
            id="blog-newsletter-toggle-btn"
            aria-pressed="${isSubscribed ? 'true' : 'false'}"
          >
            <span>${isSubscribed ? 'إلغاء الاشتراك' : 'اشترك في النشرة الدورية'}</span>
          </button>
          <a
            href="/api/newsletter/preview"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-secondary"
          >
            <span>معاينة شكل الرسالة</span>
          </a>
        </div>
        ${statusMessage ? `<p class="newsletter-status-msg" role="status">${escapeHtml(statusMessage)}</p>` : ''}
      `;

      const toggleBtn = newsletterBanner.querySelector('#blog-newsletter-toggle-btn');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', async () => {
          const nextState = !Boolean(currentUser && currentUser.newsletterOptIn);
          toggleBtn.disabled = true;
          try {
            const res = await fetch('/api/newsletter/toggle', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ subscribed: nextState }),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.ok) {
              currentUser.newsletterOptIn = Boolean(data.subscribed);
              const msg = data.subscribed
                ? 'تم تفعيل اشتراكك في النشرة البريدية بنجاح! ستصلك الملخصات الدورية تلقائياً.'
                : 'تم إلغاء اشتراكك في النشرة البريدية بنجاح.';
              renderNewsletterBanner(msg);
              announce(msg);
              return;
            }
            renderNewsletterBanner(data.error || 'تعذّر تحديث الاشتراك حالياً، يرجى المحاولة لاحقاً.');
          } catch {
            renderNewsletterBanner('تعذّر الاتصال بالخادم لتحديث الاشتراك.');
          }
        });
      }
      return;
    }

    newsletterBanner.innerHTML = `
      <div class="newsletter-banner-copy">
        <span class="newsletter-pill">✉️ النشرة البريدية الدورية</span>
        <h2 id="newsletter-heading" class="newsletter-title">
          اشترك لتصلك خلاصة أحدث مقالات وأبحاث الوصولية الرقمية
        </h2>
        <p class="newsletter-desc">
          سجّل دخولك عبر Google أو LinkedIn لتفعيل الاشتراك بضغطة واحدة على بريدك الموثّق، مع إمكانية الإلغاء في أي وقت.
        </p>
      </div>
      <div class="newsletter-actions">
        <button type="button" class="btn btn-primary" id="blog-newsletter-signin-btn">
          <span>سجّل دخولك للاشتراك</span>
        </button>
        <a
          href="/api/newsletter/preview"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-secondary"
        >
          <span>معاينة شكل الرسالة</span>
        </a>
      </div>
    `;

    const signInBtn = newsletterBanner.querySelector('#blog-newsletter-signin-btn');
    if (signInBtn) {
      signInBtn.addEventListener('click', () => openSignInDialog('#blog'));
    }
  }

  window.__a11ySyncNewsletterState = (subscribed) => {
    if (currentUser) {
      currentUser.newsletterOptIn = Boolean(subscribed);
      renderNewsletterBanner();
    }
  };

  /* استخراج الـ GIF الواحد المخصّص للمقال (الأولوية للقسم 0 مع التوافق مع أي GIF محفوظ سابقاً) */
  function getArticleCoverGif(article) {
    if (!article || !Array.isArray(article.sections)) return null;
    const sec0 = article.sections[0];
    if (sec0 && sec0.gifUrl && isSafeHttpUrl(sec0.gifUrl)) {
      return {
        url: sec0.gifUrl,
        alt: sec0.gifAlt || article.title || 'صورة توضيحية متحركة',
        secIdx: 0,
      };
    }
    for (let i = 1; i < article.sections.length; i += 1) {
      const s = article.sections[i];
      if (s && s.gifUrl && isSafeHttpUrl(s.gifUrl)) {
        return {
          url: s.gifUrl,
          alt: s.gifAlt || article.title || 'صورة توضيحية متحركة',
          secIdx: i,
        };
      }
    }
    return null;
  }

  /* بناء قائمة مقالات المدونة وقارئ المقال */
  function renderBlogList(filter = 'all') {
    renderNewsletterBanner();
    if (!blogGrid) return;
    activeBlogFilter = filter;

    const filtered = blogArticles.filter((article) => {
      if (filter === 'all') return true;
      return article.category === filter;
    });

    blogGrid.innerHTML = '';
    const fragment = document.createDocumentFragment();

    filtered.forEach((article) => {
      const safeCategory = ['standards', 'ai', 'research'].includes(article.category)
        ? article.category
        : 'research';
      const coverGif = getArticleCoverGif(article);
      const isFeaturedCard = Boolean(article.featured && filter === 'all');
      const card = document.createElement('article');
      card.className = `blog-card${isFeaturedCard ? ' is-featured' : ''}${coverGif ? ' has-gif' : ''}`;
      const gifFigureHtml = coverGif
        ? `<div class="blog-card-gif-wrap">
             <img
               src="${escapeHtml(coverGif.url)}"
               alt=""
               class="blog-card-gif"
               loading="lazy"
             >
           </div>`
        : '';

      if (isFeaturedCard && coverGif) {
        card.innerHTML = `
          <div class="blog-card-featured-grid">
            <div class="blog-card-featured-body">
              <div>
                <div class="blog-card-meta">
                  <span class="blog-featured-badge">مقال مميز</span>
                  <span class="blog-tag tag-${safeCategory}">${escapeHtml(article.categoryLabel)}</span>
                  <span class="blog-date">${escapeHtml(article.date)}</span>
                </div>
                <h2 class="blog-card-title">${escapeHtml(article.title)}</h2>
                <p class="blog-card-excerpt">${escapeHtml(article.excerpt)}</p>
              </div>
              <div class="blog-card-footer">
                <span class="blog-read-time">${escapeHtml(article.readTime)}</span>
                <button type="button" class="blog-read-btn" data-article-slug="${escapeHtml(article.slug)}">
                  <span>اقرأ المقال</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M19 12H5M5 12L11 6M5 12L11 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </button>
              </div>
            </div>
            ${gifFigureHtml}
          </div>
        `;
      } else {
        card.innerHTML = `
          <div>
            ${gifFigureHtml}
            <div class="blog-card-meta">
              ${article.featured ? '<span class="blog-featured-badge">مقال مميز</span>' : ''}
              <span class="blog-tag tag-${safeCategory}">${escapeHtml(article.categoryLabel)}</span>
              <span class="blog-date">${escapeHtml(article.date)}</span>
            </div>
            <h2 class="blog-card-title">${escapeHtml(article.title)}</h2>
            <p class="blog-card-excerpt">${escapeHtml(article.excerpt)}</p>
          </div>
          <div class="blog-card-footer">
            <span class="blog-read-time">${escapeHtml(article.readTime)}</span>
            <button type="button" class="blog-read-btn" data-article-slug="${escapeHtml(article.slug)}">
              <span>اقرأ المقال</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M19 12H5M5 12L11 6M5 12L11 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
        `;
      }

      const readBtn = card.querySelector('.blog-read-btn');
      readBtn.addEventListener('click', () => {
        lastFocusedArticleTrigger = readBtn;
        showBlogArticle(article.slug, { updateHash: true, moveFocus: true });
      });

      fragment.appendChild(card);
    });

    blogGrid.appendChild(fragment);

    if (blogCount) {
      blogCount.textContent = `عرض ${filtered.length} من ${blogArticles.length} مقالات`;
    }
  }

  function showBlogArticle(slug, { updateHash = true, moveFocus = true } = {}) {
    if (!blogListContainer || !blogReader || !blogArticleContent) return;
    const article = blogArticles.find((item) => item.slug === slug);
    if (!article) {
      showBlogList({ updateHash, moveFocus });
      return;
    }

    const safeCategory = ['standards', 'ai', 'research'].includes(article.category)
      ? article.category
      : 'research';
    const isAdminEditor = Boolean(currentUser && currentUser.isAdmin);

    const coverGif = getArticleCoverGif(article);
    const activeGifSecIdx = coverGif ? coverGif.secIdx : 0;
    const hasArticleGif = Boolean(coverGif);
    const articleGifUrl = coverGif ? coverGif.url : '';
    const articleGifAlt = coverGif ? coverGif.alt : article.title || 'صورة توضيحية متحركة';

    const adminBannerHtml = isAdminEditor
      ? `<div class="blog-admin-gif-banner" role="region" aria-label="أدوات المدير لإضافة الـ GIF">
           <div>
             <strong>وضع المدير مفعّل:</strong>
             اختر GIF واحداً لهذا المقال ليُحفظ فوراً ويظهر في مربع المقال بصفحة المقالات، وفي صفحة القراءة، وفي النشرة البريدية معاً.
           </div>
           <a href="/api/newsletter/preview" class="blog-admin-preview-link">معاينة النشرة البريدية ←</a>
         </div>`
      : '';

    const articleHeroGifHtml = `<figure class="article-section-gif article-cover-gif" data-blog-gif-slot="${activeGifSecIdx}"${hasArticleGif ? '' : ' hidden'}>
      ${hasArticleGif ? `<img src="${escapeHtml(articleGifUrl)}" alt="${escapeHtml(articleGifAlt)}" loading="lazy">` : ''}
    </figure>`;

    const articleAdminGifEditorHtml = isAdminEditor
      ? `<div class="blog-gif-editor" data-blog-gif-editor="${activeGifSecIdx}" data-section-heading="${escapeHtml(article.title || '')}">
           <div class="blog-gif-editor-bar">
             <button type="button" class="blog-gif-toggle-btn" data-open-picker>
               ${hasArticleGif ? 'تغيير GIF المقال' : '+ إضافة GIF للمقال'}
             </button>
             <button type="button" class="blog-gif-clear-btn" data-clear-gif${hasArticleGif ? '' : ' hidden'}>
               حذف الـ GIF
             </button>
             <span class="blog-gif-save-badge" data-save-badge role="status" aria-live="polite" hidden></span>
           </div>
           <div class="blog-gif-drawer" data-picker-drawer hidden>
             <div class="blog-gif-chips" data-quick-chips></div>
             <div class="blog-gif-search-row">
               <input type="search" class="blog-gif-search-input" data-search-input placeholder="ابحثي بالإنجليزية في GIPHY (مثل: wow, applause, coding, thinking)..." aria-label="البحث عن GIF في GIPHY">
               <button type="button" class="blog-gif-search-btn" data-search-btn>بحث</button>
             </div>
             <p class="blog-gif-status" data-picker-status role="status" hidden></p>
             <div class="blog-gif-grid" data-gif-grid></div>
             <div class="blog-gif-manual-row">
               <input type="url" class="blog-gif-url-input" data-gif-input value="${escapeHtml(articleGifUrl)}" placeholder="أو الصقي رابط GIF مباشر (https://...gif)" aria-label="رابط GIF مباشر">
               <input type="text" class="blog-gif-alt-input" data-alt-input value="${escapeHtml(hasArticleGif ? articleGifAlt : '')}" placeholder="وصف بديل (Alt للوصولية)" aria-label="وصف بديل للصورة">
               <button type="button" class="blog-gif-apply-btn" data-apply-manual>حفظ الرابط</button>
             </div>
           </div>
         </div>`
      : '';

    const sectionsHtml = (article.sections || [])
      .map((section) => {
        const paragraphsHtml = (section.paragraphs || [])
          .map((p) => `<p>${escapeHtml(p)}</p>`)
          .join('');
        const pointsHtml = section.points
          ? `<ul class="article-points">${section.points
              .map(
                (pt) =>
                  `<li><strong>${escapeHtml(pt.label)}</strong> ${escapeHtml(pt.text)}</li>`
              )
              .join('')}</ul>`
          : '';
        return `
          <section class="article-section">
            <h2>${escapeHtml(section.heading)}</h2>
            ${paragraphsHtml}
            ${pointsHtml}
          </section>
        `;
      })
      .join('');

    const validSources = Array.isArray(article.sources)
      ? article.sources.filter((src) => src && isSafeHttpUrl(src.url))
      : [];

    const sourcesHtml =
      validSources.length > 0
        ? `
          <section class="article-sources" aria-label="المصادر والمراجع">
            <h2>المصادر والمراجع</h2>
            <ul class="sources-list">
              ${validSources
                .map(
                  (src) => `
                    <li>
                      <a href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer">
                        ${escapeHtml(src.title || src.url)}
                      </a>
                    </li>
                  `
                )
                .join('')}
            </ul>
          </section>
        `
        : '';

    blogArticleContent.innerHTML = `
      ${adminBannerHtml}
      <div class="blog-card-meta">
        ${article.featured ? '<span class="blog-featured-badge">مقال مميز</span>' : ''}
        <span class="blog-tag tag-${safeCategory}">${escapeHtml(article.categoryLabel)}</span>
        <span class="blog-date">${escapeHtml(article.date)}</span>
        <span class="blog-read-time">• ${escapeHtml(article.readTime)}</span>
      </div>
      <h1 class="article-title">${escapeHtml(article.title)}</h1>
      <p class="article-lead">${escapeHtml(article.excerpt)}</p>
      ${articleHeroGifHtml}
      ${articleAdminGifEditorHtml}
      <div class="article-callout">
        <strong>${escapeHtml(article.calloutTitle)}</strong>
        <p>${escapeHtml(article.calloutText)}</p>
      </div>
      ${sectionsHtml}
      <div class="article-takeaway">
        <strong>${escapeHtml(article.takeawayTitle)}</strong>
        <p>${escapeHtml(article.takeawayText)}</p>
      </div>
      ${sourcesHtml}
    `;

    if (isAdminEditor) {
      wireBlogAdminGifEditors(article);
    }

    blogListContainer.hidden = true;
    blogReader.hidden = false;

    if (window.ProfileModule && typeof window.ProfileModule.recordArticleRead === 'function') {
      window.ProfileModule.recordArticleRead(article.slug);
    }

    renderBreadcrumbs([
      { label: 'الرئيسية', view: 'home', href: '#home' },
      { label: 'المقالات', view: 'blog', href: '#blog' },
      { label: article.title },
    ]);

    if (updateHash) {
      const nextHash = `#blog/${article.slug}`;
      if (window.location.hash !== nextHash) {
        history.pushState(null, '', nextHash);
      }
    }

    window.scrollTo({ top: 0, behavior: 'auto' });

    if (moveFocus) {
      const titleEl = blogArticleContent.querySelector('.article-title');
      if (titleEl) {
        titleEl.setAttribute('tabindex', '-1');
        titleEl.focus();
      }
    }

    announce(`تم فتح مقال: ${article.title}`);
  }

  function wireBlogAdminGifEditors(article) {
    if (!blogArticleContent || !article || !Array.isArray(article.sections)) return;

    const quickTopics = [
      { label: 'مندهش', query: 'mind blown' },
      { label: 'تصفيق', query: 'applause' },
      { label: 'ممتاز', query: 'thumbs up' },
      { label: 'فكرة ذكية', query: 'lightbulb idea' },
      { label: 'احتفال', query: 'celebrate' },
      { label: 'تركيز وتصميم', query: 'typing coding' },
      { label: 'موافق بقوة', query: 'yes nod' },
    ];

    async function persistSectionGif(secIdx, gifUrl, gifAlt, badgeEl) {
      if (badgeEl) {
        badgeEl.textContent = 'جارٍ الحفظ...';
        badgeEl.classList.remove('is-error');
        badgeEl.hidden = false;
      }
      try {
        const res = await fetch('/api/newsletter/save-gif', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            articleSlug: article.slug,
            sectionIndex: secIdx,
            gifUrl,
            gifAlt,
          }),
        });
        const out = await res.json().catch(() => ({}));
        if (res.ok && out.ok) {
          if (article.sections[secIdx]) {
            article.sections[secIdx].gifUrl = gifUrl;
            article.sections[secIdx].gifAlt = gifAlt;
          }
          renderBlogList(activeBlogFilter);
          if (badgeEl) {
            badgeEl.textContent = gifUrl
              ? 'تم الحفظ في بطاقة المقال والقراءة والنشرة ✓'
              : 'تم حذف الـ GIF ✓';
            badgeEl.classList.remove('is-error');
            badgeEl.hidden = false;
          }
          announce(gifUrl ? 'تم حفظ الـ GIF بنجاح في المقال والنشرة.' : 'تم حذف الـ GIF بنجاح.');
          return true;
        }
        if (badgeEl) {
          badgeEl.textContent = out.error || 'تعذّر الحفظ — تأكّدي من تسجيل الدخول بحساب المدير.';
          badgeEl.classList.add('is-error');
          badgeEl.hidden = false;
        }
      } catch {
        if (badgeEl) {
          badgeEl.textContent = 'تعذّر الاتصال بالخادم للحفظ.';
          badgeEl.classList.add('is-error');
          badgeEl.hidden = false;
        }
      }
      return false;
    }

    async function searchGiphy(query, gridEl, statusEl, onSelect) {
      statusEl.textContent = 'جارٍ البحث عن GIFs مناسبة من GIPHY...';
      statusEl.hidden = false;
      gridEl.innerHTML = '';
      try {
        const res = await fetch(
          `/api/newsletter/gifs?q=${encodeURIComponent(query || '')}&limit=12`
        );
        const data = await res.json();
        if (!data.configured) {
          statusEl.textContent = 'مفتاح GIPHY_API_KEY غير مضبوط حالياً.';
          return;
        }
        if (!Array.isArray(data.items) || data.items.length === 0) {
          statusEl.textContent = 'لم يتم العثور على GIFs مطابقة — جرّبي كلمة بحث إنجليزية أخرى.';
          return;
        }
        statusEl.textContent = 'اضغطي على أي GIF لإدراجه وحفظه تلقائياً في المقال والنشرة:';
        data.items.forEach((gif) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'blog-gif-item-btn';
          btn.title = gif.title || 'اختيار هذا الـ GIF';
          const img = document.createElement('img');
          img.src = gif.previewUrl;
          img.alt = gif.title || 'GIF رياكشن';
          img.loading = 'lazy';
          btn.appendChild(img);
          btn.addEventListener('click', () => onSelect(gif));
          gridEl.appendChild(btn);
        });
      } catch {
        statusEl.textContent = 'تعذّر الاتصال بخدمة البحث عن GIFs حالياً.';
      }
    }

    blogArticleContent.querySelectorAll('[data-blog-gif-editor]').forEach((editor) => {
      const secIdx = Number(editor.getAttribute('data-blog-gif-editor'));
      const sectionHeading = editor.getAttribute('data-section-heading') || '';
      const slotEl = blogArticleContent.querySelector(`[data-blog-gif-slot="${secIdx}"]`);
      const openBtn = editor.querySelector('[data-open-picker]');
      const clearBtn = editor.querySelector('[data-clear-gif]');
      const badgeEl = editor.querySelector('[data-save-badge]');
      const drawer = editor.querySelector('[data-picker-drawer]');
      const chipsWrap = editor.querySelector('[data-quick-chips]');
      const searchInput = editor.querySelector('[data-search-input]');
      const searchBtn = editor.querySelector('[data-search-btn]');
      const pickerStatus = editor.querySelector('[data-picker-status]');
      const gifGrid = editor.querySelector('[data-gif-grid]');
      const gifInput = editor.querySelector('[data-gif-input]');
      const altInput = editor.querySelector('[data-alt-input]');
      const applyManualBtn = editor.querySelector('[data-apply-manual]');

      function paintSectionGif(url, altText) {
        const valid = Boolean(url && isSafeHttpUrl(url));
        if (clearBtn) clearBtn.hidden = !valid;
        if (openBtn) {
          openBtn.textContent = valid ? 'تغيير GIF المقال' : '+ إضافة GIF للمقال';
        }
        if (slotEl) {
          if (valid) {
            slotEl.innerHTML = '';
            const img = document.createElement('img');
            img.src = url;
            img.alt = altText || sectionHeading || 'صورة توضيحية متحركة';
            img.loading = 'lazy';
            slotEl.appendChild(img);
            slotEl.hidden = false;
          } else {
            slotEl.innerHTML = '';
            slotEl.hidden = true;
          }
        }
      }

      async function handleSelectGif(gif) {
        const url = gif.emailUrl || gif.previewUrl;
        const altText =
          (altInput && altInput.value.trim()) ||
          gif.title ||
          `GIF لقسم ${sectionHeading}`;
        if (gifInput) gifInput.value = url;
        if (altInput) altInput.value = altText;
        paintSectionGif(url, altText);
        if (drawer) drawer.hidden = true;
        await persistSectionGif(secIdx, url, altText, badgeEl);
      }

      if (chipsWrap) {
        quickTopics.forEach((t) => {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'blog-gif-chip';
          chip.textContent = t.label;
          chip.addEventListener('click', () => {
            if (searchInput) searchInput.value = t.query;
            searchGiphy(t.query, gifGrid, pickerStatus, handleSelectGif);
          });
          chipsWrap.appendChild(chip);
        });
      }

      if (openBtn && drawer) {
        openBtn.addEventListener('click', () => {
          drawer.hidden = !drawer.hidden;
          if (!drawer.hidden && gifGrid && gifGrid.children.length === 0) {
            const initialQ = (searchInput && searchInput.value.trim()) || 'mind blown';
            searchGiphy(initialQ, gifGrid, pickerStatus, handleSelectGif);
          }
        });
      }

      if (clearBtn) {
        clearBtn.addEventListener('click', async () => {
          if (gifInput) gifInput.value = '';
          if (altInput) altInput.value = '';
          paintSectionGif('', '');
          await persistSectionGif(secIdx, '', '', badgeEl);
        });
      }

      if (applyManualBtn) {
        applyManualBtn.addEventListener('click', async () => {
          const url = gifInput ? gifInput.value.trim() : '';
          const altText = (altInput && altInput.value.trim()) || sectionHeading;
          paintSectionGif(url, altText);
          if (drawer) drawer.hidden = true;
          await persistSectionGif(secIdx, url, altText, badgeEl);
        });
      }

      if (searchBtn && searchInput) {
        searchBtn.addEventListener('click', () => {
          searchGiphy(searchInput.value.trim(), gifGrid, pickerStatus, handleSelectGif);
        });
        searchInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            searchGiphy(searchInput.value.trim(), gifGrid, pickerStatus, handleSelectGif);
          }
        });
      }
    });
  }

  function showBlogList({ updateHash = true, moveFocus = true } = {}) {
    if (!blogListContainer || !blogReader) return;
    blogReader.hidden = true;
    blogListContainer.hidden = false;

    renderBreadcrumbs([
      { label: 'الرئيسية', view: 'home', href: '#home' },
      { label: 'المقالات' },
    ]);

    if (updateHash) {
      if (window.location.hash !== '#blog') {
        history.pushState(null, '', '#blog');
      }
    }

    if (moveFocus) {
      if (lastFocusedArticleTrigger && document.contains(lastFocusedArticleTrigger)) {
        lastFocusedArticleTrigger.focus();
      } else {
        const heading = document.getElementById('blog-heading');
        if (heading) {
          heading.setAttribute('tabindex', '-1');
          heading.focus();
        }
      }
    }
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      filterButtons.forEach((other) => {
        const isCurrent = other === btn;
        other.classList.toggle('is-active', isCurrent);
        other.setAttribute('aria-pressed', String(isCurrent));
      });
      renderLeaderboard(filter);
    });
  });

  blogFilterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.blogFilter;
      blogFilterButtons.forEach((other) => {
        const isCurrent = other === btn;
        other.classList.toggle('is-active', isCurrent);
        other.setAttribute('aria-pressed', String(isCurrent));
      });
      renderBlogList(filter);
    });
  });

  if (blogBackBtn) {
    blogBackBtn.addEventListener('click', () => {
      showBlogList({ updateHash: true, moveFocus: true });
      announce('تمت العودة إلى قائمة المقالات');
    });
  }

  document.querySelectorAll('[data-policy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const policy = POLICY_CONTENT[btn.dataset.policy];
      if (!policy) return;
      openDialog({
        title: policy.title,
        desc: policy.desc,
        richHtml: policy.richHtml || '',
        showLeaderboardAction: false,
        actionLink: policy.actionLink || null,
      });
    });
  });

  if (dialogStartTopicBtn) {
    dialogStartTopicBtn.addEventListener('click', () => {
      const chosenTopic = activeTopicInDialog;
      closeDialog();
      if (chosenTopic) {
        setActiveView('play', {
          updateHash: true,
          moveFocus: true,
          topicId: chosenTopic.id,
        });
      }
    });
  }

  if (dialogCloseBtn) {
    dialogCloseBtn.addEventListener('click', closeDialog);
  }

  if (dialogConfirmBtn) {
    dialogConfirmBtn.addEventListener('click', closeDialog);
  }

  if (dialogLeaderboardBtn) {
    dialogLeaderboardBtn.addEventListener('click', () => {
      closeDialog();
      setActiveView('leaderboard', { updateHash: true, moveFocus: true });
    });
  }

  if (dialogBackdrop) {
    dialogBackdrop.addEventListener('click', (event) => {
      if (event.target === dialogBackdrop) {
        closeDialog();
      }
    });
  }

  /* التهيئة الأولية */
  if (window.EventsModule && typeof window.EventsModule.init === 'function') {
    window.EventsModule.init({
      container: document.getElementById('events-root'),
      announce,
      renderBreadcrumbs,
    });
  }
  if (window.ProfileModule && typeof window.ProfileModule.init === 'function') {
    window.ProfileModule.init({
      container: document.getElementById('profile-root'),
      getTopics: () => WCAG_TOPICS,
      getArticles: () => blogArticles,
      getCurrentUser: () => currentUser,
      loadTopicProgress,
      buildOAuthButtonsHtml,
      openSignInDialog,
      announce,
      renderBreadcrumbs,
    });
  }
  readAndClearAuthError();
  renderHeaderAuth();
  renderTopics();
  renderChallenges();
  renderBlogList(activeBlogFilter);
  renderLeaderboard(activeFilter);
  syncViewFromHash();
  loadBlogArticles();
  loadAuthState();
})();
