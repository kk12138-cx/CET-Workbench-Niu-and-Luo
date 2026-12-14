import type { ListeningExercise } from '../types';

export const listeningExercises: ListeningExercise[] = [
  {
    id: 'l1',
    type: '短篇新闻',
    title: 'Green Move-Out Week',
    titleZh: '绿色离校周',
    topic: '校园环保与旧物捐赠',
    difficulty: '基础',
    duration: '01:15',
    minutes: 8,
    intro: '学期末的校园里，一场“绿色离校”行动让闲置物品有了新的去处。',
    script: [
      {
        speaker: 'Narrator',
        text: 'Riverside University launched its annual Green Move-Out Week on Monday, inviting students to donate items they no longer need as the term ends.',
      },
      {
        speaker: 'Narrator',
        text: 'Instead of leaving furniture and books beside rubbish bins, students can bring them to three collection points across campus.',
      },
      {
        speaker: 'Narrator',
        text: 'The student union said the goal is to keep useful things out of landfill and pass them on to new students in September.',
      },
      {
        speaker: 'Narrator',
        text: 'Last year, the programme collected more than 4,000 books and 900 pieces of furniture, according to the union.',
      },
      {
        speaker: 'Narrator',
        text: 'This year, a small repair corner has been added, where volunteers fix lamps, chairs and fans free of charge.',
      },
      {
        speaker: 'Narrator',
        text: 'Donations will be sorted and cleaned this week, and a free pop-up shop will open in the student centre next Monday.',
      },
      {
        speaker: 'Narrator',
        text: 'Organisers are also asking students to remove personal information from old notebooks and folders before donating.',
      },
      {
        speaker: 'Narrator',
        text: "The campaign runs until Friday, and the union hopes to beat last year's total by 20 percent.",
      },
    ],
    questions: [
      {
        id: 'l1-q1',
        stem: 'What is the news report mainly about?',
        options: [
          'A new recycling centre built on a university campus.',
          'A campus programme that gives used items a second life.',
          'A student campaign to reduce paper waste in exams.',
          'A volunteer group that repairs bikes for new students.',
        ],
        answer: 1,
        explanation:
          '新闻首句点题：Riverside University launched its annual Green Move-Out Week ... inviting students to donate items they no longer need。后文围绕旧书、旧家具的收集、维修与再发放展开，核心是让旧物二次利用，对应 B。A 把校园里的三个 collection points 说成新建的回收中心，属无中生有；C 的 paper waste in exams 原文未提；D 把 repair corner 修理的 lamps, chairs and fans 偷换成修自行车，且服务对象是捐赠物品而非新生。',
      },
      {
        id: 'l1-q2',
        stem: "What is new about this year's Green Move-Out Week?",
        options: [
          'It takes place in the student centre.',
          'It lasts for two weeks instead of one.',
          'It offers free coffee to volunteers.',
          'It includes a corner where volunteers repair items.',
        ],
        answer: 3,
        explanation:
          '原文明确说 This year, a small repair corner has been added, where volunteers fix lamps, chairs and fans free of charge，说明今年新增了维修角，对应 D。A 把下周才在 student centre 开放的 pop-up shop 误当成活动地点；B 的 two weeks 与 The campaign runs until Friday 不符；C 的 free coffee 原文未提，free of charge 指的是维修免费。',
      },
      {
        id: 'l1-q3',
        stem: "What can we infer about the organisers' attitude toward students' personal information?",
        options: [
          'They take it seriously and remind students to protect it.',
          'They think it is not worth mentioning during the campaign.',
          'They plan to check every notebook before donating.',
          'They believe old notebooks should not be donated at all.',
        ],
        answer: 0,
        explanation:
          '原文说 Organisers are also asking students to remove personal information from old notebooks and folders before donating，说明主办方有意识地提醒学生先处理掉个人信息，可推知他们重视隐私保护，对应 A。B 与原文相反；C 的 check every notebook 原文无据；D 属于过度推断，原文并未反对捐赠旧笔记本，只是提醒先清除个人信息。',
      },
    ],
    keyWords: [
      { word: 'donate', meaning: 'v. 捐赠，捐献' },
      { word: 'landfill', meaning: 'n. 垃圾填埋场' },
      { word: 'furniture', meaning: 'n. 家具（不可数名词）' },
      { word: 'volunteer', meaning: 'n. 志愿者；v. 自愿做' },
      { word: 'sort', meaning: 'v. 分类，整理' },
    ],
    tip: '新闻只播一遍，听前先扫题干，圈出 programme、new、organisers 等定位词。听第一句抓“谁 + 做了什么 + 目的”（launched / annual / goal），主旨题往往就在这里；听到数字（4,000 books、900 pieces、20 percent）和新增信息提示词（This year、has been added、also asking）要随手记关键词，这些地方最容易出细节题和推断题。',
  },
  {
    id: 'l2',
    type: '长对话',
    title: 'Internship or Research Project?',
    titleZh: '实习还是科研项目？',
    topic: '暑期实习与科研选择',
    difficulty: '进阶',
    duration: '02:10',
    minutes: 10,
    intro: '期末将至，一场关于暑期去向的谈话，让选择、成本与未来规划摆上了天平。',
    script: [
      {
        speaker: 'Narrator',
        text: 'A man and a woman are talking about how to spend the coming summer vacation.',
      },
      {
        speaker: 'Woman',
        text: "I finally got the offer from Greenway Marketing. They want me to start in July, but I'm not sure whether to take it.",
      },
      {
        speaker: 'Man',
        text: "That's great news! Why the hesitation? You've talked about working in marketing since your first year.",
      },
      {
        speaker: 'Woman',
        text: "I know. But the internship is unpaid, and it's in another city. Rent there would eat up almost all my savings.",
      },
      {
        speaker: 'Man',
        text: 'Right. Housing is expensive in big cities. Have you asked the company whether they offer any support?',
      },
      {
        speaker: 'Woman',
        text: "They said interns can apply for a small housing allowance, but only a few get it. I can't count on that.",
      },
      {
        speaker: 'Man',
        text: "What about Professor Lin's research project? She offered you a place on her team, didn't she?",
      },
      {
        speaker: 'Woman',
        text: "She did. It's paid, and I could live at home. But it's mostly data entry and reading papers.",
      },
      {
        speaker: 'Man',
        text: 'The internship looks better on your resume, but the project might teach you more skills. What do you want to do after graduation?',
      },
      {
        speaker: 'Woman',
        text: "I want to work in a company, so real experience matters. Yet I'm worried the internship will just mean making coffee and copying files.",
      },
      {
        speaker: 'Man',
        text: 'Why not ask if you can talk to a former intern? That would tell you more than the job description.',
      },
      {
        speaker: 'Woman',
        text: "Good idea. I'll email their HR manager today. If the work sounds useful, I'll take the internship. If not, I'll join Professor Lin's team.",
      },
      {
        speaker: 'Man',
        text: "Sounds like a plan. If you go, I know a student from our department who's interning there. I can introduce you.",
      },
      {
        speaker: 'Woman',
        text: 'That would be a huge help. Thanks! Let me buy you a coffee before you change your mind.',
      },
    ],
    questions: [
      {
        id: 'l2-q1',
        stem: 'What are the speakers mainly discussing?',
        options: [
          'How to apply for a housing allowance from a company.',
          "Whether the woman should accept a job offer from Professor Lin.",
          'How the woman should choose between two summer opportunities.',
          'Why the man wants to work in marketing after graduation.',
        ],
        answer: 2,
        explanation:
          "女士说 I finally got the offer from Greenway Marketing ... but I'm not sure whether to take it，男士随即问 What about Professor Lin's research project?，整段对话都在比较这两个暑期机会并权衡利弊，因此主旨是“如何在两个暑期机会中做选择”，对应 C。A 的住房补贴只是其中一个细节；B 把科研项目说成了 job offer，且 Professor Lin 并未给出工作录用；D 把女士的职业规划安到了男士身上。",
      },
      {
        id: 'l2-q2',
        stem: 'What does the woman say about the housing allowance?',
        options: [
          'Only a limited number of interns can get it.',
          'It covers the full cost of renting a room.',
          "It is offered by Professor Lin's project.",
          'It will be paid after the internship ends.',
        ],
        answer: 0,
        explanation:
          '女士说 They said interns can apply for a small housing allowance, but only a few get it，说明补贴名额有限、只有少数实习生能拿到，对应 A。B 与 a small housing allowance 以及 Rent there would eat up almost all my savings 不符；C 把公司提供的补贴说成科研项目提供，张冠李戴；D 的发放时间原文未提。',
      },
      {
        id: 'l2-q3',
        stem: 'What is the woman worried about if she takes the internship?',
        options: [
          'She may not get along with the HR manager.',
          'She may have to give up her research project.',
          'She may not be able to graduate on time.',
          'She may end up doing simple tasks with little value.',
        ],
        answer: 3,
        explanation:
          "女士说 I'm worried the internship will just mean making coffee and copying files，担心实习只是冲咖啡、复印文件这类低价值杂务，对应 D。A 的 HR manager 只是她准备发邮件的对象，并非担忧；B 中的科研项目是备选方案，原文并未说她会失去它；C 的毕业时间原文未提。",
      },
      {
        id: 'l2-q4',
        stem: 'What will the woman probably do next?',
        options: [
          'Buy the man a coffee right away.',
          "Email the company's HR manager.",
          'Introduce the man to a former intern.',
          'Apply for the housing allowance.',
        ],
        answer: 1,
        explanation:
          "男士建议她找前任实习生聊聊后，女士说 Good idea. I'll email their HR manager today，可见她接下来会先给公司 HR 经理发邮件，对应 B。A 的咖啡是对话末尾的客套话，发生在决定之后；C 说反了，是男士要介绍同系学生给她认识；D 的住房补贴是若决定去实习后才需要申请的事，不是马上要做的动作。",
      },
    ],
    keyWords: [
      { word: 'internship', meaning: 'n. 实习；实习期' },
      { word: 'allowance', meaning: 'n. 补贴，津贴；零用钱' },
      { word: 'resume', meaning: 'n. 简历' },
      { word: 'hesitation', meaning: 'n. 犹豫，踌躇' },
      { word: 'data entry', meaning: 'n. 数据录入' },
    ],
    tip: '长对话先看题干，判断场景（暑期规划）和人物关系，再带着“她的顾虑是什么、两人如何比较、下一步做什么”去听。留意问句后的回答：Why the hesitation? 后面是原因，What about...? 后面是备选方案。建议用 T 型笔记把“实习”和“科研项目”分两栏记，抓住 unpaid / housing allowance / paid / data entry / resume 等评价词；结尾的建议常对应“下一步行动”题，要分清 who does what，别把男士的提议当成女士的决定。',
  },
  {
    id: 'l3',
    type: '听力篇章',
    title: 'The Hidden Cost of Checking Your Phone',
    titleZh: '刷手机背后的隐藏成本',
    topic: '时间管理与数字专注',
    difficulty: '挑战',
    duration: '02:00',
    minutes: 11,
    intro: '一场关于注意力与学习习惯的校园小讲座，从一个大家每天都在做的小动作说起。',
    script: [
      {
        speaker: 'Narrator',
        text: "Good morning, everyone. Today I'd like to talk about something that affects almost every student: the habit of checking your phone while you study.",
      },
      {
        speaker: 'Narrator',
        text: 'Most of us believe a quick look at a message takes only a few seconds. In fact, it costs far more than that.',
      },
      {
        speaker: 'Narrator',
        text: 'Researchers call this hidden cost attention residue. When you switch from a book to a chat, part of your mind stays with the conversation.',
      },
      {
        speaker: 'Narrator',
        text: 'So even after you put the phone down, it may take several minutes before you can give your full concentration to your reading again.',
      },
      {
        speaker: 'Narrator',
        text: 'One study asked students to finish a short test. Those with phones on the desk did worse than those who left them in another room.',
      },
      {
        speaker: 'Narrator',
        text: 'Interestingly, it was not the ringing or the messages that caused the problem. The simple presence of the phone was enough to distract them.',
      },
      {
        speaker: 'Narrator',
        text: 'What can we do? First, make the phone less visible. Put it in a bag or drawer while you work.',
      },
      {
        speaker: 'Narrator',
        text: 'Second, try working in short, focused blocks. Twenty-five minutes of study followed by a five-minute break works well for many people.',
      },
      {
        speaker: 'Narrator',
        text: 'During the break, stand up and look out of the window instead of returning to your screen.',
      },
      {
        speaker: 'Narrator',
        text: 'Finally, decide when you will check messages, for example once every hour rather than whenever a notification arrives.',
      },
      {
        speaker: 'Narrator',
        text: 'Small changes like these may feel strange at first, but within a week most students notice they get more done.',
      },
      {
        speaker: 'Narrator',
        text: 'So tonight, why not leave your phone in another room for one hour and see what happens?',
      },
    ],
    questions: [
      {
        id: 'l3-q1',
        stem: 'What is the talk mainly about?',
        options: [
          'How to choose a useful study app for college students.',
          'Why students should take regular breaks between classes.',
          'How checking a phone affects concentration and how to reduce it.',
          'Why researchers disagree about the effects of social media.',
        ],
        answer: 2,
        explanation:
          '讲座开头点明主题：the habit of checking your phone while you study，随后解释 attention residue 与手机在场对专注力的影响，最后给出三条具体建议（make the phone less visible、work in focused blocks、decide when to check messages），因此主旨是“刷手机如何影响专注以及如何减少影响”，对应 C。A 的 study app 原文未提；B 把学习中的短暂休息说成课间休息；D 的 researchers disagree 原文无据。',
      },
      {
        id: 'l3-q2',
        stem: 'What does the speaker mean by attention residue?',
        options: [
          'The tiredness students feel after a long exam.',
          'The part of the mind that stays on a previous task after switching.',
          'The messages that remain unread on a phone screen.',
          'The habit of checking a phone before going to bed.',
        ],
        answer: 1,
        explanation:
          '原文紧跟着给出解释：When you switch from a book to a chat, part of your mind stays with the conversation，即切换任务后仍有一部分注意力停留在上一件事上，对应 B。A 把注意力残留误解为身体疲劳；C 的 unread messages 是望文生义；D 的睡前习惯原文未提。',
      },
      {
        id: 'l3-q3',
        stem: 'What can we infer from the study mentioned in the talk?',
        options: [
          'Students who use phones often get lower scores in real exams.',
          'A ringing phone is the main reason students lose concentration.',
          'Phones should be completely forbidden in university classrooms.',
          'A phone nearby can weaken concentration even when it stays silent.',
        ],
        answer: 3,
        explanation:
          '原文说 it was not the ringing or the messages that caused the problem. The simple presence of the phone was enough to distract them，说明手机即使不响、不来消息，只要放在旁边就足以让人分心，对应 D。B 与原文相反（not the ringing）；A 把实验中的 short test 推广到 real exams，属过度推断；C 的 completely forbidden 原文未提，讲座只建议 make the phone less visible。',
      },
      {
        id: 'l3-q4',
        stem: 'What does the speaker suggest students do during a break?',
        options: [
          'Stand up and rest their eyes by looking outside.',
          'Check their messages as soon as possible.',
          'Take a short walk outside the building.',
          'Review the notes they have just taken.',
        ],
        answer: 0,
        explanation:
          '原文建议 During the break, stand up and look out of the window instead of returning to your screen，即起身看看窗外、让眼睛离开屏幕，对应 A。B 与 instead of returning to your screen 相悖；C 的 take a walk outside 原文未提；D 的复习笔记原文未提。',
      },
    ],
    keyWords: [
      { word: 'concentration', meaning: 'n. 专注，注意力' },
      { word: 'residue', meaning: 'n. 残留，剩余' },
      { word: 'distract', meaning: 'v. 使分心，分散注意力' },
      { word: 'visible', meaning: 'adj. 可见的，看得见的' },
      { word: 'notification', meaning: 'n. 通知，消息提醒' },
    ],
    tip: "小讲座通常按“现象—原因—建议”展开，开头 Today I'd like to talk about... 直接给出主旨，务必抓住。听中要留意信号词：Researchers call... 后面是术语定义，One study... 后面是实验证据，What can we do? First / Second / Finally 后面是分条建议；听到这些词立刻在草稿上分栏记。推断题别用常识代替原文，要抓住 not the ringing... The simple presence... was enough 这类强调对比的句子。",
  },
];
