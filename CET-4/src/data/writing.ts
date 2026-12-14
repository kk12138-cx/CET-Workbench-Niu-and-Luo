import type { WritingPrompt, TranslationPrompt } from '../types';

// CET-4 写作与翻译题库（原创内容，不改编自历年真题）。

export const writingPrompts: WritingPrompt[] = [
  {
    id: 'w1',
    title: '大学生是否应该做兼职',
    titleEn: 'Should College Students Take Part-Time Jobs?',
    type: '议论文',
    topic: '校园生活与个人成长',
    difficulty: '进阶',
    minutes: 30,
    direction:
      'For this part, you are allowed 30 minutes to write an essay on whether college students should take part-time jobs. ' +
      'You should state your opinion clearly and support it with reasons. ' +
      'You should write at least 120 words but no more than 180 words.',
    requirement: 'Write at least 120 words but no more than 180 words.',
    outline: [
      '提出观点：大学生适度做兼职利大于弊，但前提是不能影响学业。',
      '说明理由：兼职可以积累实践经验、锻炼沟通能力，也能培养时间管理能力和责任感；同时指出过度兼职可能带来的问题。',
      '总结建议：合理规划时间，兼顾学习与工作，让兼职真正为成长服务。',
    ],
    usefulExpressions: [
      { en: 'take part-time jobs', zh: '做兼职' },
      { en: 'gain practical experience', zh: '获得实践经验' },
      { en: 'manage their time carefully', zh: '认真管理自己的时间' },
      { en: 'fall behind in their studies', zh: '学业落后' },
      { en: 'as long as it does not affect their studies', zh: '只要不影响学业' },
    ],
    sampleEssay: `Nowadays, more and more college students take part-time jobs in their spare time. In my view, this trend is worth encouraging as long as it does not affect their studies.

First, a part-time job offers students valuable chances to gain practical experience and learn to communicate with different people. These skills can hardly be learned from textbooks, but they are highly valued in the job market. Second, working part-time forces students to manage their time carefully. To finish both their assignments and their work on time, they must plan ahead and become more responsible.

However, we should not ignore the possible drawbacks. Some students spend so much time on work that they fall behind in their studies and feel tired in class. Therefore, it is wise to set a clear limit on working hours and put study first.

In conclusion, taking part-time jobs benefits college students when it is done properly. With good time management, students can gain experience without harming their studies.`,
    sampleNotes: [
      '结构：采用“总—分—总”四段式。首段亮明观点，第二段论述兼职的益处，第三段指出风险并提出解决办法，尾段总结，脉络清晰，便于模仿。',
      '衔接：使用 First、Second、However、Therefore、In conclusion 等衔接词，段落之间和句子之间过渡自然，逻辑推进清楚。',
      '用词：gain practical experience、manage their time、fall behind in their studies 等表达准确实用，符合四级写作的用词水平。',
      '句式：结尾使用 when it is done properly 和 With good time management 等状语结构，使句子长短结合，避免通篇简单句。',
    ],
  },
  {
    id: 'w2',
    title: '邀请外国朋友参加中秋文化节',
    titleEn: 'An Invitation to the Mid-Autumn Festival',
    type: '书信',
    topic: '传统文化与跨文化交流',
    difficulty: '基础',
    minutes: 30,
    direction:
      'For this part, you are allowed 30 minutes to write a letter. ' +
      'Suppose you are Li Ming, a student at a Chinese university. Your university is going to hold a Mid-Autumn Festival evening to celebrate traditional Chinese culture. ' +
      'Write a letter to your foreign friend Jack to invite him to the event. In your letter, you should tell him when and where the event will be held and what activities will be arranged. ' +
      'Sign your name as Li Ming at the end of the letter. ' +
      'You should write at least 120 words but no more than 180 words.',
    requirement: 'Write at least 120 words but no more than 180 words.',
    outline: [
      '写信目的：邀请外国朋友 Jack 参加学校举办的中秋节晚会，并简要说明中秋节的团圆寓意。',
      '活动信息：交代晚会的时间、地点，介绍赏月、做月饼、猜灯谜和文艺表演等安排。',
      '表达期待：请对方在周三前回复，以便预留座位，并表达期待见面之情。',
    ],
    usefulExpressions: [
      { en: 'I am writing to invite you to ...', zh: '我写信是想邀请你……' },
      { en: 'As a traditional Chinese festival, ...', zh: '作为中国的传统节日，……' },
      { en: 'The event will be held on the evening of next Friday.', zh: '活动将于下周五晚上举行。' },
      { en: 'guess lantern riddles', zh: '猜灯谜' },
      { en: 'Looking forward to seeing you there.', zh: '期待在那里见到你。' },
    ],
    sampleEssay: `Dear Jack,

I am writing to invite you to the Mid-Autumn Festival evening organized by our Student Union. As a traditional Chinese festival, the Mid-Autumn Festival is a time for family reunion, and we would be delighted to share its warmth with you.

The event will be held on the evening of next Friday in the Student Center, from 7:00 to 9:00. During the evening, we will watch the full moon, make mooncakes together and guess lantern riddles. There will also be a short show of traditional songs and dances, which will help you learn more about Chinese culture. You are welcome to bring a friend if you like.

I am sure you will enjoy the food, the music and the friendly atmosphere. Please let me know whether you can come by Wednesday so that we can save a seat for you.

Looking forward to seeing you there.

Yours,
Li Ming`,
    sampleNotes: [
      '格式：采用英文书信格式，称呼、正文、结束语和署名齐全；首段直接点明写信目的，符合邀请信的常见写法。',
      '内容：第二段交代时间、地点和具体活动，准确回应题目要点；watch the full moon、make mooncakes、guess lantern riddles 等表达贴合中秋主题。',
      '语气：we would be delighted to share、Please let me know 和 Looking forward to seeing you there 等表达礼貌热情，符合朋友之间邀请信的得体语气。',
      '句式：使用 which will help you learn more about Chinese culture 的非限制性定语从句和 so that 引导的目的状语从句，句子长短结合。',
    ],
  },
  {
    id: 'w3',
    title: '大学生缓解压力的方式',
    titleEn: 'How College Students Relieve Stress',
    type: '图表作文',
    topic: '图表作文 · 压力与健康',
    difficulty: '进阶',
    minutes: 30,
    direction:
      'For this part, you are allowed 30 minutes to write an essay based on the following survey. ' +
      'A recent survey of 500 students at a university asked how they relieve stress in daily life. ' +
      'The results are as follows: listening to music or watching videos, 38%; doing sports, 26%; talking with friends or family, 21%; sleeping, 10%; and other ways, 5%. ' +
      'You should start your essay with a brief description of the survey results and then give your comments. ' +
      'You should write at least 120 words but no more than 180 words.',
    requirement: 'Write at least 120 words but no more than 180 words.',
    outline: [
      '描述数据：听音乐或看视频最受欢迎，占 38%；运动占 26%，与亲友交流占 21%，睡觉占 10%，其他方式占 5%。',
      '分析原因：学业压力大、时间有限，使便捷的娱乐方式更受欢迎；运动和交流则有助于放松身心、获得情感支持。',
      '发表评论：建议学生结合多种方式缓解压力，学校也可多组织体育活动并提供心理咨询服务。',
    ],
    usefulExpressions: [
      { en: 'according to the survey', zh: '根据这项调查' },
      { en: 'account for 38%', zh: '占 38%' },
      { en: 'rank second at 26%', zh: '以 26% 位居第二' },
      { en: 'relieve stress', zh: '缓解压力' },
      { en: 'not only ... but also ...', zh: '不仅……而且……' },
    ],
    sampleEssay: `A recent survey of 500 university students shows how young people relieve stress. Listening to music or watching videos is the most popular choice at 38%. Doing sports ranks second at 26%, followed by talking with friends or family at 21%. Sleeping and other ways make up 10% and 5% respectively.

Students face pressure from exams, deadlines and future plans, so they prefer ways that are easy and quick. Music and videos can be enjoyed almost anywhere, which explains why they top the list. However, sports and talking with others also matter, because they not only relax the body but also ease the mind and strengthen relationships.

In my opinion, students should not rely on a single way to deal with stress. It is wiser to combine quiet relaxation with exercise and communication. The university can also organize more sports activities and offer counseling, so that students can enjoy a healthier campus life.`,
    sampleNotes: [
      '结构：首段客观描述调查数据，第二段分析原因，第三段发表评论并提出建议，符合“描述数据—分析原因—发表评论”的图表作文框架。',
      '数据：准确引用 38%、26%、21%、10%、5% 五个比例，并用 the most popular choice、ranks second、followed by 等表达呈现排序，数据前后一致。',
      '衔接：使用 which explains why、However、In my opinion 等过渡表达，从描述数据自然过渡到原因分析和观点评论。',
      '用词：make up、top the list、not only ... but also ...、so that 等表达难度适中、实用性强，适合四级考生模仿。',
    ],
  },
];

