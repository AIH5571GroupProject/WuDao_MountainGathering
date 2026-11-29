export const chapterGuides = {
  shaolin: {
    kind: ['互動篇章', 'Interactive chapter'],
    displayStagger: ['拳從靜處起，', '山風記招勢。'] as const,
    displayStaggerEn: ['From stillness,', 'the wind remembers.'] as const,
    intro: ['從銀幕裡的少林印象，走到身體動作與心境的練習。', 'Explore Shaolin through screen stories, movement and attention.'],
    specs: [
      ['境地編號', '01 / 06 · 松風院'],
      ['核心拳理', '禪武合一 · 剛柔相濟'],
      ['空間介質', '宣紙墨點雲 · 三幕運鏡'],
      ['互動體驗', '故事拆解 · 動作解剖 · 擂台練習'],
    ] as const,
    specsEn: [
      ['CLEARING', '01 / 06 · Pinewind Court'],
      ['PRINCIPLE', 'Chan Stillness · Hard & Soft'],
      ['MEDIUM', 'Xuan-Paper 3D Point Cloud'],
      ['EXPERIENCE', 'Story Layers · Anatomy · Ring Practice'],
    ] as const,
    steps: [
      ['拆解故事', 'Unpack the story', '拖動敘事層，辨認電影、流行印象與歷史線索。', 'Move through layers of film, popular imagery and historical clues.'],
      ['動作解剖', 'Read the movement', '點選身體部位，觀察站姿、發力與動作之間的聯繫。', 'Select body regions to explore stance, force and movement.'],
      ['擂台練習', 'Practise in the ring', '用五式動作完成一輪練習，關注節奏與內心的變化。', 'Try five forms and follow the shift in rhythm and attention.'],
    ],
    source: ['內容導覽依據本章的故事拆解、動作解剖與擂台練習。電影意象與歷史線索在體驗內分別說明。', 'This guide follows the story, anatomy and practice sections. Film imagery and historical clues are distinguished within the experience.'],
  },
  wingchun: {
    kind: ['影像篇章', 'Film and slides chapter'],
    displayStagger: ['以靜制動，', '循中線而聽勁。'] as const,
    displayStaggerEn: ['Stillness first,', 'listening along the centreline.'] as const,
    intro: ['於聽竹坪三維點雲與影像文稿之間，細察二字拑羊馬之穩、攤膀伏手之變，體會寸勁在方寸間流轉生發。', 'Explore Wing Chun through the chapter film and accompanying slides along the centreline.'],
    specs: [
      ['境地編號', '02 / 06 · 聽竹坪'],
      ['核心拳理', '守中用中 · 朝面追形'],
      ['空間介質', '宣紙墨點雲 · 三幕運鏡'],
      ['互動體驗', '章節影像 · 演示文稿交叉閱讀'],
    ] as const,
    specsEn: [
      ['CLEARING', '02 / 06 · Listening Grove'],
      ['PRINCIPLE', 'Centreline Guard · Listening Force'],
      ['MEDIUM', 'Xuan-Paper 3D Point Cloud'],
      ['EXPERIENCE', 'Chapter Film & Companion Slides'],
    ] as const,
    steps: [
      ['觀看影像', 'Watch the film', '使用播放器觀看本章影像，可暫停、回看和全屏。', 'Use the player to pause, revisit a passage or watch fullscreen.'],
      ['閱讀文稿', 'Read the slides', '用頂部標籤切換演示文稿，與影像交叉閱讀。', 'Switch to the slides with the top tabs and read alongside the film.'],
      ['返回探索', 'Continue exploring', '完成觀看後，從左上角退出返回本章，再回到山圖。', 'Use the top-left exit to return to this chapter, then continue on the mountain.'],
    ],
    source: ['本章展示團隊提供的影像與演示文稿，具體內容與出處以片內及文稿標註為準。', 'The chapter presents the team’s film and slides. Refer to their credits and source notes.'],
  },
  taekwondo: {
    kind: ['互動展陳', 'Interactive exhibition'],
    displayStagger: ['一聲喝落，', '氣貫雲石之間。'] as const,
    displayStaggerEn: ['One crisp breath,', 'rising through cloud and stone.'] as const,
    intro: ['從道館器物、歷史節點和腿法圖譜，認識跆拳道的訓練語境與禮儀秩序。', 'Explore Taekwondo through dojang objects, historical milestones and techniques.'],
    specs: [
      ['境地編號', '03 / 06 · 雲石台'],
      ['核心拳理', '以禮始終 · 旋身疾蹴'],
      ['空間介質', '宣紙墨點雲 · 三幕運鏡'],
      ['互動體驗', '道館器物 · 腿法圖譜 · 香港道館錄'],
    ] as const,
    specsEn: [
      ['CLEARING', '03 / 06 · Cloudstone Terrace'],
      ['PRINCIPLE', 'Etiquette First · Turning Kicks'],
      ['MEDIUM', 'Xuan-Paper 3D Point Cloud'],
      ['EXPERIENCE', 'Dojang Objects · Technique Atlas · HK Directory'],
    ] as const,
    steps: [
      ['進入道館', 'Enter the dojang', '查看道館器物，閱讀每件器物與訓練的關係。', 'Explore the objects and their roles in training.'],
      ['歷史與腿法', 'History and techniques', '瀏覽歷史節點，翻看腿法圖譜中的動作說明。', 'Browse the timeline and turn the technique cards to read their explanations.'],
      ['香港道館', 'Hong Kong dojangs', '查看地區與道館資料，按興趣繼續閱讀。', 'Explore the Hong Kong directory by district and school.'],
    ],
    source: ['本章的歷史節點、動作圖譜與香港道館目錄均可在體驗內查閱，目錄保留官方網站入口。', 'Historical notes, technique cards and the Hong Kong directory are available inside, including links to official school websites.'],
  },
} as const;
