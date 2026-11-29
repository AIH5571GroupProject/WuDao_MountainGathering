export const chapterGuides = {
  shaolin: {
    kind: ['互动篇章', 'Interactive chapter'],
    intro: ['从银幕里的少林印象，走到身体动作与心境的练习。', 'Explore Shaolin through screen stories, movement and attention.'],
    steps: [
      ['拆解故事', 'Unpack the story', '拖动叙事层，辨认电影、流行印象与历史线索。', 'Move through layers of film, popular imagery and historical clues.'],
      ['动作解剖', 'Read the movement', '点选身体部位，观察站姿、发力与动作之间的联系。', 'Select body regions to explore stance, force and movement.'],
      ['擂台练习', 'Practise in the ring', '用五式动作完成一轮练习，关注节奏与内心的变化。', 'Try five forms and follow the shift in rhythm and attention.'],
    ],
    source: ['内容导览依据本章的故事拆解、动作解剖与擂台练习。电影意象与历史线索在体验内分别说明。', 'This guide follows the story, anatomy and practice sections. Film imagery and historical clues are distinguished within the experience.'],
  },
  wingchun: {
    kind: ['影像篇章', 'Film and slides chapter'],
    intro: ['在影像与演示文稿之间，沿着听竹坪进入咏春的主题。', 'Explore Wing Chun through the chapter film and accompanying slides.'],
    steps: [
      ['观看影像', 'Watch the film', '使用播放器观看本章影像，可暂停、回看和全屏。', 'Use the player to pause, revisit a passage or watch fullscreen.'],
      ['阅读文稿', 'Read the slides', '用顶部标签切换演示文稿，与影像交叉阅读。', 'Switch to the slides with the top tabs and read alongside the film.'],
      ['返回探索', 'Continue exploring', '完成观看后，从左上角退出返回本章，再回到山图。', 'Use the top-left exit to return to this chapter, then continue on the mountain.'],
    ],
    source: ['本章展示团队提供的影像与演示文稿，具体内容与出处以片内及文稿标注为准。', 'The chapter presents the team’s film and slides. Refer to their credits and source notes.'],
  },
  taekwondo: {
    kind: ['互动展陈', 'Interactive exhibition'],
    intro: ['从道馆器物、历史节点和腿法图谱，认识跆拳道的训练语境。', 'Explore Taekwondo through dojang objects, historical milestones and techniques.'],
    steps: [
      ['进入道馆', 'Enter the dojang', '查看道馆器物，阅读每件器物与训练的关系。', 'Explore the objects and their roles in training.'],
      ['历史与腿法', 'History and techniques', '浏览历史节点，翻看腿法图谱中的动作说明。', 'Browse the timeline and turn the technique cards to read their explanations.'],
      ['香港道馆', 'Hong Kong dojangs', '查看地区与道馆资料，按兴趣继续阅读。', 'Explore the Hong Kong directory by district and school.'],
    ],
    source: ['本章的历史节点、动作图谱与香港道馆目录均可在体验内查阅，目录保留官方网站入口。', 'Historical notes, technique cards and the Hong Kong directory are available inside, including links to official school websites.'],
  },
} as const;
