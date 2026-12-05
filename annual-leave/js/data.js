/* 度假 — data: ingredients, cocktails, guests, fish, activities, story */
window.DATA = (function () {
  'use strict';

  // ---------- 酒材 ----------
  var ING = {
    rum:      { cn: '白朗姆', short: '朗姆',  color: '#eef6ff' },
    dark:     { cn: '黑朗姆', short: '黑朗姆', color: '#8a4b2a' },
    gin:      { cn: '金酒',   short: '金酒',   color: '#eaf7f2' },
    vodka:    { cn: '伏特加', short: '伏特加', color: '#f2faff' },
    tequila:  { cn: '龙舌兰', short: '龙舌兰', color: '#f5efc2' },
    cachaca:  { cn: '卡莎萨', short: '卡莎萨', color: '#eef5df' },
    triple:   { cn: '君度',   short: '君度',   color: '#ffe6a8' },
    campari:  { cn: '金巴利', short: '金巴利', color: '#d92b3a' },
    vermouth: { cn: '味美思', short: '味美思', color: '#a8402c' },
    blue:     { cn: '蓝橙',   short: '蓝橙',   color: '#2aa6e0' },
    lime:     { cn: '青柠汁', short: '青柠',   color: '#c9e86a' },
    pineapple:{ cn: '菠萝汁', short: '菠萝',   color: '#ffd23f' },
    cranberry:{ cn: '蔓越莓', short: '蔓越莓', color: '#d81e4a' },
    orange:   { cn: '橙汁',   short: '橙汁',   color: '#ff9f1c' },
    soda:     { cn: '苏打水', short: '苏打',   color: '#dff4ff' },
    tonic:    { cn: '汤力水', short: '汤力',   color: '#e4f5ef' },
    syrup:    { cn: '糖浆',   short: '糖浆',   color: '#f7e3b0' },
    grenadine:{ cn: '石榴糖浆', short: '石榴', color: '#c3163c' },
    coconut:  { cn: '椰浆',   short: '椰浆',   color: '#fdf6ea' },
    aperol:   { cn: '阿佩罗', short: '阿佩罗', color: '#ff7a2f' },
    prosecco: { cn: '普罗塞克', short: '起泡酒', color: '#f9f0c0' }
  };

  var GARNISH = {
    mint:    { cn: '薄荷叶', color: '#4fae62' },
    lime:    { cn: '青柠角', color: '#a8d84a' },
    orange:  { cn: '橙片',   color: '#ff9f1c' },
    pineapple:{ cn: '菠萝叶', color: '#2f9e6f' },
    cherry:  { cn: '樱桃',   color: '#c3163c' }
  };

  // ---------- 鸡尾酒 ----------
  // recipe 顺序即倒入顺序；ml 只用于比例
  var COCKTAILS = [
    { id: 'mojito', name: 'Mojito', cn: '莫吉托', country: 'Cuba', flag: '🇨🇺',
      recipe: [['rum', 40], ['lime', 25], ['syrup', 15], ['soda', 55]], garnish: 'mint',
      line: 'A Mojito, please. Not too sweet.', lineCn: '一杯莫吉托，别太甜。',
      note: '白朗姆、青柠、薄荷、苏打。哈瓦那的夏天。' },
    { id: 'daiquiri', name: 'Daiquiri', cn: '大吉利', country: 'Cuba', flag: '🇨🇺',
      recipe: [['rum', 50], ['lime', 25], ['syrup', 15]], garnish: 'lime',
      line: 'Daiquiri. Straight up.', lineCn: '大吉利，不加冰。',
      note: '海明威在哈瓦那点的最多的一杯。' },
    { id: 'margarita', name: 'Margarita', cn: '玛格丽特', country: 'Mexico', flag: '🇲🇽',
      recipe: [['tequila', 45], ['triple', 25], ['lime', 20]], garnish: 'lime',
      line: 'Margarita, with salt.', lineCn: '玛格丽特，要盐边。',
      note: '龙舌兰、君度、青柠。杯口一圈盐。' },
    { id: 'negroni', name: 'Negroni', cn: '内格罗尼', country: 'Italy', flag: '🇮🇹',
      recipe: [['gin', 30], ['campari', 30], ['vermouth', 30]], garnish: 'orange',
      line: 'Negroni. Equal parts, always.', lineCn: '内格罗尼，永远是一比一比一。',
      note: '金酒、金巴利、味美思。佛罗伦萨的伯爵。' },
    { id: 'cosmopolitan', name: 'Cosmopolitan', cn: '大都会', country: 'USA', flag: '🇺🇸',
      recipe: [['vodka', 40], ['triple', 20], ['cranberry', 30], ['lime', 15]], garnish: 'lime',
      line: 'Cosmo. In a martini glass.', lineCn: '大都会，用马天尼杯。',
      note: '伏特加、君度、蔓越莓、青柠。' },
    { id: 'blue-lagoon', name: 'Blue Lagoon', cn: '蓝色泻湖', country: 'France', flag: '🇫🇷',
      recipe: [['vodka', 40], ['blue', 20], ['soda', 60]], garnish: 'lime',
      line: 'Blue Lagoon. It matches the sea.', lineCn: '蓝色泻湖。跟这片海一个颜色。',
      note: '伏特加、蓝橙、苏打。蓝得有点不讲道理。' },
    { id: 'gin-tonic', name: 'Gin & Tonic', cn: '金汤力', country: 'UK', flag: '🇬🇧',
      recipe: [['gin', 50], ['tonic', 90]], garnish: 'lime',
      line: 'Gin and tonic. Lots of ice.', lineCn: '金汤力，多加冰。',
      note: '英国人带到每个热带殖民地的配方。' },
    { id: 'tequila-sunrise', name: 'Tequila Sunrise', cn: '龙舌兰日出', country: 'Mexico', flag: '🇲🇽',
      recipe: [['tequila', 45], ['orange', 85], ['grenadine', 15]], garnish: 'orange',
      line: 'Tequila Sunrise. I want the sunset in a glass.', lineCn: '龙舌兰日出。我要把日落装进杯子里。',
      note: '石榴糖浆沉底，慢慢晕开，像这里的晚霞。' },
    { id: 'caipirinha', name: 'Caipirinha', cn: '卡琵莉亚', country: 'Brazil', flag: '🇧🇷',
      recipe: [['cachaca', 55], ['lime', 25], ['syrup', 15]], garnish: 'lime',
      line: 'Caipirinha! With lots of lime.', lineCn: '卡琵莉亚！多放青柠。',
      note: '巴西的国酒。卡莎萨、青柠、糖。' },
    { id: 'pina-colada', name: 'Piña Colada', cn: '椰林飘香', country: 'Puerto Rico', flag: '🇵🇷',
      recipe: [['rum', 45], ['pineapple', 50], ['coconut', 35]], garnish: 'pineapple',
      line: 'Piña Colada. With a little umbrella, please.', lineCn: '椰林飘香。麻烦插把小伞。',
      note: '朗姆、菠萝、椰浆。1978 年的波多黎各。' },
    { id: 'sea-breeze', name: 'Sea Breeze', cn: '海风', country: 'USA', flag: '🇺🇸',
      recipe: [['vodka', 40], ['cranberry', 45], ['pineapple', 45]], garnish: 'lime',
      line: 'Sea Breeze. Fitting, isn\'t it?', lineCn: '海风。挺应景的吧？',
      note: '伏特加、蔓越莓、菠萝。名字就是这里。' },
    { id: 'mai-tai', name: 'Mai Tai', cn: '迈泰', country: 'USA', flag: '🇺🇸',
      recipe: [['dark', 40], ['triple', 20], ['lime', 20], ['syrup', 10]], garnish: 'mint',
      line: 'Mai Tai. Make it strong.', lineCn: '迈泰。给我调烈一点。',
      note: '黑朗姆、君度、青柠。Tiki 酒吧的招牌。' },
    { id: 'aperol-spritz', name: 'Aperol Spritz', cn: '阿佩罗气泡', country: 'Italy', flag: '🇮🇹',
      recipe: [['aperol', 45], ['prosecco', 60], ['soda', 25]], garnish: 'orange',
      line: 'Spritz. It\'s five o\'clock somewhere.', lineCn: '阿佩罗气泡。反正总有个地方已经五点了。',
      note: '阿佩罗、起泡酒、苏打。威尼斯的傍晚。' }
  ];

  var GUESTS = [
    { id: 'eu', name: 'Mr. & Mrs. Clarke', cn: '克拉克夫妇', country: 'England', img: 'guest-eu',
      greet: 'Evening. We walked the whole island twice.', greetCn: '晚上好。我们绕着岛走了两圈。' },
    { id: 'jp', name: 'Yuki', cn: '由纪', country: 'Japan', img: 'guest-jp',
      greet: 'Konnichiwa. This place is unreal.', greetCn: '你好。这地方太不真实了。' },
    { id: 'it', name: 'Marco', cn: '马可', country: 'Italy', img: 'guest-it',
      greet: 'Ciao! Best sunset I\'ve seen in years.', greetCn: '你好！好多年没见过这么好的日落了。' },
    { id: 'br', name: 'Camila', cn: '卡米拉', country: 'Brazil', img: 'guest-br',
      greet: 'Oi! I just came back from the reef.', greetCn: '嗨！我刚从礁石那边回来。' },
    { id: 'gb', name: 'Margaret', cn: '玛格丽特', country: 'England', img: 'guest-gb',
      greet: 'Hello, dear. Is the bar still open?', greetCn: '你好呀。吧台还开着吗？' }
  ];

  // ---------- 海钓 ----------
  var FISH = [
    { id: 'skipjack', cn: '鲣鱼', en: 'Skipjack Tuna', rarity: 1, size: [40, 75], power: 1.1,
      body: '#4a7fa8', fin: '#f0c34a', shape: 'tuna',
      fact: '马尔代夫最日常的鱼。早餐的鱼干就是它。' },
    { id: 'yellowfin', cn: '黄鳍金枪鱼', en: 'Yellowfin Tuna', rarity: 2, size: [60, 160], power: 1.6,
      body: '#2f6f9e', fin: '#ffd23f', shape: 'tuna',
      fact: '金枪鱼里的短跑选手，鳍尖那抹黄是它的名字。' },
    { id: 'dogtooth', cn: '犬齿金枪鱼', en: 'Dogtooth Tuna', rarity: 3, size: [70, 150], power: 2.0,
      body: '#5b6f86', fin: '#c9d6e2', shape: 'tuna',
      fact: '牙齿像狗，力气像牛。船长说这条别放回去。' },
    { id: 'wahoo', cn: '刺鲅', en: 'Wahoo', rarity: 2, size: [80, 160], power: 1.9,
      body: '#8fa8bd', fin: '#e8d26a', shape: 'long',
      fact: '马尔代夫传统的鱼叉捕猎对象，速度极快。' },
    { id: 'mahimahi', cn: '鬼头刀', en: 'Mahi-mahi', rarity: 2, size: [60, 130], power: 1.5,
      body: '#3fa38a', fin: '#ffd23f', shape: 'flat',
      fact: '出水的时候是金色的，离开水就慢慢变灰。' },
    { id: 'sailfish', cn: '旗鱼', en: 'Sailfish', rarity: 4, size: [180, 280], power: 3.0,
      body: '#2c5f8a', fin: '#7fc4e8', shape: 'bill',
      fact: '海里游得最快的鱼之一。钓到要放回去，它比你贵。' },
    { id: 'marlin', cn: '蓝枪鱼', en: 'Blue Marlin', rarity: 4, size: [200, 400], power: 3.4,
      body: '#1f4f78', fin: '#5aa0cc', shape: 'bill',
      fact: '船长说，遇到它要放回去。它见过的事比我们多。' },
    { id: 'trevally', cn: '珍鲹', en: 'Giant Trevally', rarity: 3, size: [60, 120], power: 2.2,
      body: '#7d93a6', fin: '#3c5a70', shape: 'round',
      fact: '礁石边的霸主。会抢你手里的鱼。' },
    { id: 'snapper', cn: '红鳍笛鲷', en: 'Red Snapper', rarity: 1, size: [30, 60], power: 1.0,
      body: '#e0674f', fin: '#f2a08c', shape: 'round',
      fact: '夜钓的常客。本地人做咖喱鱼就用它。' },
    { id: 'grouper', cn: '石斑鱼', en: 'Grouper', rarity: 1, size: [40, 90], power: 1.2,
      body: '#8a6b4f', fin: '#c9a77a', shape: 'round',
      fact: '长得丑，味道好。礁石缝里蹲着不动。' },
    { id: 'barracuda', cn: '梭鱼', en: 'Barracuda', rarity: 2, size: [50, 120], power: 1.7,
      body: '#9fb3bf', fin: '#d8e2e8', shape: 'long',
      fact: '别把手伸进水里。它咬东西不看是不是鱼。' },
    { id: 'rainbow', cn: '双带鲹', en: 'Rainbow Runner', rarity: 1, size: [40, 80], power: 1.3,
      body: '#4a8fc4', fin: '#ffd23f', shape: 'long',
      fact: '像一道彩虹从船边掠过。' }
  ];

  var TRASH = [
    { id: 'bottle', cn: '塑料水瓶', en: 'Plastic Bottle', emoji: '🍾',
      fact: '钓上来的第一件垃圾。船长的表情比我还无奈。' },
    { id: 'slipper', cn: '一只拖鞋', en: 'A Single Flip-flop', emoji: '🩴',
      fact: '左脚的。另一只大概也在海里。' },
    { id: 'net', cn: '旧渔网', en: 'Old Fishing Net', emoji: '🕸️',
      fact: '缠住了我的钩。它可能已经漂了很多年。' },
    { id: 'can', cn: '易拉罐', en: 'Aluminium Can', emoji: '🥫',
      fact: '被海水磨得发亮。拉环还在。' },
    { id: 'bag', cn: '塑料袋', en: 'Plastic Bag', emoji: '🛍️',
      fact: '像一只水母。海龟分不清。' }
  ];

  // ---------- 浮潜 ----------
  var REEF_FISH = [
    { id: 'parrot', cn: '鹦嘴鱼', en: 'Parrotfish', body: '#4fc3a1', fin: '#ff8a65', size: 42, shape: 'round', depth: [0, 1], speed: 22 },
    { id: 'clown', cn: '小丑鱼', en: 'Clownfish', body: '#ff7a2f', fin: '#f7f2e6', size: 20, shape: 'round', depth: [0, .8], speed: 16 },
    { id: 'emperor', cn: '皇帝神仙鱼', en: 'Emperor Angelfish', body: '#3f7fd0', fin: '#ffd23f', size: 34, shape: 'flat', depth: [0, .9], speed: 20 },
    { id: 'idol', cn: '镰鱼', en: 'Moorish Idol', body: '#f7f2e6', fin: '#ffd23f', size: 28, shape: 'flat', depth: [0, .8], speed: 18 },
    { id: 'surgeon', cn: '蓝刺尾鱼', en: 'Blue Tang', body: '#2f6fd8', fin: '#ffd23f', size: 30, shape: 'round', depth: [0, 1], speed: 24 },
    { id: 'fusilier', cn: '蓝绿光鳃鱼', en: 'Fusilier', body: '#59c3e8', fin: '#ffd23f', size: 16, shape: 'long', depth: [0, .7], speed: 30, school: true },
    { id: 'turtle', cn: '玳瑁', en: 'Hawksbill Turtle', body: '#a8804f', fin: '#e8c88a', size: 70, shape: 'turtle', depth: [0, .9], speed: 12 },
    { id: 'ray', cn: '魟鱼', en: 'Stingray', body: '#8a9aa8', fin: '#c9d6e2', size: 80, shape: 'ray', depth: [.4, 1], speed: 14 },
    { id: 'shark', cn: '黑鳍礁鲨', en: 'Blacktip Reef Shark', body: '#9aa8b4', fin: '#e8eef2', size: 90, shape: 'shark', depth: [.2, 1], speed: 26 },
    { id: 'napoleon', cn: '拿破仑濑鱼', en: 'Napoleon Wrasse', body: '#3f8f7a', fin: '#7fd0b8', size: 85, shape: 'wrasse', depth: [.3, 1], speed: 16 }
  ];

  // ---------- 活动 ----------
  var ACTS = [
    { id: 'rest', name: '发呆', en: 'Do Nothing', icon: '🌴', img: 'rest', cost: 0,
      slots: ['morning', 'afternoon', 'evening'], desc: '躺在沙滩上。什么都不做。',
      first: '今天什么都不做。',
      how: ['按住屏幕 —— 吸气，松开 —— 呼气', '跟着中间的圆圈，做完三次呼吸', '不用做别的。走神也可以。'] },
    { id: 'snorkel', name: '浮潜', en: 'Snorkeling', icon: '🤿', img: 'snorkel', cost: 34,
      slots: ['morning', 'afternoon'], desc: '跳进礁湖，看珊瑚和鱼。',
      first: '面镜有点雾。跳下去的那一刻，世界安静了。',
      how: ['拖动屏幕游动（上下也可以）', '把鱼对准中间的圆圈，点右下角「拍」', '头顶的「气」会掉，游到水面就回满', '集齐 6 种鱼'] },
    { id: 'kayak', name: '皮划艇', en: 'Kayaking', icon: '🛶', img: 'kayak', cost: 30,
      slots: ['morning', 'afternoon'], desc: '划到对面的沙洲去。',
      first: '从栈桥出发。桨叶切开水面的时候，声音很好听。',
      how: ['按住屏幕左半边 = 左桨，右半边 = 右桨', '左右交替划得更快；按住会持续转向', '穿过编号浮标，连续交替会进入 FLOW'] },
    { id: 'fishing', name: '海钓', en: 'Fishing', icon: '🎣', img: 'fishing', cost: 28,
      slots: ['morning', 'afternoon'], desc: '跟船长出海，钓到什么算什么。',
      first: '船长说，钓到什么算什么。',
      how: ['按住蓄力，松开抛竿', '浮漂下沉、出现「！」时点一下', '上钩后按住收线；线张力条快满就松手', '钓 3 条'] },
    { id: 'dolphin', name: '看海豚', en: 'Dolphins', icon: '🐬', img: 'dolphin', cost: 24,
      slots: ['afternoon', 'evening'], desc: '五点四十，船开出礁湖。',
      first: '五点四十，船开出礁湖。船长把引擎关小了一点。',
      how: ['点海豚拍照，跳得最高时最好', '点海面把船移过去，靠得近它们跳得多', '拍 6 张'] },
    { id: 'bar', name: '调酒', en: 'Bar', icon: '🍸', img: 'bar', cost: 20,
      slots: ['evening'], desc: '在 Chemistry 吧台后面帮一晚忙。',
      first: 'Chemistry 主酒吧。今晚客人很多。',
      how: ['按左边「配方」的顺序点酒瓶', '按住酒瓶倒酒，松手停在绿色目标带里', '倒完选一个装饰，端给客人', '连续 Perfect 有连击加分'] },
    { id: 'bonfire', name: '篝火晚会', en: 'Bonfire', icon: '🔥', img: 'bonfire', cost: 18,
      slots: ['evening'], desc: '沙滩上的鼓点和火。',
      first: '九点，沙滩上点起了火。',
      how: ['光点落到横线时，按 D F J K', '也可以直接点四条轨道', '连击越高，火越大'] },
    { id: 'island', name: '居民岛', en: 'Local Island', icon: '🌳', img: 'island', cost: 26,
      slots: ['morning', 'afternoon'], desc: '坐船去居民岛，在榕树下荡秋千。',
      first: '船靠上居民岛的码头。岛上没有度假村，只有一条白沙路。',
      how: ['按住屏幕，在秋千荡到最低点时往前推', '推得越准，荡得越高', '在 40 秒内荡到最高处'] },
    { id: 'bbq', name: '龙虾 BBQ', en: 'Lobster BBQ', icon: '🦞', img: 'bbq', cost: 22,
      slots: ['evening'], desc: '沙滩上的炭火和龙虾。',
      first: '天黑以后，沙滩上支起了烤炉。',
      how: ['龙虾一面烤到金黄时点它翻面', '太早翻没熟，太晚就焦了', '烤好三只龙虾'] }
  ];

  var DAYS = [
    { n: 1, label: '抵达', slots: ['evening'], note: '水上飞机落在海面上的时候，你还在想那封没回的消息。' },
    { n: 2, label: '第一天', slots: ['morning', 'afternoon', 'evening'], note: '没有闹钟。醒来的时候，窗帘在动。' },
    { n: 3, label: '第二天', slots: ['morning', 'afternoon', 'evening'], note: '你开始分得清哪片云会下雨，哪片不会。' },
    { n: 4, label: '第三天', slots: ['morning', 'afternoon', 'evening'], note: '皮肤晒成了另一种颜色。手机还剩 12%。' },
    { n: 5, label: '最后一天', slots: ['morning'], note: '退房是中午，飞机在下午。你把闹钟定在了七点——不是为了工作。' }
  ];

  var SLOT_META = {
    morning:   { cn: '上午', en: 'MORNING' },
    afternoon: { cn: '下午', en: 'AFTERNOON' },
    evening:   { cn: '晚上', en: 'EVENING' }
  };

  // ---------- 叙事 ----------
  var INTRO = [
    { img: 'office', kicker: '23:47',
      text: '办公室只剩你这一排灯亮着。\n屏幕上是第 14 版方案。',
      bubble: '明天早上要。', bubbleWho: '老板' },
    { img: 'office', kicker: '23:52',
      text: '你打开订票软件。\n手指比脑子快。',
      small: '马累。五天。来回。确认。' },
    { img: 'seaplane', kicker: '三天后',
      text: '水上飞机从马累起飞。\n海从深蓝，变成浅绿。',
      small: '你数了一下：这是你三年来第一次，连续五天不用回消息。' },
    { img: 'title', kicker: 'IRU VELI',
      text: '栈桥尽头有人递来一杯冰椰子水。\n「Welcome home.」',
      small: '你笑了一下。这句话说得有点太准了。' },
    { img: 'villa', kicker: '第一天 · 黄昏',
      text: '你把手机调成静音，塞进包里。\n五天。',
      small: '窗外有人在划船。桨声一下一下的。' }
  ];

  var FINALE = [
    { img: 'villa', kicker: '第五天 · 上午',
      text: '行李收好了。\n床头那枚贝壳，你放进了外套口袋。' },
    { img: 'seaplane', kicker: '下午三点',
      text: '下午三点，水上飞机起飞。\n岛很快就变成一个绿点。你居然没有回头看第二次。' },
    { img: 'office', kicker: '周一 · 09:02',
      text: '桌上多了一枚贝壳。\n屏幕亮起来。第一封邮件。' },
    { img: 'office', kicker: '09:03',
      text: '你没有立刻回。',
      small: '窗外的天是灰的。但你知道，海还在那里。' }
  ];

  var CAPTIONS = {
    bar:   { title: 'Chemistry 吧台', cap: '在吧台后面站了一晚。第一次觉得，递出去一杯东西也能让人高兴。' },
    fishing:{ title: '出海', cap: '船长说，海不会记得你钓走了什么。但你会。' },
    snorkel:{ title: '水下三米', cap: '一只玳瑁从我旁边游过去，看了我一眼，又走了。' },
    kayak: { title: '沙洲', cap: '划到沙洲的时候，整片海只有我一个人。' },
    dolphin:{ title: '五点四十', cap: '海豚跳起来的那一下，我忘了按快门。' },
    bonfire:{ title: '篝火', cap: '鼓点响起来的时候，好像没有人是游客。' },
    rest:  { title: '什么都没做', cap: '什么都没做。这一天也很好。' },
    island:{ title: '居民岛', cap: '榕树的根垂到沙地上。我在下面荡了很久，没人催我。' },
    bbq:   { title: '龙虾 BBQ', cap: '炭火把龙虾烤得通红。有人递来一只，说，趁热。' }
  };

  var TIPS = [
    '每个活动只占用一个时段。一天三个时段，别排太满。',
    '体力低的时候也能去，只是会有点累，效果打折。',
    '「发呆」不花体力，还会把体力补回来。',
    '第一次做某个活动，会多一张照片。',
    '照片会收进相册。最后可以翻。'
  ];

  return {
    ING: ING, GARNISH: GARNISH, COCKTAILS: COCKTAILS, GUESTS: GUESTS,
    FISH: FISH, TRASH: TRASH, REEF_FISH: REEF_FISH,
    ACTS: ACTS, DAYS: DAYS, SLOT_META: SLOT_META,
    INTRO: INTRO, FINALE: FINALE, CAPTIONS: CAPTIONS, TIPS: TIPS
  };
})();