export const translationPrompts: TranslationPrompt[] = [
  {
    id: 't1',
    title: '二十四节气',
    topic: '中国文化与传统智慧',
    difficulty: '进阶',
    minutes: 25,
    source:
      '二十四节气是中国古人根据太阳在一年中的位置变化总结出的时间知识体系，用来指导农业生产和日常生活。它把一年分为二十四个阶段，每个节气约十五天，人们据此安排播种、收获和饮食起居。2016年，二十四节气被列入联合国教科文组织人类非物质文化遗产代表作名录。如今，许多学校通过手工和农事体验等活动，让年轻人感受这一传统智慧的魅力。',
    reference:
      'The 24 Solar Terms is a system of time knowledge developed by ancient Chinese people based on the changing position of the sun during the year. It is used to guide agricultural production and daily life. The system divides a year into 24 periods, each lasting about 15 days. People arrange sowing and harvesting according to the solar terms, and adjust their diet and daily routines as well. In 2016, the 24 Solar Terms was added to UNESCO\'s Representative List of the Intangible Cultural Heritage of Humanity. Today, many schools help young people experience the charm of this traditional wisdom through handicrafts and farming activities.',
    keyPhrases: [
      { zh: '二十四节气', en: 'the 24 Solar Terms' },
      { zh: '时间知识体系', en: 'a system of time knowledge' },
      { zh: '指导农业生产和日常生活', en: 'guide agricultural production and daily life' },
      { zh: '安排播种和收获', en: 'arrange sowing and harvesting' },
      { zh: '人类非物质文化遗产代表作名录', en: 'the Representative List of the Intangible Cultural Heritage of Humanity' },
    ],
    tips: [
      '“二十四节气”有约定俗成的译名 the 24 Solar Terms，作为专名时实词首字母大写；也可写作 the 24 solar terms，但全文应保持一致。',
      '“时间知识体系”可处理为 a system of time knowledge；“根据……总结出”宜用 developed ... based on ...，避免逐字硬译造成句子冗长。',
      '“被列入……名录”可用 be added to / be included in / be inscribed on the ... List，注意 UNESCO 的所有格写作 UNESCO\'s，名录的固定译名要写完整。',
    ],
  },
  {
    id: 't2',
    title: '移动支付',
    topic: '社会发展与科技生活',
    difficulty: '基础',
    minutes: 20,
    source:
      '如今，移动支付已经融入中国人的日常生活。无论购物、用餐还是乘公交，人们拿出手机扫一扫就能轻松完成支付。移动支付不仅节省了排队和找零的时间，也减少了现金的使用，让交易更加安全便捷。与此同时，移动支付还带动了电子商务和数字经济的发展。不过，老年人和部分外国游客有时会操作困难，如何让移动支付更加友好，仍值得关注。',
    reference:
      'Today, mobile payment has already become part of daily life in China. Whether people are shopping, dining or taking a bus, they can simply take out their phones and scan a code to pay. Mobile payment not only saves time spent on queuing and making change, but also reduces the use of cash, making transactions safer and more convenient. Meanwhile, it has boosted the development of e-commerce and the digital economy. However, elderly people and some foreign visitors sometimes find it difficult to use. How to make mobile payment more user-friendly is a question worth our attention.',
    keyPhrases: [
      { zh: '移动支付', en: 'mobile payment' },
      { zh: '融入日常生活', en: 'become part of daily life' },
      { zh: '扫一扫', en: 'scan a code' },
      { zh: '排队和找零', en: 'queuing and making change' },
      { zh: '操作困难', en: 'find it difficult to use' },
    ],
    tips: [
      '“扫一扫”是口语化表达，可译为 scan a code 或 scan the QR code，不要逐字直译成 sweep。',
      '“不仅……也……”可用 not only ... but also ... 结构；本句 not only 位于主语之后，无需倒装，注意前后连接的成分要一致。',
      '“操作困难”可译为 find it difficult to use 或 have difficulty using it；“让移动支付更加友好”中的“友好”应译为 user-friendly，而不是 friendly。',
    ],
  },
  {
    id: 't3',
    title: '口袋公园',
    topic: '城市环境与社区生活',
    difficulty: '进阶',
    minutes: 20,
    source:
      '近年来，许多城市利用街角、桥下和小区旁的空闲地块，建起了一个个“口袋公园”。这些公园面积不大，却配有长椅、健身器材和花草树木，为附近居民提供了散步和锻炼的场所。老人和孩子尤其喜欢家门口的公园，不用走远就能亲近自然。口袋公园不仅改善了居住环境，也增进了邻里交流。未来，更多口袋公园将融入本地特色，让城市在发展中保留温度。',
    reference:
      'In recent years, many cities have built pocket parks on unused land at street corners, under bridges and beside residential areas. Though small in size, these parks are equipped with benches, fitness equipment, flowers and trees, offering nearby residents places to walk and exercise. The elderly and children especially enjoy pocket parks at their doorsteps, as they can get close to nature without going far. Pocket parks not only improve the living environment but also bring neighbors closer to each other. In the future, more pocket parks will be designed with local features, so that the city can keep its warmth while developing.',
    keyPhrases: [
      { zh: '口袋公园', en: 'pocket park' },
      { zh: '空闲地块', en: 'unused land' },
      { zh: '健身器材', en: 'fitness equipment' },
      { zh: '家门口', en: 'at one\'s doorstep' },
      { zh: '亲近自然', en: 'get close to nature' },
    ],
    tips: [
      '“口袋公园”可直译为 pocket park；后文再次出现时可用 these parks 指代，避免重复，同时保持译名统一。',
      '“面积不大，却配有……”可用 Though small in size, these parks are equipped with ... 的让步结构处理，既简洁又符合英文表达习惯。',
      '“保留温度”不宜直译，可译为 keep its warmth 或 retain a human touch，传达城市发展兼顾人文关怀的意思。',
    ],
  },
];
