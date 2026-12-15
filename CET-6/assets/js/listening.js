/* 听力练习 · 4 组 CET-6 风格材料
   音频由浏览器 speechSynthesis 在本机合成，因此不需要任何音频文件。 */
window.CET6_LISTENING = [
  {
    "id": "internship-interview",
    "title": "The Internship Interview",
    "subtitle": "长对话 · 求职面试",
    "type": "对话",
    "intro": "一段关于市场营销实习岗位的面试对话。注意说话人的态度和具体条件。",
    "script": [
      { "speaker": "W", "text": "Good morning, Daniel. Thanks for coming in. I've read your application for the marketing internship." },
      { "speaker": "M", "text": "Good morning, Ms. Carter. I've been looking forward to this conversation." },
      { "speaker": "W", "text": "Your grades are strong. But why marketing, rather than finance?" },
      { "speaker": "M", "text": "I enjoy analyzing consumer behavior more than numbers. Last summer, I helped a local bookstore run a social media campaign, and its online orders rose by nearly 30 percent." },
      { "speaker": "W", "text": "That's impressive. The internship is unpaid for the first month. Would that be a problem?" },
      { "speaker": "M", "text": "I've saved enough to cover my living costs, so I can manage. I mostly want to learn from your team." },
      { "speaker": "W", "text": "We also need someone who can commit three days a week until the end of June. Are you available?" },
      { "speaker": "M", "text": "I have classes on Monday and Wednesday, but I'm free on Tuesday, Thursday, and Friday." },
      { "speaker": "W", "text": "That works. The team is small, so you'd be doing real tasks from the start, from data collection to drafting posts. Are you comfortable with that?" },
      { "speaker": "M", "text": "Yes. I'd rather learn by doing, even if it means making mistakes and getting feedback." },
      { "speaker": "W", "text": "Good. We'll let you know by Friday." }
    ],
    "questions": [
      {
        "q": "Why is the man applying for the marketing internship?",
        "options": [
          "He wants to improve his grades.",
          "He is more interested in consumer behavior than in numbers.",
          "His finance professor recommended him.",
          "The salary is attractive."
        ],
        "answer": 1,
        "explain": "男士明确说“I enjoy analyzing consumer behavior more than numbers”，说明他更感兴趣的是消费者行为，而不是金融数字。"
      },
      {
        "q": "What does the woman say about the internship?",
        "options": [
          "It is paid from the first day.",
          "It requires full-time commitment.",
          "Its first month is unpaid.",
          "It ends before June."
        ],
        "answer": 2,
        "explain": "女士说“The internship is unpaid for the first month”，即实习的第一个月没有报酬。"
      },
      {
        "q": "What is the man's attitude toward learning on the job?",
        "options": [
          "He worries about being judged by colleagues.",
          "He prefers to observe for several months.",
          "He is eager to learn by doing.",
          "He thinks training should be much longer."
        ],
        "answer": 2,
        "explain": "男士回答“I'd rather learn by doing, even if it means making mistakes and getting feedback”，说明他渴望在实践中学习。"
      },
      {
        "q": "What will the man most likely do next?",
        "options": [
          "Wait for the company's decision.",
          "Start work on Monday morning.",
          "Meet the rest of the marketing team.",
          "Apply for another internship."
        ],
        "answer": 0,
        "explain": "女士最后说“We'll let you know by Friday”，因此男士接下来最可能是等待公司的决定。"
      }
    ],
    "vocab": [
      { "word": "internship", "meaning": "实习" },
      { "word": "campaign", "meaning": "宣传活动" },
      { "word": "commit", "meaning": "投入；承诺" },
      { "word": "draft", "meaning": "起草" },
      { "word": "feedback", "meaning": "反馈" }
    ]
  },
  {
    "id": "remote-work",
    "title": "Working from Home: A Mixed Blessing",
    "subtitle": "篇章 · 职场与生活",
    "type": "篇章",
    "intro": "远程办公给不同员工带来的影响并不相同。听清研究发现的收益与问题。",
    "script": [
      { "text": "When remote work first became common, many employees welcomed the end of long commutes." },
      { "text": "They gained time for family, exercise and sleep." },
      { "text": "Yet recent surveys suggest that the benefits are not evenly shared." },
      { "text": "Experienced workers, who already understand their roles, often find that working from home increases their concentration." },
      { "text": "Younger employees, by contrast, miss the informal conversations through which they learn how a workplace actually functions." },
      { "text": "Researchers also note that the boundary between work and private life can become blurred." },
      { "text": "Without a clear routine, some people start checking messages late at night, while others feel guilty when they take a break." },
      { "text": "Companies are responding in different ways." },
      { "text": "Some have introduced core hours, during which everyone is expected to be online." },
      { "text": "Others bring teams together for several days each month for planning and social activities." },
      { "text": "The most successful arrangements, according to one study, are those in which managers focus on results rather than on how many hours employees appear to be available." }
    ],
    "questions": [
      {
        "q": "What advantage of remote work is mentioned?",
        "options": [
          "Higher basic salary.",
          "Less time spent commuting.",
          "Fewer meetings with managers.",
          "More chances of promotion."
        ],
        "answer": 1,
        "explain": "开头说员工欢迎“the end of long commutes”，并获得了陪伴家人、锻炼和睡眠的时间，因此优势是通勤时间减少。"
      },
      {
        "q": "According to the passage, which group may benefit most from remote work?",
        "options": [
          "New employees who are still learning the job.",
          "Experienced workers who already understand their roles.",
          "Interns who need frequent feedback.",
          "Managers who dislike social activities."
        ],
        "answer": 1,
        "explain": "原文说“Experienced workers... often find that working from home increases their concentration”，而年轻员工则怀念非正式交流，因此经验丰富的员工受益更明显。"
      },
      {
        "q": "What problem can arise when the boundary between work and private life becomes blurred?",
        "options": [
          "Employees forget how their workplace functions.",
          "People work late at night or feel guilty when resting.",
          "Teams stop planning social activities.",
          "Companies cancel their core hours."
        ],
        "answer": 1,
        "explain": "原文提到“some people start checking messages late at night, while others feel guilty when they take a break”，对应工作与生活界限模糊带来的问题。"
      },
      {
        "q": "What do the most successful arrangements focus on?",
        "options": [
          "How many hours employees appear to be online.",
          "Employees' results rather than visible hours.",
          "The length of employees' commutes.",
          "Daily informal conversations in the office."
        ],
        "answer": 1,
        "explain": "最后一句指出，成功的安排是管理者“focus on results rather than on how many hours employees appear to be available”，即关注结果而非在线时长。"
      }
    ],
    "vocab": [
      { "word": "remote work", "meaning": "远程办公" },
      { "word": "commute", "meaning": "通勤" },
      { "word": "concentration", "meaning": "专注力" },
      { "word": "boundary", "meaning": "界限" },
      { "word": "routine", "meaning": "日常惯例" },
      { "word": "core hours", "meaning": "核心工作时段" }
    ]
  },
  {
    "id": "sleep-and-memory",
    "title": "Why Sleep Matters for Memory",
    "subtitle": "讲座 · 学习科学",
    "type": "讲座",
    "intro": "睡眠不只是休息，它还参与记忆的整理。听清睡眠与学习之间的关系。",
    "script": [
      { "text": "Have you ever stayed up all night studying, only to find that you remember very little the next day?" },
      { "text": "Scientists now believe that sleep plays an active role in memory." },
      { "text": "During deep sleep, the brain appears to replay recent experiences and move important information into long-term storage." },
      { "text": "This process helps explain why a good night's sleep after learning can be more useful than one more hour of review." },
      { "text": "Sleep also affects our ability to solve problems." },
      { "text": "In one experiment, participants who slept after learning a new puzzle were more likely to discover a hidden shortcut than those who stayed awake." },
      { "text": "The researchers do not claim that sleep can replace practice." },
      { "text": "Rather, they argue that sleep and practice work together: practice creates the memory, and sleep helps stabilize it." },
      { "text": "For students, the practical advice is simple." },
      { "text": "Study in shorter, focused periods, avoid late-night cramming, and allow enough time for sleep before an exam." },
      { "text": "In the long run, a regular routine is likely to be more effective than occasional all-nighters." }
    ],
    "questions": [
      {
        "q": "What happens during deep sleep according to the passage?",
        "options": [
          "The brain removes all recent memories.",
          "The brain moves important information into long-term storage.",
          "The brain prepares for a new language.",
          "The brain stops processing information."
        ],
        "answer": 1,
        "explain": "原文说深度睡眠时大脑“move important information into long-term storage”，即把重要信息转入长期存储。"
      },
      {
        "q": "What did the experiment with the puzzle show?",
        "options": [
          "Sleep can help people discover hidden solutions.",
          "Puzzles should always be solved before sleep.",
          "Staying awake improves memory.",
          "Practice is unnecessary for learning."
        ],
        "answer": 0,
        "explain": "睡过觉的参与者在学习新谜题后“were more likely to discover a hidden shortcut”，说明睡眠有助于发现隐藏的解题捷径。"
      },
      {
        "q": "How do sleep and practice relate, according to the researchers?",
        "options": [
          "Sleep can replace practice.",
          "Practice creates memories and sleep helps stabilize them.",
          "They have no connection at all.",
          "Sleep weakens the effect of practice."
        ],
        "answer": 1,
        "explain": "原文明确总结：“practice creates the memory, and sleep helps stabilize it”。两者是配合关系，睡眠不能替代练习。"
      },
      {
        "q": "What does the speaker advise students to do?",
        "options": [
          "Review all night before an exam.",
          "Sleep less on weekdays and more at weekends.",
          "Study in focused periods and keep a regular routine.",
          "Stop solving puzzles while preparing for exams."
        ],
        "answer": 2,
        "explain": "最后建议“Study in shorter, focused periods... allow enough time for sleep”，并指出规律的作息从长远看更有效。"
      }
    ],
    "vocab": [
      { "word": "stay up", "meaning": "熬夜" },
      { "word": "deep sleep", "meaning": "深度睡眠" },
      { "word": "replay", "meaning": "重放；重新播放" },
      { "word": "long-term storage", "meaning": "长期存储" },
      { "word": "cramming", "meaning": "临时抱佛脚" },
      { "word": "all-nighter", "meaning": "通宵熬夜" }
    ]
  },
  {
    "id": "urban-green-spaces",
    "title": "The Power of Urban Green Spaces",
    "subtitle": "讲座 · 城市与环境",
    "type": "讲座",
    "intro": "城市绿地的好处并不只是“好看”。听清研究者对绿地设计和管理的看法。",
    "script": [
      { "text": "Cities are increasingly investing in parks, rooftop gardens and tree-lined streets." },
      { "text": "The reasons go beyond beauty." },
      { "text": "A growing body of research shows that access to green space is associated with lower stress levels and better mental health." },
      { "text": "One study in a large city found that people who lived within a short walk of a park reported fewer symptoms of anxiety than those who did not." },
      { "text": "Green spaces may also make cities cooler." },
      { "text": "Trees provide shade and release water vapor, which can reduce temperatures in surrounding streets by several degrees during summer." },
      { "text": "But not all green spaces are equally useful." },
      { "text": "A small lawn that is rarely visited may offer few benefits, while a well-designed park with shaded paths, play areas and benches can attract people of different ages throughout the day." },
      { "text": "Researchers therefore argue that city planners should involve residents in the design process." },
      { "text": "When people feel that a park belongs to their neighborhood, they are more likely to use it and help take care of it." },
      { "text": "In this sense, green space is not simply a matter of quantity; its design and management matter just as much." }
    ],
    "questions": [
      {
        "q": "What does research link with access to green space?",
        "options": [
          "Higher household income.",
          "Lower stress and better mental health.",
          "Longer commuting distances.",
          "More traffic accidents."
        ],
        "answer": 1,
        "explain": "原文说接触绿地“is associated with lower stress levels and better mental health”，与压力降低和心理健康改善相关。"
      },
      {
        "q": "How can trees help cool cities?",
        "options": [
          "By blocking strong winds.",
          "By providing shade and releasing water vapor.",
          "By absorbing traffic noise.",
          "By attracting more visitors."
        ],
        "answer": 1,
        "explain": "原文明确指出“Trees provide shade and release water vapor”，树荫和水蒸气可以降低周边街道的温度。"
      },
      {
        "q": "What does the speaker say about the design of green spaces?",
        "options": [
          "Any green area is equally beneficial.",
          "Large lawns are always the best choice.",
          "Well-designed parks can attract people of different ages.",
          "Play areas should be removed to save space."
        ],
        "answer": 2,
        "explain": "原文比较了少有人去的草坪和设计良好的公园，后者“can attract people of different ages throughout the day”。"
      },
      {
        "q": "Why should city planners involve residents?",
        "options": [
          "To reduce the cost of construction.",
          "To help people feel ownership and take care of the park.",
          "To shorten the design process.",
          "To limit the number of visitors."
        ],
        "answer": 1,
        "explain": "原文说当居民觉得公园属于自己社区时，“they are more likely to use it and help take care of it”。"
      }
    ],
    "vocab": [
      { "word": "green space", "meaning": "绿地" },
      { "word": "rooftop garden", "meaning": "屋顶花园" },
      { "word": "be associated with", "meaning": "与……相关" },
      { "word": "symptom", "meaning": "症状" },
      { "word": "water vapor", "meaning": "水蒸气" },
      { "word": "lawn", "meaning": "草坪" },
      { "word": "resident", "meaning": "居民" }
    ]
  }
];
