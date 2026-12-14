import type { ReadingPassage } from '../types';

export const readingPassages: ReadingPassage[] = [
  {
    id: 'r1',
    title: 'The Notes You Never Read',
    titleZh: '你从不重读的笔记',
    topic: '校园学习',
    difficulty: '基础',
    wordCount: 354,
    minutes: 6,
    intro: '新生们认真记满了一整本笔记，却发现考试并不买账：问题究竟出在哪里？',
    paragraphs: [
      "Every September, first-year students arrive with fresh notebooks and a firm plan: write down everything the teacher says. By November, the notebooks are full and the students feel productive. Yet when the mid-term exam arrives, many discover that the notes they worked so hard to write do not help as much as they expected. Learning scientists say the problem is not how much students write, but what they do with those pages afterwards.",
      "Most students treat notes as a record. They underline key sentences, copy them neatly, and reread them before the exam. This feels like studying because the material looks familiar. But familiarity is not the same as understanding. Research on memory shows that recognition, the feeling of having seen something before, can fool us into believing we know it. In the exam hall, recognition is not enough: students have to produce the answer without looking at the page.",
      "A more effective approach is active recall. Instead of rereading a chapter, close the book and write down everything you remember about it. Then open the book and check what you missed. The process feels uncomfortable and often slow. That discomfort is a sign that learning is happening. Each time you pull information out of your memory, the path to it becomes stronger. Teachers who ask students to explain ideas in their own words use the same principle.",
      "Spacing is the second key. Cramming five chapters into one night may get you through a quiz, but most of the knowledge disappears within a week. Reviewing the same material in short sessions over several days produces much better long-term memory. The sessions need not be long; twenty focused minutes are worth more than two hours of distracted rereading.",
      "None of this means notebooks are a waste of effort. The act of writing helps the brain organize ideas, especially when students put them in their own words instead of copying. The real message is simple: notes are a starting point, not a destination. The students who do best are not those with the thickest notebooks, but those who regularly test themselves on what those notebooks contain.",
    ],
    questions: [
      {
        id: 'r1-q1',
        stem: 'What is the main message of the passage?',
        options: [
          'Students should take more detailed notes in class.',
          'Rereading notes is the most reliable way to prepare for exams.',
          'Notes become valuable when students use them to test their memory.',
          'Writing by hand is more effective than typing in class.',
        ],
        answer: 2,
        explanation:
          '文章先指出“记笔记多”不等于“学得好”（第 1 段），再说明重读只会带来熟悉感（第 2 段），随后介绍主动回忆（第 3 段）与间隔复习（第 4 段），最后点题：“notes are a starting point, not a destination”，并强调成绩好的学生是“those who regularly test themselves on what those notebooks contain”。因此文章主旨是笔记只有被用来主动检测记忆才有价值，C 项正确。A 项“记更详细的笔记”正是第 1 段被质疑的做法；B 项与第 2 段“familiarity is not the same as understanding”相悖；D 项“手写优于打字”文中并未比较。',
      },
      {
        id: 'r1-q2',
        stem: 'According to paragraph 2, why can rereading notes give students a false sense of confidence?',
        options: [
          'The material looks familiar, which they mistake for understanding.',
          'The notes are usually too neat and well organized.',
          'Reading notes is easier than writing them.',
          'Teachers repeat the same points in class.',
        ],
        answer: 0,
        explanation:
          '第 2 段说重读“feels like studying because the material looks familiar”，接着指出“recognition, the feeling of having seen something before, can fool us into believing we know it”。也就是说，材料看起来眼熟，让学生误以为自己已经掌握，A 项正确。B 项把“copy them neatly”当成原因，文中并未说笔记整洁会带来错觉；C 项“读笔记比写笔记容易”无原文依据；D 项“老师课上重复同样的内容”文中未提。',
      },
      {
        id: 'r1-q3',
        stem: "The word 'cramming' in paragraph 4 is closest in meaning to ______.",
        options: [
          'reviewing notes in short sessions over several days',
          'copying notes neatly before an exam',
          'forgetting material quickly after a quiz',
          'studying a lot in a very short time',
        ],
        answer: 3,
        explanation:
          '定位第 4 段：“Cramming five chapters into one night may get you through a quiz, but most of the knowledge disappears within a week.” 由“把五章内容塞进一个晚上”以及“一周内大部分知识就消失”可知，cramming 指在很短时间内大量突击学习，与 D 项一致。A 项是分散在数天里的短时复习，恰是作者提倡的间隔复习，与 cramming 相反；B 项是第 2 段描述的抄笔记做法；C 项是 cramming 造成的后果，而不是该词本身的含义。',
      },
      {
        id: 'r1-q4',
        stem: 'What does the author suggest about the discomfort of active recall?',
        options: [
          'It shows that the learner is too tired to continue.',
          'It is a natural sign that memory is being strengthened.',
          'It disappears once students take better notes.',
          'It can be avoided by rereading the chapter first.',
        ],
        answer: 1,
        explanation:
          '第 3 段在描述主动回忆“feels uncomfortable and often slow”之后紧接一句“That discomfort is a sign that learning is happening”，并解释“Each time you pull information out of your memory, the path to it becomes stronger”。可见作者认为这种不适是记忆正在被强化的自然信号，B 项正确。A 项“说明学习者太累”、C 项“记好笔记就会消失”、D 项“可以先重读课文来避免”均无原文依据，其中 D 项更与作者提倡的做法相反。',
      },
      {
        id: 'r1-q5',
        stem: 'Which of the following is the best example of active recall as described in the passage?',
        options: [
          'Reading a chapter three times before going to bed.',
          "Copying the teacher's slides word for word.",
          'Writing down what you remember with the book closed.',
          'Underlining key sentences in different colors.',
        ],
        answer: 2,
        explanation:
          '第 3 段对主动回忆的说明是“Instead of rereading a chapter, close the book and write down everything you remember about it. Then open the book and check what you missed.” C 项“合上书，写下能记住的内容”正是这一做法。A 项反复阅读、B 项照抄、D 项划线，都属于被动地熟悉材料，不是主动回忆。',
      },
    ],
    keyWords: [
      { word: 'productive', meaning: 'adj. 富有成效的；高产的' },
      { word: 'familiarity', meaning: 'n. 熟悉；熟悉感' },
      { word: 'recognition', meaning: 'n. 认出；再认' },
      { word: 'recall', meaning: 'n. 回忆；记忆提取' },
      { word: 'cram', meaning: 'v. 临时突击；填鸭式学习' },
      { word: 'distracted', meaning: 'adj. 分心的；注意力不集中的' },
    ],
  },
  {
    id: 'r2',
    title: 'The Price of Never Being Lost',
    titleZh: '从不迷路的代价',
    topic: '科技与生活',
    difficulty: '进阶',
    wordCount: 355,
    minutes: 7,
    intro: '当手机替我们记住每一个转弯，我们是否正在失去某种更古老的能力？',
    paragraphs: [
      "For most of human history, finding one's way was a skill learned slowly. Children watched adults read the sun, follow rivers and remember landmarks; by adulthood, they carried a mental map of their surroundings. Today, that map is increasingly stored in a phone. Many young adults admit they would struggle to describe the main roads around their own homes without a navigation app.",
      "The convenience is obvious. A navigation app can guide a driver through an unfamiliar city and save a delivery worker precious minutes. Yet convenience has a hidden cost. When the phone tells us every turn, we stop paying attention to the route itself. We arrive at our destination, but we have not learned the way. Researchers who study spatial memory have found that people following step-by-step directions remember less about a route than those who find their own way.",
      "The effects go beyond one trip. The ability to build a mental map seems to depend on use; like a muscle, it weakens without exercise. Brain scans of London taxi drivers, who spend years memorizing thousands of streets, show that the part of the brain used for navigation is larger than average. That does not mean we should give up our phones. It does suggest, however, that every shortcut we take may cost us a little of a skill our ancestors relied on for survival.",
      "Some towns are already responding. In a few of them, local governments have put up wayfinding signs that mark walking distances to popular places, so visitors can move around without staring at a screen. Walking matters too: people on foot notice side streets and shops far more than drivers do, and these observations are what mental maps are built from.",
      "None of this is an argument against technology. A map app is a useful tool, and refusing to use it is not a virtue. The point is to use it deliberately: check the route before you leave, then put the phone away and try to follow the main roads from memory. Getting lost for ten minutes may be a small price for keeping a much older skill alive.",
    ],
    questions: [
      {
        id: 'r2-q1',
        stem: 'What is the passage mainly about?',
        options: [
          'How navigation apps are designed to serve drivers.',
          'How relying on navigation apps may weaken our sense of direction.',
          'Why London taxi drivers have better memory than other people.',
          'Why towns should replace car travel with walking.',
        ],
        answer: 1,
        explanation:
          '文章从“mental map”逐渐被手机取代写起（第 1 段），指出导航带来便利的同时让人不再关注路线（第 2 段），再说明心理地图能力会因不用而减弱（第 3 段），最后建议有意识地使用导航（第 5 段）。中心是依赖导航可能削弱方向感，B 项正确。A 项只涉及第 2 段的便利；C 项伦敦出租车司机的例子只是第 3 段的论据；D 项“用步行取代汽车出行”并非作者的主张。',
      },
      {
        id: 'r2-q2',
        stem: 'According to paragraph 2, what happens to people who follow step-by-step directions?',
        options: [
          'They usually arrive later than those who find their own way.',
          'They pay more attention to landmarks along the route.',
          'They are more likely to get lost in an unfamiliar city.',
          'They remember less about the route afterwards.',
        ],
        answer: 3,
        explanation:
          '第 2 段明确写道：“people following step-by-step directions remember less about a route than those who find their own way”。按部就班跟随指引的人对路线的记忆更少，D 项正确。A 项“到达更晚”、C 项“更容易迷路”文中均未提及；B 项“更注意地标”与原文意思相反，因为“When the phone tells us every turn, we stop paying attention to the route itself”。',
      },
      {
        id: 'r2-q3',
        stem: "In paragraph 4, the phrase 'wayfinding signs' most probably means ______.",
        options: [
          'signs and aids that help people find their way',
          'rules that control traffic in busy streets',
          'apps that guide drivers through busy streets',
          'maps printed for delivery workers',
        ],
        answer: 0,
        explanation:
          '第 4 段说一些地方政府“have put up wayfinding signs that mark walking distances to popular places, so visitors can move around without staring at a screen”。这里的 wayfinding signs 指标明步行距离、帮助访客认路的导视标识，A 项正确。B 项“交通规则”、C 项“导航应用”、D 项“给快递员印制的地图”均与上下文不符。',
      },
      {
        id: 'r2-q4',
        stem: 'What can be inferred from paragraph 3 about the ability to build a mental map?',
        options: [
          'It is fixed at birth and cannot be improved.',
          'It is mainly useful to professional drivers.',
          'It improves with practice and may weaken without use.',
          'It has become unnecessary in modern cities.',
        ],
        answer: 2,
        explanation:
          '第 3 段说“The ability to build a mental map seems to depend on use; like a muscle, it weakens without exercise”，并以伦敦出租车司机为例：常年记路的人负责导航的脑区“is larger than average”。由此可推知，这种能力会随练习增强、因不用而减弱，C 项正确。A 项“天生固定”与“depend on use”相反；B 项“只对职业司机有用”把例子当成了结论；D 项“在现代城市已无必要”与末段“keeping a much older skill alive”相悖。',
      },
      {
        id: 'r2-q5',
        stem: 'What does the author recommend readers do?',
        options: [
          'Check the route first and then try to follow it from memory.',
          'Stop using navigation apps even on unfamiliar trips.',
          'Avoid walking in areas they do not know well.',
          'Learn the names of all the main roads in their city.',
        ],
        answer: 0,
        explanation:
          '末段给出的建议是“use it deliberately: check the route before you leave, then put the phone away and try to follow the main roads from memory”，即先查看路线，再收起手机凭记忆去走，A 项正确。B 项“完全停用导航”与“None of this is an argument against technology”矛盾；C 项“避免在陌生街区步行”与第 4 段“Walking matters too”相反；D 项“记住全市所有主干道”并非作者的要求。',
      },
    ],
    keyWords: [
      { word: 'navigation', meaning: 'n. 导航' },
      { word: 'landmark', meaning: 'n. 地标；陆标' },
      { word: 'spatial', meaning: 'adj. 空间的' },
      { word: 'shortcut', meaning: 'n. 捷径' },
      { word: 'wayfinding', meaning: 'n. 寻路；认路（wayfinding signs 导视标识）' },
      { word: 'deliberately', meaning: 'adv. 有意地；刻意地' },
    ],
  },
  {
    id: 'r3',
    title: 'The Second Life of Broken Things',
    titleZh: '破损之物的第二次生命',
    topic: '社会与环境',
    difficulty: '挑战',
    wordCount: 358,
    minutes: 8,
    intro: '周末的社区活动室里，一群志愿者正在帮邻居修好那些本该被丢掉的东西。',
    paragraphs: [
      'On a rainy Saturday morning, volunteers sit behind tables covered with sewing machines and screwdrivers. Neighbours arrive carrying lamps that no longer switch on, coats with broken zips and chairs with wobbling legs. Nothing here is for sale. The only rule is that visitors must stay and watch (or better, help) while their possessions are repaired.',
      'These gatherings are known as repair cafés, a movement that began in the Netherlands in 2009. Their aims are practical: to keep usable objects out of landfill, to save households money, and to pass on skills that are disappearing from ordinary life. In an economy built on replacing rather than mending, fixing a toaster becomes quietly radical.',
      'The environmental case is easy to state but harder to measure. A repaired kettle saves resources, and every item kept in service delays its journey to a landfill. Critics point out that repair cafés handle only a tiny share of the waste produced each year. Supporters do not dispute this. Their claim is different: small acts can change how people think about ownership, and attitudes, once shifted, influence far larger decisions.',
      'That shift may matter more than it seems. When a product is glued shut, throwing it away feels natural; when someone has shown you how to open it, the same decision becomes a question rather than a habit. Many visitors now check whether an item can be mended before buying a new one. Some volunteers report that the conversations are as valuable as the repairs.',
      'The movement is not without frustrations. Spare parts can be impossible to obtain, and some manufacturers deliberately make products difficult to open. Repair cafés therefore sit where two struggles meet: one against waste, the other for the right to repair. Laws requiring companies to supply parts and manuals have been proposed in several regions, partly because volunteers documented what they could not fix.',
      'For all these limits, the cafés offer something recycling bins cannot: a social way of caring for the things already in our homes. A broken lamp is no longer just rubbish; it is a puzzle, a conversation and, quite often, a small victory shared by two strangers.',
    ],
    questions: [
      {
        id: 'r3-q1',
        stem: 'What is the passage mainly about?',
        options: [
          'Why modern household appliances are hard to repair.',
          'How governments are passing laws to control manufacturers.',
          'The environmental damage caused by household waste.',
          'The work of repair cafés and what the movement aims to achieve.',
        ],
        answer: 3,
        explanation:
          '文章介绍了维修咖啡馆的运作方式（第 1 段）与宗旨（第 2 段），讨论了它对环保和观念的影响（第 3、4 段），也承认零件难找等局限（第 5 段），最后肯定其社会价值（第 6 段）。D 项“维修咖啡馆的工作及其运动的宗旨”最能概括全文。A 项只对应第 5 段的局限；B 项只是第 5 段提到的立法进展；C 项只涉及第 3 段的环保论证，均以偏概全。',
      },
      {
        id: 'r3-q2',
        stem: 'According to paragraph 2, what is one practical aim of repair cafés?',
        options: [
          'To sell second-hand goods at low prices.',
          'To keep usable objects out of landfill.',
          'To help manufacturers test their products.',
          'To raise money for environmental charities.',
        ],
        answer: 1,
        explanation:
          '第 2 段列出宗旨：“to keep usable objects out of landfill, to save households money, and to pass on skills that are disappearing from ordinary life”，B 项“让可用物品免于进入垃圾填埋场”正是其中之一。A 项与第 1 段“Nothing here is for sale”矛盾；C 项“帮制造商测试产品”和 D 项“为环保慈善机构筹款”文中均无依据。',
      },
      {
        id: 'r3-q3',
        stem: "The word 'radical' in paragraph 2 is closest in meaning to ______.",
        options: [
          'wasteful',
          'fashionable',
          'challenging to the usual way of doing things',
          'profitable',
        ],
        answer: 2,
        explanation:
          '定位第 2 段末句：“In an economy built on replacing rather than mending, fixing a toaster becomes quietly radical.” 在“以换新而非修补为基础”的经济中，修一只烤面包机这一简单举动显得 quietly radical，即不动声色地挑战了常规的消费方式，C 项正确。A 项“浪费的”、B 项“时髦的”、D 项“有利可图的”都不符合语境，文中也没有讨论维修是否赚钱。',
      },
      {
        id: 'r3-q4',
        stem: 'What can be inferred from paragraph 4 about visitors who have seen something repaired?',
        options: [
          'They are more likely to think twice before replacing an item.',
          'They tend to buy more tools than they really need.',
          'They usually become volunteers at the café.',
          'They prefer old appliances to new ones.',
        ],
        answer: 0,
        explanation:
          '第 4 段指出，当产品被胶封时“the same decision becomes a question rather than a habit”，又说“Many visitors now check whether an item can be mended before buying a new one”。由此可推知，看过维修过程的访客在换新之前会更慎重地考虑，A 项正确。B 项“买更多工具”、C 项“通常成为志愿者”、D 项“偏爱旧电器”文中均无依据；文中只提到一些志愿者觉得桌上的交流与维修同样有价值。',
      },
      {
        id: 'r3-q5',
        stem: "What is the author's attitude towards repair cafés?",
        options: [
          'Doubtful that they can change anything.',
          'Supportive while aware of their limitations.',
          'Disappointed by their lack of practical results.',
          'Uninterested in their social side.',
        ],
        answer: 1,
        explanation:
          '作者一方面在第 3、5 段承认批评与困难：“Critics point out that repair cafés handle only a tiny share of the waste produced each year”以及“The movement is not without frustrations”，说明其局限；另一方面在末段肯定“the cafés offer something recycling bins cannot: a social way of caring for the things already in our homes”。因此态度是支持但清醒地看到局限，B 项正确。A、C 两项只看到局限而忽略末段的肯定；D 项与末段对“a conversation”“shared by two strangers”的强调不符。',
      },
    ],
    keyWords: [
      { word: 'landfill', meaning: 'n. 垃圾填埋场' },
      { word: 'mend', meaning: 'v. 修补；修理' },
      { word: 'radical', meaning: 'adj. 根本性的；颠覆常规的' },
      { word: 'ownership', meaning: 'n. 所有权；拥有' },
      { word: 'possession', meaning: 'n. 所有物；财物' },
      { word: 'manufacturer', meaning: 'n. 制造商；生产商' },
    ],
  },
];
