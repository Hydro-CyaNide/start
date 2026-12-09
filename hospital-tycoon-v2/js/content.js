/* =========================================================
   仁心与 KPI — 内容层：事件 / 政策 / 成就 / 台词
   ========================================================= */
(function (global) {
  'use strict';

  /* eff 字段：
     money 万元 | rep 声誉 | staff 员工满意度 | pat 患者满意度 | comp 合规
     ddd 抗菌药物强度 | four 四级手术占比(百分点) | cmi | ins 医保已用(万元)
     beds 床位 | docs 医生 | nurses 护士 | risk 后续风险
  */
  const EVENTS = [
    // ---------------- 医保 ----------------
    { id:'flycheck', tag:'医保', special:'flycheck', title:'飞检组明天上午到',
      text:'市医保局通知：明早 8 点进驻，抽查近 6 个月病历与收费。高主任说，上次自查发现 37 份病历存在「分解住院」风险。',
      who:'高见 · 医保办',
      options:[
        { label:'通宵自查，主动整改', desc:'医务处 + 医保办 + 病案室全员加班', eff:{ staff:-3, comp:5, money:-20 } },
        { label:'正常迎检，见招拆招', desc:'赌一把运气，也可能赌出个大新闻', eff:{} },
        { label:'请老同学「协调一下」', desc:'你想起纪委上周刚发的通知', eff:{ comp:-12, money:-30, rep:-1 } }
      ] },
    { id:'split', tag:'医保', title:'智能审核提示「分解住院」',
      text:'系统抓到 12 例「同一患者 15 天内二次入院」。高见说，有的是真的再入院，有的是为了控次均费用。',
      who:'高见 · 医保办',
      options:[
        { label:'逐例申诉，据理力争', desc:'耗人力，但可能全部驳回', eff:{ staff:-2, comp:2 } },
        { label:'认罚整改', desc:'扣款 45 万，写整改报告', eff:{ money:-18, comp:3 } },
        { label:'压下去，别声张', desc:'下次飞检就是它', eff:{ comp:-8, risk:0.3 } }
      ] },
    { id:'volume', tag:'医保', title:'第十一批集采报量',
      text:'省联采办要求 3 天内上报约定采购量。报高了完不成要通报，报低了临床可能断供。',
      who:'药学部 · 老周',
      options:[
        { label:'按去年用量上浮 10%', desc:'稳妥，完成率有保障', eff:{ money:-10, comp:2 } },
        { label:'冲一把，上浮 30%', desc:'结余留用多，但可能积压', eff:{ money:40, comp:-2, risk:0.25 } },
        { label:'保守报量，下浮 10%', desc:'库存压力小，可能被点名', eff:{ comp:-4, money:15 } }
      ] },
    { id:'original', tag:'医保', title:'患者点名要原研药',
      text:'「我吃了十年立普妥，你现在给我换集采的，我不放心。」家属举着手机，屏幕上是某健康博主的视频。',
      who:'心内科 · 门诊',
      options:[
        { label:'耐心解释，坚持集采', desc:'省成本，可能丢一个粉丝', eff:{ money:2, pat:-2, comp:2 } },
        { label:'自费原研，签字知情', desc:'患者满意，药占比上升', eff:{ money:-3, pat:3 } },
        { label:'让患者自己选', desc:'把皮球踢回去', eff:{ pat:1, staff:-1 } }
      ] },
    { id:'drg2', tag:'医保', title:'DRG 2.0 分组方案落地',
      text:'新版分组器上线，部分病组权重下调。医保办测算：心内、骨科、普外收入将受影响。',
      who:'高见 · 医保办',
      options:[
        { label:'组织全员编码培训', desc:'短期花钱，长期少亏', eff:{ money:-40, comp:4, staff:-2 } },
        { label:'招两个编码员', desc:'人力成本，但病案质量上台阶', eff:{ money:-60, comp:5, docs:2 } },
        { label:'先扛一扛', desc:'让科室自己消化', eff:{ money:20, comp:-4, staff:-2 } }
      ] },
    { id:'total', tag:'医保', title:'医保总额预警',
      text:'财务测算：按当前速度，年底将超总额 3200 万。超支部分，医院承担大头。',
      who:'高见 · 医保办',
      options:[
        { label:'压次均费用', desc:'控检查、控耗材，患者可能不满意', eff:{ money:120, pat:-4, comp:2 } },
        { label:'压收治人次', desc:'轻症往下转，CMI 会好看', eff:{ money:80, rep:-3, pat:-2 } },
        { label:'冲量，赌年底调整', desc:'赌医保局追加额度', eff:{ money:200, comp:-6, risk:0.4 } }
      ] },
    { id:'national', tag:'医保', title:'国谈药进院率被点名',
      text:'卫健委通报：我院国谈药配备率全市倒数第三。肿瘤科说，有些药进了目录但进不了医院。',
      who:'药学部 · 老周',
      options:[
        { label:'开药事会，应配尽配', desc:'增加药品品种与库存成本', eff:{ money:-50, rep:3, comp:3 } },
        { label:'双通道处方外配', desc:'不占院内药占比，患者跑腿', eff:{ pat:-3, comp:1 } },
        { label:'拖一拖', desc:'通报而已，又不是处分', eff:{ comp:-5 } }
      ] },

    // ---------------- 医疗 ----------------
    { id:'mass', tag:'医疗', title:'凌晨批量伤员',
      text:'高速连环车祸，120 送来 9 名伤员，其中 2 名重伤。急诊主任在电话里喊：「院长，绿色通道开不开？」',
      who:'急诊科 · 老韩',
      options:[
        { label:'开通绿色通道，先救治', desc:'垫付费用，占用手术间与 ICU', eff:{ money:-60, rep:5, pat:4, staff:-3 } },
        { label:'按流程先缴费', desc:'合规，但可能耽误黄金时间', eff:{ rep:-4, pat:-5, comp:2 } },
        { label:'分流到兄弟医院', desc:'减负，但显得没担当', eff:{ rep:-3, pat:-3, money:20 } }
      ] },
    { id:'bleed', tag:'医疗', title:'术中突发大出血',
      text:'骨科一台脊柱手术，显露时损伤血管，出血 2000ml。主刀是刚独立不久的副主任。',
      who:'手术室 · 巡回护士',
      options:[
        { label:'呼叫上级，启动大量输血', desc:'安全第一，占用血库与人力', eff:{ money:-25, rep:2, staff:-2, comp:3 } },
        { label:'主刀自行处理', desc:'相信他，但风险不小', eff:{ rep:-4, pat:-3, risk:0.3 } },
        { label:'中转开腹/开放', desc:'创伤大，但可控', eff:{ money:-10, pat:-1, comp:1 } }
      ] },
    { id:'cre', tag:'医疗', title:'ICU 检出 3 例耐碳青霉烯肠杆菌',
      text:'院感科连夜上报。三例都在同一病区，怀疑是共用纤支镜清洗不彻底。',
      who:'院感科 · 李医生',
      options:[
        { label:'封控病区，全面消杀', desc:'暂停收治，收入损失', eff:{ money:-80, comp:5, rep:2 } },
        { label:'边查边收，加强监测', desc:'保收入，但可能扩散', eff:{ money:30, comp:-6, risk:0.35 } },
        { label:'只报两例', desc:'你盯着报告，手有点抖', eff:{ comp:-15, risk:0.5 } }
      ] },
    { id:'blood', tag:'医疗', title:'血库告急',
      text:'O 型红细胞只剩 12 单位。明天有 3 台择期手术，其中一台是主动脉夹层。',
      who:'输血科 · 老吴',
      options:[
        { label:'停择期，保急诊', desc:'安全，但患者和外科都不高兴', eff:{ money:-30, staff:-2, comp:3 } },
        { label:'动员互助献血', desc:'组织职工献血，士气可嘉', eff:{ rep:3, staff:-2, pat:2 } },
        { label:'照常手术，赌血站调拨', desc:'赌赢了没事，赌输了是事故', eff:{ risk:0.4, rep:-3 } }
      ] },
    { id:'ctdown', tag:'医疗', title:'CT 机球管故障',
      text:'影像科唯一一台 64 排 CT 停机，工程师说配件要 3 天。急诊卒中绿色通道受影响。',
      who:'影像科 · 老张',
      options:[
        { label:'加钱空运配件', desc:'48 小时恢复，成本高', eff:{ money:-45, comp:2 } },
        { label:'借兄弟医院 CT', desc:'转运患者，流程麻烦', eff:{ money:-15, pat:-4, rep:-1 } },
        { label:'等三天', desc:'急诊和门诊都会堵', eff:{ money:-20, pat:-6, rep:-3 } }
      ] },
    { id:'his', tag:'医疗', title:'HIS 系统宕机',
      text:'上午 9 点，挂号、医嘱、收费全部瘫痪。信息中心说，是存储阵列故障。',
      who:'信息中心 · 小陈',
      options:[
        { label:'启动手工应急流程', desc:'纸质处方， slower but safer', eff:{ money:-20, pat:-3, staff:-2, comp:2 } },
        { label:'限流停诊半天', desc:'少收病人，减少混乱', eff:{ money:-60, pat:-4 } },
        { label:'先重启试试', desc:'祈祷它自己好', eff:{ risk:0.3, pat:-5 } }
      ] },
    { id:'fall', tag:'医疗', title:'住院患者夜间跌倒',
      text:'82 岁患者起夜跌倒，股骨颈骨折。家属情绪激动，说是「你们护士没看住」。',
      who:'护理部 · 孙梅',
      options:[
        { label:'积极沟通，承担治疗', desc:'减免费用，启动不良事件分析', eff:{ money:-25, pat:2, comp:3, staff:-2 } },
        { label:'走医疗责任险', desc:'流程长，家属可能闹', eff:{ money:-10, rep:-2, pat:-3 } },
        { label:'强调患者自身原因', desc:'法理上未必输，舆情上未必赢', eff:{ rep:-4, pat:-5, comp:-2 } }
      ] },
    { id:'reop', tag:'医疗', title:'非计划再手术',
      text:'普外一台胃癌根治术后第 3 天吻合口瘘，二次手术。医务处要求上报不良事件。',
      who:'医务处 · 秦岚',
      options:[
        { label:'如实上报，根因分析', desc:'国考扣分，但制度得分', eff:{ comp:4, rep:-1, staff:-2 } },
        { label:'归为「不可避免并发症」', desc:'少扣分，但经不起查', eff:{ comp:-5, risk:0.2 } },
        { label:'内部处理，不声张', desc:'你知道这是在赌', eff:{ comp:-10, risk:0.4 } }
      ] },
    { id:'critical', tag:'医疗', title:'危急值电话没人接',
      text:'检验科报危急值：血钾 6.8。值班医生电话占线 8 分钟，患者已经出现心律失常。',
      who:'检验科 · 夜班',
      options:[
        { label:'整改危急值闭环流程', desc:'上信息系统，花钱但保命', eff:{ money:-35, comp:5, staff:-1 } },
        { label:'批评当事医生', desc:'简单，但不解决系统问题', eff:{ staff:-3, comp:1 } },
        { label:'先压下去', desc:'患者救回来了，就当没发生', eff:{ comp:-6, risk:0.3 } }
      ] },

    // ---------------- 人力 ----------------
    { id:'poach', tag:'人力', title:'外科主任被民营医院挖角',
      text:'赵铁柱把一份 offer 放在你桌上：年薪翻倍，不用值夜班，手术随便做。他说：「院长，我不是要挟你。」',
      who:'赵铁柱 · 外科',
      options:[
        { label:'加薪 + 给团队', desc:'留住人，但打破薪酬平衡', eff:{ money:-120, staff:-3, rep:3, docs:0 } },
        { label:'放人，提拔副主任', desc:'省钱，四级手术能力短期下滑', eff:{ money:20, staff:2, four:-2.5, risk:0.1 } },
        { label:'打感情牌', desc:'讲情怀，不谈钱', eff:{ staff:-4, rep:-1, risk:0.3 } }
      ] },
    { id:'resident', tag:'人力', title:'规培生集体吐槽值班',
      text:'小林在群里发了一篇《我们不是免费劳动力》，阅读量 10 万+。医务处说，要处理。',
      who:'规培生 · 小林',
      options:[
        { label:'改善值班与补贴', desc:'花钱，但留住年轻人', eff:{ money:-40, staff:5, rep:1 } },
        { label:'找小林谈话', desc:'让他删帖，别扩大', eff:{ staff:-3, rep:-2, risk:0.2 } },
        { label:'公开回应，承诺整改', desc:'姿态好，落实难', eff:{ rep:2, staff:2, comp:1 } }
      ] },
    { id:'burnout', tag:'人力', title:'心内科医生晕倒在导管室',
      text:'连续 36 小时，两台急诊 PCI。人救回来了，他自己躺进了 CCU。',
      who:'护理部 · 孙梅',
      options:[
        { label:'强制轮休，限制连台', desc:'手术量下降，但人重要', eff:{ money:-20, staff:4, four:-1.5 } },
        { label:'发慰问金，口头表扬', desc:'成本低，治标不治本', eff:{ money:-5, staff:1 } },
        { label:'让他休两周，排班照旧', desc:'其他人顶上', eff:{ staff:-3, four:-0.5 } }
      ] },
    { id:'retire', tag:'人力', title:'护士长退休',
      text:'孙梅递了退休申请。她在临床干了 35 年，科里的年轻护士都是她带出来的。',
      who:'护理部 · 孙梅',
      options:[
        { label:'返聘，带教一年', desc:'花钱，但传帮带', eff:{ money:-30, staff:3, nurses:0 } },
        { label:'内部提拔新护士长', desc:'给年轻人机会，磨合期有风险', eff:{ staff:1, risk:0.15 } },
        { label:'外聘', desc:'空降，可能水土不服', eff:{ money:-20, staff:-2 } }
      ] },
    { id:'perf', tag:'人力', title:'绩效分配方案被质疑',
      text:'外科说内科绩效高，内科说外科耗材多，行政说临床不把行政当人。职工群里吵成一锅粥。',
      who:'财务科 · 老钱',
      options:[
        { label:'请第三方做 RBRVS 测算', desc:'专业，但周期长、花钱', eff:{ money:-50, staff:3, comp:2 } },
        { label:'院领导分头做工作', desc:'和稀泥，先稳住', eff:{ staff:1, risk:0.15 } },
        { label:'强推新方案', desc:'效率优先，怨气先压着', eff:{ staff:-5, money:20 } }
      ] },
    { id:'recruit', tag:'人力', title:'秋季招聘会',
      text:'摊位上收了 300 份简历，心内、骨科最热，儿科、急诊、病理无人问津。',
      who:'人事科 · 小周',
      options:[
        { label:'紧缺科室给安家费', desc:'花钱抢人，值得', eff:{ money:-80, docs:6, staff:1 } },
        { label:'统一标准，不搞特殊', desc:'公平，但招不到人', eff:{ docs:3, staff:1 } },
        { label:'扩招规培生补缺口', desc:'便宜，但远水解不了近渴', eff:{ money:-20, docs:2, staff:-1 } }
      ] },
    { id:'title', tag:'人力', title:'职称评审名额之争',
      text:'今年副高名额 8 个，够条件的有 21 个。有人把材料直接送到了你办公室。',
      who:'人事科 · 小周',
      options:[
        { label:'严格按量化评分', desc:'得罪人，但服众', eff:{ staff:2, comp:2 } },
        { label:'向临床一线倾斜', desc:'外科高兴，内科不高兴', eff:{ staff:1, four:1 } },
        { label:'平衡各科，和稀泥', desc:'谁都不得罪，谁都不满意', eff:{ staff:-2 } }
      ] },

    // ---------------- 舆情 ----------------
    { id:'douyin', tag:'舆情', title:'候诊 4 小时，患者发了抖音',
      text:'视频 50 万赞，评论一边倒。画面里，内科候诊区坐满了人，电子屏上写着「当前等待 47 人」。',
      who:'宣传科 · 小杨',
      options:[
        { label:'公开道歉，加开夜间门诊', desc:'花钱，但挽回口碑', eff:{ money:-30, rep:3, pat:4, staff:-2 } },
        { label:'说明情况，强调医生不足', desc:'实话，但容易被当成借口', eff:{ rep:-2, pat:-2 } },
        { label:'冷处理，等热度过去', desc:'互联网没有记忆，但有截图', eff:{ rep:-4, pat:-3, risk:0.2 } }
      ] },
    { id:'redpacket', tag:'舆情', title:'医生收红包被拍',
      text:'短视频里，一个信封塞进白大褂口袋。拍摄者说：「这就是你们的三甲。」',
      who:'纪检 · 老郑',
      options:[
        { label:'立即调查，公开处理', desc:'刀刃向内，短期难看', eff:{ rep:2, comp:5, staff:-3 } },
        { label:'先核实，是不是剪辑', desc:'谨慎，但舆情不等人', eff:{ rep:-2, risk:0.2 } },
        { label:'压下热搜', desc:'花钱公关', eff:{ money:-40, comp:-3, rep:-1 } }
      ] },
    { id:'canteen', tag:'舆情', title:'食堂饭菜上了同城热搜',
      text:'「15 块钱的套餐，两块肉。」配图是冬瓜炒冬瓜。评论里，本院职工点赞最多。',
      who:'后勤 · 老周',
      options:[
        { label:'换承包商，重新招标', desc:'流程长，但治本', eff:{ money:-30, staff:4, rep:2 } },
        { label:'补贴食堂，降价提质', desc:'持续投入', eff:{ money:-20, staff:3, pat:1 } },
        { label:'发个声明，加强管理', desc:'说了等于没说', eff:{ staff:-2, rep:-1 } }
      ] },
    { id:'undercover', tag:'舆情', title:'记者暗访「挂号难」',
      text:'都市报小张打来电话，说想聊聊「专家号为什么一放就没了」。你听出他话里有话。',
      who:'记者 · 小张',
      options:[
        { label:'开放采访，直面问题', desc:'可能上头条，也可能赢尊重', eff:{ rep:2, comp:2, risk:0.2 } },
        { label:'安排宣传科接待', desc:'打太极，拖过去', eff:{ rep:-1 } },
        { label:'找关系撤稿', desc:'这次撤了，下次呢', eff:{ money:-20, comp:-3, risk:0.3 } }
      ] },
    { id:'influencer', tag:'舆情', title:'网红医生想开直播',
      text:'皮肤科小周有 80 万粉丝，想每周直播两场。医务处提醒：互联网诊疗有边界。',
      who:'皮肤科 · 小周',
      options:[
        { label:'支持科普，划定红线', desc:'涨声誉，要管住嘴', eff:{ rep:4, pat:2, comp:-1, staff:2 } },
        { label:'禁止，专心看病', desc:'安全，但人心不服', eff:{ staff:-3, rep:-1 } },
        { label:'让宣传科统一运营', desc:'规范，但没流量', eff:{ rep:1, comp:2, money:-10 } }
      ] },
    { id:'complain', tag:'舆情', title:'一封寄给市长的投诉信',
      text:'患者家属反映：住院 12 天，做了 3 次 CT、2 次 MRI，「是不是过度检查？」',
      who:'院办 · 老周',
      options:[
        { label:'逐项复核，有则改之', desc:'耗时间，但能说清', eff:{ staff:-3, comp:3, pat:2 } },
        { label:'让科室写说明', desc:'走流程', eff:{ comp:1, pat:-1 } },
        { label:'找人打招呼', desc:'压下去', eff:{ comp:-5, money:-15, risk:0.2 } }
      ] },
    { id:'violence', tag:'舆情', title:'急诊发生伤医事件',
      text:'家属因等待时间过长，推搡了分诊护士。保安 3 分钟后到场。护士坐在地上，手在抖。',
      who:'保卫科 · 老陈',
      options:[
        { label:'报警 + 安检升级 + 心理干预', desc:'零容忍，花钱但必要', eff:{ money:-25, staff:4, comp:3, rep:2 } },
        { label:'调解了事', desc:'多一事不如少一事', eff:{ staff:-5, comp:-3, risk:0.25 } },
        { label:'发声明谴责', desc:'表态，但没实质改变', eff:{ rep:1, staff:-1 } }
      ] },

    // ---------------- 政策 ----------------
    { id:'support', tag:'政策', title:'对口支援县医院',
      text:'市卫健委要求派 5 名主治以上医师，去县医院驻点一年。名单要下周报。',
      who:'医务处 · 秦岚',
      options:[
        { label:'按要求派，选骨干', desc:'人手紧张，但考核加分', eff:{ staff:-3, comp:4, rep:3, docs:-5 } },
        { label:'派年轻医生应付', desc:'完成指标，效果打折', eff:{ comp:1, docs:-3 } },
        { label:'申请减免', desc:'理由是「本院人手不足」', eff:{ comp:-4, rep:-2 } }
      ] },
    { id:'costcut', tag:'政策', title:'卫健委要求控费 5%',
      text:'文件写得很清楚：门诊次均费用、住院次均费用增幅不得超过 5%。财务说，按现在的耗材结构，很难。',
      who:'财务科 · 老钱',
      options:[
        { label:'控耗材，推集采', desc:'患者负担降，科室收入降', eff:{ money:60, pat:3, staff:-2, comp:3, collect:1, material:1 } },
        { label:'控检查，减少重复', desc:'检验检查收入下降', eff:{ money:40, pat:2, comp:2 } },
        { label:'调整病种结构', desc:'多收轻症，CMI 下降', eff:{ money:50, cmi:-0.03, comp:1 } }
      ] },
    { id:'bedlimit', tag:'政策', title:'床位规模被要求「零增长」',
      text:'卫健委规划处：到 2027 年，市属医院床位不得新增。可你的床位使用率已经 97%。',
      who:'院办 · 老周',
      options:[
        { label:'挖潜，提高周转', desc:'压平均住院日，得罪科室', eff:{ alos:-0.4, staff:-2, money:30 } },
        { label:'建日间手术中心', desc:'不增床，增效率', eff:{ money:-80, four:1, pat:2, daycase:1 } },
        { label:'先加床，再说', desc:'走廊加床，消防和满意度都危险', eff:{ beds:60, pat:-4, comp:-3 } }
      ] },
    { id:'mutual', tag:'政策', title:'检查检验结果互认',
      text:'市里推行互认，外院 7 天内的 CT、检验结果不得重复检查。影像科测算：收入将下降 8%。',
      who:'影像科 · 老张',
      options:[
        { label:'严格执行，方便患者', desc:'收入降，满意度升', eff:{ money:-40, pat:4, comp:3 } },
        { label:'选择性互认', desc:'挑着认，患者可能投诉', eff:{ money:-15, pat:-1, comp:-2 } },
        { label:'以「病情变化」为由重查', desc:'收入保住了，口碑没了', eff:{ money:10, pat:-4, comp:-3 } }
      ] },
    { id:'threeday', tag:'政策', title:'「一次挂号管三天」',
      text:'市里要求全面推行：同一患者三日内复诊免挂号费。门诊部说，挂号收入会掉一块。',
      who:'门诊部 · 老周',
      options:[
        { label:'全面推行', desc:'患者叫好，收入小降', eff:{ money:-20, pat:4, comp:3 } },
        { label:'仅限普通号', desc:'打折执行', eff:{ money:-8, pat:1, comp:-1 } },
        { label:'暂缓，等细则', desc:'拖字诀', eff:{ comp:-3 } }
      ] },
    { id:'daycase', tag:'政策', title:'日间手术推广指标',
      text:'医保局要求日间手术占择期手术比例达到 15%。眼科、普外有基础，骨科说「我们的病人不行」。',
      who:'医务处 · 秦岚',
      options:[
        { label:'建日间手术中心，统一管理', desc:'投入大，效率高', eff:{ money:-60, four:1.5, pat:2, daycase:1 } },
        { label:'先推眼科、普外', desc:'稳妥，逐步扩', eff:{ four:0.8, money:20, pat:1 } },
        { label:'数字上做做文章', desc:'把住院 24 小时算日间', eff:{ four:0.5, comp:-4, risk:0.2 } }
      ] },
    { id:'internet', tag:'政策', title:'互联网医院牌照',
      text:'市卫健委鼓励线上复诊。信息中心说，系统要改造，医生要排班，药要配送。',
      who:'信息中心 · 小陈',
      options:[
        { label:'申请牌照，建线上门诊', desc:'投入，但打开新场景', eff:{ money:-120, rep:3, pat:3, staff:-1 } },
        { label:'与第三方平台合作', desc:'快，但数据与合规要盯', eff:{ money:-30, rep:2, comp:-1 } },
        { label:'再等等', desc:'别人先试水', eff:{ comp:-1 } }
      ] },
    { id:'salary', tag:'政策', title:'薪酬制度改革试点',
      text:'「两个允许」落地：医疗服务收入扣除成本后，可用于人员奖励。财务说，账上没那么多「结余」。',
      who:'财务科 · 老钱',
      options:[
        { label:'拿出 60% 改善绩效', desc:'士气大涨，现金流吃紧', eff:{ money:-100, staff:8, rep:2 } },
        { label:'拿出 30%，留足发展基金', desc:'平衡', eff:{ money:-50, staff:4 } },
        { label:'先还债', desc:'债主也是人', eff:{ money:-80, staff:-4, comp:2 } }
      ] },
    { id:'review', tag:'政策', title:'三甲复评模拟检查',
      text:'请来的专家看了半天，留下一句话：「病历内涵质量，还差一口气。」',
      who:'医务处 · 秦岚',
      options:[
        { label:'全面整改，逐条销号', desc:'全员加班，但值得', eff:{ staff:-5, comp:6, rep:2 } },
        { label:'重点补病历', desc:'头痛医头', eff:{ comp:2, staff:-2 } },
        { label:'请专家「指导指导」', desc:'你懂的', eff:{ money:-30, comp:-2 } }
      ] },
    { id:'keylab', tag:'政策', title:'国家临床重点专科申报',
      text:'心内、骨科都想报。名额只有一个，材料要 300 页，还要现场答辩。',
      who:'科教处 · 老吴',
      options:[
        { label:'集中资源报心内', desc:'胜算大，骨科不高兴', eff:{ money:-80, rep:4, cmi:0.02, staff:-1 } },
        { label:'两个都报，广撒网', desc:'分散精力', eff:{ money:-100, rep:2 } },
        { label:'今年不报', desc:'保运营', eff:{ staff:2 } }
      ] },
    { id:'nsfc', tag:'政策', title:'国自然申报季',
      text:'科研处统计：今年申报 42 项，去年中标 6 项。中标率 14%，全院都在等结果。',
      who:'科教处 · 老吴',
      options:[
        { label:'设院内培育基金', desc:'花钱，提高中标率', eff:{ money:-60, rep:2, staff:1 } },
        { label:'请专家一对一辅导', desc:'针对性更强', eff:{ money:-30, rep:1 } },
        { label:'顺其自然', desc:'临床都忙不过来', eff:{ staff:1 } }
      ] },
    { id:'alliance', tag:'政策', title:'医联体下转患者',
      text:'社区卫生服务中心说，可以承接康复期患者。但下转意味着本院床位空出来，收入也走了。',
      who:'医务处 · 秦岚',
      options:[
        { label:'建双向转诊通道', desc:'长期看是好事', eff:{ money:-20, rep:3, pat:2, comp:3 } },
        { label:'只转轻症', desc:'保收入', eff:{ money:10, rep:1 } },
        { label:'不转，床位就是收入', desc:'短视但现实', eff:{ money:20, rep:-3, comp:-2 } }
      ] },

    // ---------------- 机遇 ----------------
    { id:'robot', tag:'机遇', title:'达芬奇机器人试用',
      text:'厂商提供三个月试用，之后买断 1800 万，或按台付费。泌尿外科眼睛都亮了。',
      who:'设备科 · 老冯',
      options:[
        { label:'买断', desc:'大投入，四级手术与声誉双升', eff:{ money:-1800, four:2, rep:5, cmi:0.04, robotKit:1 } },
        { label:'按台付费', desc:'灵活，单台成本高', eff:{ money:-60, four:1, rep:2 } },
        { label:'不买', desc:'先把现有设备用好', eff:{ staff:-1 } }
      ] },
    { id:'gcp', tag:'机遇', title:'跨国药企的 GCP 项目',
      text:'一个 III 期肿瘤试验，牵头单位是上海，我们做分中心。合同金额 240 万，扣掉管理费和人力，净得 200 万上下，但要配专职研究护士。',
      who:'GCP 机构 · 老吴',
      options:[
        { label:'接，配专职团队', desc:'收入 + 学术，占用人力', eff:{ money:200, rep:3, nurses:-2, staff:-1 } },
        { label:'接，但不配专职', desc:'省钱，质量风险', eff:{ money:220, comp:-3, risk:0.25 } },
        { label:'不接', desc:'临床太忙', eff:{ staff:1 } }
      ] },
    { id:'expert', tag:'机遇', title:'海外华人专家想回国',
      text:'一位做电生理的教授，在美国待了 15 年，想回来。开价：年薪 150 万 + 实验室 500 万。',
      who:'人事科 · 小周',
      options:[
        { label:'全职引进', desc:'贵，但能点亮一个亚专科', eff:{ money:-650, four:2.5, rep:4, cmi:0.03, docs:3, experts:1, deptLevel:1, dept:'cardio' } },
        { label:'柔性引进，每年 3 个月', desc:'性价比高', eff:{ money:-150, four:1, rep:2 } },
        { label:'婉拒', desc:'养不起', eff:{ staff:0 } }
      ] },
    { id:'donation', tag:'机遇', title:'企业捐赠一台 3.0T MR',
      text:'一家企业想捐设备，条件是冠名「XX 楼」。纪检提醒：捐赠要合规，不能有附加条件。',
      who:'纪检 · 老郑',
      options:[
        { label:'接受捐赠，公开透明', desc:'省一大笔钱', eff:{ money:800, rep:2, comp:1 } },
        { label:'婉拒，避免麻烦', desc:'干净，但可惜', eff:{ comp:1 } },
        { label:'接受，但谈点别的', desc:'你懂的', eff:{ money:900, comp:-6, risk:0.3 } }
      ] },
    { id:'ai', tag:'机遇', title:'AI 辅助诊断系统',
      text:'一款肺结节 AI，敏感度 96%，开价 200 万（三年授权），还要对接 PACS。影像科态度暧昧。',
      who:'影像科 · 老张',
      options:[
        { label:'采购，先试一年', desc:'效率提升，医生要适应', eff:{ money:-80, rep:2, comp:1, staff:-1 } },
        { label:'科研合作，免费试用', desc:'省钱，数据归属要谈', eff:{ rep:1, comp:-1 } },
        { label:'不买', desc:'人眼看也一样', eff:{} }
      ] },

    { id:'internet', tag:'政策', title:'互联网医院牌照批下来了', who:'信息科',
      text:'省卫健委批了互联网医院牌照，要求三个月内上线。信息科算了一笔账：系统 80 万，每年运维 30 万，还要配 3 个专职人员。院长办公会上，没人主动接这个活。',
      options:[
        { label:'全力推，做成线上复诊入口', desc:'投入大，但能抢住慢病患者', eff:{ money:-80, pat:4, rep:3 } },
        { label:'先上线最简版，只做复诊开药', desc:'省钱，但功能单薄', eff:{ money:-30, pat:2 } },
        { label:'拖着，等别的医院先试', desc:'省事，但可能被通报', eff:{ comp:-4, rep:-2 } }
      ] },

    { id:'daysurgery', tag:'政策', title:'日间手术占比考核', who:'医务处',
      text:'市卫健委把日间手术占比纳入年度考核，要求三级医院不低于 20%。医务处摸底：全院现在只有 8%，能做日间手术的术种，一半的科室不愿意做。',
      options:[
        { label:'选 10 个术种强制推行', desc:'见效快，但科室有意见', eff:{ money:30, alos:-0.3, staff:-4, daycase:1 } },
        { label:'给日间手术补贴，引导着做', desc:'花钱买进度', eff:{ money:-40, alos:-0.4, staff:2, daycase:1 } },
        { label:'慢慢来，先做眼科和普外', desc:'稳妥，但进度慢', eff:{ alos:-0.1 } }
      ] },

    { id:'pathway', tag:'医疗', title:'临床路径管理', who:'质控科',
      text:'质控科要推 15 个病种的临床路径，要求入径率 70%。外科主任当场反对：「阑尾炎还有长得不一样的呢。」质控科长说：「不入径，DRG 结算就吃亏。」',
      options:[
        { label:'硬推，入径率与绩效挂钩', desc:'见效，但医生会想办法绕过', eff:{ money:25, comp:4, staff:-5 } },
        { label:'先做 5 个病种试点', desc:'稳，但年底考核难达标', eff:{ money:8, comp:2 } },
        { label:'暂缓，等 DRG 细则明确', desc:'观望，可能错过窗口', eff:{ comp:-3 } }
      ] },

    { id:'singledisease', tag:'医保', title:'单病种付费试点', who:'高见 · 医保办',
      text:'省里选了 8 个病种做单病种付费，阑尾炎、剖宫产、白内障都在里面，超出部分医院自己承担。高主任说，这 8 个病种去年做了 2100 例，平均每例亏 300。',
      options:[
        { label:'优化流程，把成本压到标准以下', desc:'慢工，但能扭亏', eff:{ money:-20, alos:-0.2, comp:3 } },
        { label:'少收，把患者分流到门诊', desc:'止损，但门诊做不了手术', eff:{ money:20, pat:-4 } },
        { label:'照收，用其他病种补', desc:'保量，财务难看', eff:{ money:-35, rep:2 } }
      ] },

    { id:'title4', tag:'政策', title:'职称评审「破四唯」', who:'人事科 · 小周',
      text:'今年起职称评审不再唯论文、唯学历、唯奖项、唯帽子。小周拿来新标准：临床工作量占 60%，但「工作量」怎么算，各科室吵了三天没定下来。',
      options:[
        { label:'按门诊量 + 手术量算', desc:'外科满意，内科有意见', eff:{ staff:3, comp:2 } },
        { label:'按 CMI 加权工作量', desc:'公平，但小科室吃亏', eff:{ staff:-2, cmi:0.01 } },
        { label:'沿用旧标准，加个临床加分项', desc:'谁也不得罪，但没解决问题', eff:{} }
      ] },

    { id:'integrity', tag:'医疗', title:'科研诚信自查', who:'科研处',
      text:'教育部要求所有附属医院开展科研诚信自查，重点查 2019 年以后的论文。科研处统计：全院 5 年发了 240 篇 SCI，其中 37 篇有「图片重复」风险。',
      options:[
        { label:'逐篇核查，问题论文主动撤稿', desc:'痛，但保命', eff:{ money:-8, comp:6, rep:2 } },
        { label:'只查有举报的，其余不动', desc:'省事，风险自留', eff:{ comp:-3 } },
        { label:'请第三方做图片查重', desc:'花钱买安心', eff:{ money:-25, comp:4 } }
      ] },

    { id:'violence', tag:'舆情', title:'伤医事件', who:'保卫科',
      text:'急诊科昨晚发生一起伤医事件：一个醉酒患者家属因为等床太久，把护士推倒，护士头部缝了 5 针。监控拍得清清楚楚。',
      options:[
        { label:'报警，走法律程序', desc:'硬气，但家属会闹', eff:{ rep:3, staff:5, pat:-2 } },
        { label:'内部调解，赔钱了事', desc:'快，但员工心寒', eff:{ money:-8, staff:-6, rep:-2 } },
        { label:'先安抚员工，暂不报警', desc:'中庸', eff:{ staff:-2, rep:-1 } }
      ] },

    { id:'rumor', tag:'舆情', title:'舆情反转', who:'宣传科',
      text:'上周那条「医生收红包」的视频，完整监控调出来了：患者家属硬塞，医生追到电梯口退回。宣传科想发通稿，法务提醒：「发出去，就是承认我们一直在被骂。」',
      options:[
        { label:'发完整监控，正面回应', desc:'舆论反转，但会激怒首发者', eff:{ rep:6, pat:3 } },
        { label:'不发，清者自清', desc:'省事，但谣言继续传', eff:{ rep:-3 } },
        { label:'私下联系首发者，让他删帖', desc:'快，但可能被截图', eff:{ rep:-1, comp:-2 } }
      ] },

    { id:'kickback', tag:'人力', title:'设备采购的「回扣」', who:'纪委',
      text:'纪委收到匿名举报：影像科去年采购的一台 CT，供应商给科室主任返了 8 个点。主任说那是「学术赞助」，有发票。',
      options:[
        { label:'移交纪委，配合调查', desc:'合规，但科室会停摆', eff:{ comp:6, rep:-4, staff:-3 } },
        { label:'内部谈话，退钱不追究', desc:'软处理，隐患留着', eff:{ comp:-2, staff:2 } },
        { label:'压下去，先保业务', desc:'省事，一旦被查就是窝案', eff:{ comp:-8, rep:-3 } }
      ] },

    { id:'stent', tag:'医保', title:'高值耗材集采落地', who:'采购办',
      text:'国家高值耗材集采结果出来了：冠脉支架从 1.3 万降到 700 元。采购办提醒：供应商可能会在配套耗材上找补回来，球囊、导丝的价格要盯着。',
      options:[
        { label:'全面执行，同步压配套耗材价', desc:'彻底，但供应商会抵触', eff:{ money:45, comp:4, pat:4, material:1 } },
        { label:'只换支架，配套照旧', desc:'打折扣，省一半', eff:{ money:20, comp:-2 } },
        { label:'暂缓，等省里统一部署', desc:'慢，但不出头', eff:{ money:5 } }
      ] },

    { id:'multipractice', tag:'人力', title:'多点执业备案', who:'人事科 · 小周',
      text:'有 6 个副主任医师申请多点执业备案，都想去私立诊所坐诊，一周两次。按规定医院不得阻拦，但科主任说：「他们走了，门诊谁看？」',
      options:[
        { label:'全部放行，按规矩来', desc:'合规，但门诊排班会紧张', eff:{ staff:4, comp:3, pat:-2 } },
        { label:'要求错峰，不影响本院门诊', desc:'折中', eff:{ staff:1 } },
        { label:'卡着不批，说人手不足', desc:'违规，但能留住人', eff:{ staff:-5, comp:-4 } }
      ] },

    { id:'staffing', tag:'政策', title:'编制改革', who:'人事科',
      text:'市里推公立医院编制备案制，新进人员不再入编，同工同酬但要签合同。人事科摸底：现有 1800 人里，有 400 个是「编外」，这批人最容易走。',
      options:[
        { label:'先给编外人员涨薪，稳住', desc:'花钱买稳定', eff:{ money:-50, staff:6 } },
        { label:'按改革方案走，逐步过渡', desc:'合规，但会有波动', eff:{ staff:-4, comp:4 } },
        { label:'拖，等别的医院先动', desc:'观望', eff:{ staff:-2, comp:-2 } }
      ] },

    { id:'annual', tag:'政策', title:'年薪制试点', who:'财务科 · 老吴',
      text:'市里选 3 家医院试点院长年薪制，你的年薪从「基本工资 + 绩效」变成固定 80 万，不再与医院结余挂钩。老吴说：「好事还是坏事，看你怎么想。」',
      options:[
        { label:'接受，图个安稳', desc:'收入固定，但没冲劲', eff:{ money:30, staff:-2 } },
        { label:'拒绝，保留绩效挂钩', desc:'有冲劲，但风险自担', eff:{ money:-10, staff:2 } },
        { label:'争取「年薪 + 任期激励」', desc:'两头都想占', eff:{ money:15, comp:-2 } }
      ] },

    { id:'lowstd', tag:'医保', title:'低标入院被大数据抓了', who:'高见 · 医保办',
      text:'医保智能监管系统推来一批疑点：全院有 47 例「低标入院」，住院指征不充分，集中在康复科和中医科。系统还标了 12 例「分解住院」。',
      options:[
        { label:'逐例复核，能解释的解释', desc:'耗人力，但能救回一半', eff:{ staff:-3, comp:4 } },
        { label:'认罚，扣款了事', desc:'快，但钱白花', eff:{ money:-42, comp:3 } },
        { label:'申诉，说系统误判', desc:'可能赢，也可能加重处罚', eff:{ money:-10, comp:-2 } }
      ] },

    { id:'fakebed', tag:'医保', title:'挂床住院', who:'护理部',
      text:'夜间查房发现，康复科有 6 张床的病人不在院，但费用照记。护士长解释：「都是老病号，白天来做治疗，晚上回家住。」',
      options:[
        { label:'立即整改，清退挂床病人', desc:'合规，但会流失病人', eff:{ money:-15, comp:5, pat:-4 } },
        { label:'转为日间诊疗，重新计费', desc:'两全，但要改流程', eff:{ money:-8, comp:3 } },
        { label:'睁一只眼闭一只眼', desc:'省事，医保飞检必查', eff:{ comp:-6, money:10 } }
      ] },

    { id:'overtreat', tag:'舆情', title:'过度医疗的举报', who:'医务处',
      text:'一个心梗患者家属举报，说医生「放了 3 个支架，其中一个根本不需要」。医务处调了手术记录：第三个支架是为处理夹层，有指征，但知情同意书上没写清楚。',
      options:[
        { label:'公开病历和手术录像', desc:'敢晒，但暴露沟通缺陷', eff:{ rep:3, comp:-2, pat:2 } },
        { label:'私下和解，补偿家属', desc:'快，但等于默认有错', eff:{ money:-20, rep:-3 } },
        { label:'走医疗事故鉴定', desc:'慢，但能厘清责任', eff:{ money:-10, comp:3 } }
      ] },

    { id:'malpractice', tag:'医疗', title:'医疗事故鉴定', who:'医务处',
      text:'一个术后感染的患者申请了医疗事故鉴定。术前谈话记录完整，但病程记录里有一次「补记」，时间对不上。医务处说，这次八成要担责。',
      options:[
        { label:'主动协商赔偿，庭外和解', desc:'快，但赔得多', eff:{ money:-35, rep:-2 } },
        { label:'走鉴定，据理力争', desc:'可能少赔，也可能更糟', eff:{ money:-15, rep:-4 } },
        { label:'内部追责，先处理责任人', desc:'对内严，对外仍需赔', eff:{ money:-30, staff:-5, comp:2 } }
      ] },

    { id:'eldercare', tag:'政策', title:'医养结合：养老院要绿色通道', who:'医务处',
      text:'城西一家 200 张床的养老院来谈合作：希望签医养结合协议，老人急症直接转你院，医院每季度派医生巡诊一次。对方愿意每年付 30 万「技术支持费」，但要求急诊优先接、住院优先收。',
      options:[
        { label:'签约，限定每季度 30 个转诊名额', desc:'拿钱，但不至于压垮急诊', eff:{ money:15, pat:3, staff:-2 } },
        { label:'全签，37.5 万全拿', desc:'钱多，但急诊和床位会被占', eff:{ money:30, pat:5, staff:-4, alos:0.1 } },
        { label:'不签，急诊已经够忙', desc:'省事，但养老院会找别家', eff:{ rep:-2 } }
      ] },
    { id:'drg2', tag:'医保', title:'DRG 2.0 分组器上线', who:'高见 · 医保办',
      text:'省医保局通知，下个月起执行 DRG 2.0 细分组方案。高主任把测算表拍在你桌上：心内有 7 个病组、骨科有 5 个病组，权重被下调了 0.15 到 0.4 不等。同一个病人，同样的治疗，下个月开始，医保给的钱变少了。',
      options:[
        { label:'请第三方做病案编码培训', desc:'50 万，但能把一部分病例编进高权重组', eff:{ money:-20, comp:4, cmi:0.02 } },
        { label:'组织科室逐条申诉', desc:'耗人力，成功率三成', eff:{ staff:-4, comp:2 } },
        { label:'先观望，看别的医院怎么动', desc:'省事，但年底结算会很难看', eff:{ money:-60, comp:-3 } }
      ] },

    { id:'collectrenew', tag:'医保', title:'集采续约，原中选企业断供', who:'药学部 · 老周',
      text:'第十一批集采续约，原中选的那家企业因为成本上涨退出了。备选企业的报价比原来高 40%。老周说，断供的品种里有三个是心内的常用药，临床已经有人在问了。',
      options:[
        { label:'接受涨价，先保供应', desc:'患者不断药，但药占比回升', eff:{ money:-35, pat:3 } },
        { label:'换同类品种，重新做目录', desc:'省钱，但医生要重新熟悉', eff:{ money:-8, staff:-5, comp:2 } },
        { label:'限量供应，优先急危重症', desc:'保住基本盘，门诊会抱怨', eff:{ pat:-6, money:-15 } }
      ] },

    { id:'negotiated', tag:'医保', title:'国谈药进院，患者等着用', who:'药学部 · 老周',
      text:'今年国谈的一个罕见病用药，价格降了 62%。一个 8 岁患儿的家长拿着处方在门诊等了三天，问能不能进院。进院要过药事会，最快下个季度。',
      options:[
        { label:'走临时采购，先给这个孩子用', desc:'快，但流程不合规', eff:{ money:-12, comp:-3, pat:8, rep:3 } },
        { label:'按流程走药事会', desc:'合规，但要等三个月', eff:{ pat:-2, comp:3 } },
        { label:'建议去上级医院', desc:'现实，但家属会记住', eff:{ rep:-3, pat:-5 } }
      ] },

    { id:'flyback', tag:'医保', title:'医保飞检「回头看」', who:'高见 · 医保办',
      text:'上次飞检整改的 37 份病历，省局要抽查其中 10 份。高主任说，有 3 份当时是「说明情况」过关的，如果这次被抽到，性质就不一样了。',
      options:[
        { label:'主动补充材料，重新自查', desc:'75 万，但能把风险压下去', eff:{ money:-30, comp:6, staff:-3 } },
        { label:'赌抽查概率', desc:'七成抽不到', eff:{ money:-55, comp:-8 } },
        { label:'找省局熟人打听', desc:'你想起纪委上周刚发的通知', eff:{ comp:-12, money:-40, rep:-2 } }
      ] },

    { id:'drgloss', tag:'医保', title:'DRG 亏损病组', who:'财务科 · 老吴',
      text:'老吴拉了一张表：全院有 8 个病组，收治一例亏一例，最狠的「重症肺炎合并多器官衰竭」每例赔 8000。这 8 个组去年收了 1200 例，净亏 760 万。',
      options:[
        { label:'停收这 8 个病组，转出去', desc:'止损，但会掉声誉和 CMI', eff:{ money:45, cmi:-0.05, rep:-4, pat:-5 } },
        { label:'优化临床路径，压平均住院日', desc:'慢，但能扭亏', eff:{ money:-15, alos:-0.3, comp:2 } },
        { label:'照收，用其他病组的结余补', desc:'维持功能定位，但财务压力大', eff:{ money:-30, cmi:0.02, rep:2 } }
      ] },

    { id:'coderquit', tag:'人力', title:'编码员集体辞职', who:'人事科 · 小周',
      text:'病案室 5 个编码员，这个月走了 3 个，都去了隔壁新开的民营医院，工资翻倍。剩下的 2 个人要编全院 1.2 万份出院病历。',
      options:[
        { label:'加薪 40% 留人，紧急招聘', desc:'贵，但病案不能停', eff:{ money:-25, staff:4 } },
        { label:'编码外包给第三方公司', desc:'便宜，但病历数据要出医院', eff:{ money:-10, comp:-3 } },
        { label:'让临床医生自己编', desc:'省钱，但医生会骂人，且编码质量差', eff:{ staff:-8, cmi:-0.03, comp:-2 } }
      ] },

    { id:'feidao', tag:'人力', title:'主任的「飞刀」被举报', who:'医务处',
      text:'骨科副主任周末去县医院做手术，一台 8000 块的「飞刀费」，被同行举报了。卫健委要求医院说明情况。他自己承认了，说孩子要出国，缺钱。',
      options:[
        { label:'保他，医院出面协调', desc:'内部处理，但会传出去', eff:{ money:-15, staff:4, comp:-4 } },
        { label:'按规定处理，停诊三个月', desc:'合规，但骨干会心寒', eff:{ staff:-6, comp:5 } },
        { label:'让他自己辞职', desc:'快刀，但科室少一个能开四级手术的人', eff:{ docs:-1, four:-0.3, staff:-4 } }
      ] },

    { id:'retract', tag:'医疗', title:'论文被撤稿', who:'科研处',
      text:'心内去年发的一篇 SCI，期刊通知撤稿，理由是图片重复。第一作者是科里的博士，他说是「误用」。这篇论文挂在三个人的职称材料里。',
      options:[
        { label:'内部调查，主动向期刊说明', desc:'慢，但保住医院信誉', eff:{ comp:5, rep:2 } },
        { label:'压下去，冷处理', desc:'省事，但一旦被扒出来就是大新闻', eff:{ comp:-4, rep:-3 } },
        { label:'通报批评，取消评优资格', desc:'震动大，但立规矩', eff:{ staff:-5, comp:6 } }
      ] },

    { id:'hai', tag:'医疗', title:'ICU 院感暴发', who:'院感科',
      text:'ICU 一周内检出 3 例耐碳青霉烯鲍曼不动杆菌，都用了中心静脉导管。院感科怀疑是导管相关血流感染，要求封闭 ICU 做终末消毒。',
      options:[
        { label:'停收 48 小时，全面消杀', desc:'安全，但急诊会压床', eff:{ money:-30, comp:8, pat:-3 } },
        { label:'边收边查，加强手卫生', desc:'保运转，风险自担', eff:{ money:-10, comp:-5, pat:-4 } },
        { label:'上报疾控，请专家会诊', desc:'规范，但会被挂牌督办', eff:{ money:-20, comp:6, rep:-3 } }
      ] },

    { id:'live', tag:'舆情', title:'患者家属在门诊大厅直播', who:'宣传科',
      text:'一个家属举着手机在门诊大厅直播，说「这家医院做个 CT 收三次费」，在线 2000 多人。保安想上去拦，被弹幕骂「心虚」。',
      options:[
        { label:'请到办公室，当面核对收费明细', desc:'如果能说清，就是一次正面公关', eff:{ rep:3, pat:2 } },
        { label:'报警，说影响秩序', desc:'快，但会被剪成「医院报警抓患者」', eff:{ rep:-5, pat:-6 } },
        { label:'现场公开解释，让围观者听', desc:'敢赌，赢了加分', eff:{ rep:5, pat:4 } }
      ] }
  ];

  /* 固定政策事件：按周触发 */
  const POLICIES = [
    { week:6, id:'p_drg', title:'DRG 2.0 全面切换', text:'新的分组方案正式执行，医保办连夜升级分组器。部分科室的收入结构要变。', eff:{ comp:-1, money:-20 } },
    { week:12, id:'p_fly', title:'医保飞检进驻', text:'市医保局飞行检查组进驻，预计停留 5 个工作日。', eff:{} },
    { week:18, id:'p_price', title:'医疗服务价格调整', text:'技术劳务类项目价格上调，检查检验类下调。', eff:{ money:40, pat:-1 } },
    { week:26, id:'p_union', title:'紧密型城市医疗集团挂牌', text:'医院牵头组建医疗集团，基层转诊量上升，但专家要下沉。', eff:{ rep:3, docs:-3, money:20 } },
    { week:34, id:'p_review', title:'三甲复评倒计时 12 个月', text:'全院动员大会。从今天起，每一份病历都算数。', eff:{ staff:-2, comp:2 } },
    { week:44, id:'p_salary', title:'公立医院薪酬改革', text:'「两个允许」正式落地，绩效总量可以突破。', eff:{ staff:3 } },
    { week:52, id:'p_annual', title:'年度国考放榜', text:'一年一度的成绩单。', eff:{} }
  ];

  const ACHIEVEMENTS = [
    // —— 里程碑 ——
    { id:'first_case', name:'第一例', desc:'完成第一例重点病例决策' },
    { id:'week_52', name:'一年', desc:'经营满 52 周' },
    { id:'week_104', name:'两年', desc:'经营满 104 周' },
    { id:'week_156', name:'三年', desc:'完成三年任期' },

    // —— 指标 ——
    { id:'four_15', name:'四级手术破 15%', desc:'四级手术占比达到 15%' },
    { id:'four_20', name:'四级手术破 20%', desc:'四级手术占比达到 20%' },
    { id:'ddd_40', name:'DDDs 达标', desc:'抗菌药物使用强度降到 40 以下' },
    { id:'ddd_35', name:'DDDs 优秀', desc:'抗菌药物使用强度降到 35 以下' },
    { id:'margin_0', name:'扭亏为盈', desc:'医疗盈余率首次转正' },
    { id:'rep_80', name:'口碑', desc:'声誉达到 80' },
    { id:'staff_75', name:'人心', desc:'员工满意度达到 75' },
    { id:'pat_90', name:'患者满意', desc:'患者满意度达到 90' },
    { id:'comp_90', name:'合规标杆', desc:'合规度达到 90' },
    { id:'fly_pass', name:'飞检零问题', desc:'一次飞检中零扣款' },

    // —— 段位 ——
    { id:'grade_b', name:'国考 B', desc:'国考段位升到 B' },
    { id:'grade_a', name:'国考 A', desc:'国考段位升到 A' },
    { id:'grade_aplus', name:'国考 A++', desc:'国考段位升到 A++' },

    // —— 建筑与技术 ——
    { id:'research', name:'科研楼', desc:'建成科研教学楼' },
    { id:'maternal', name:'妇儿中心', desc:'建成妇儿中心' },
    { id:'robot', name:'机器人', desc:'引进手术机器人' },
    { id:'robot_surgery', name:'机器人首刀', desc:'完成首例机器人辅助手术' },
    { id:'all_buildings', name:'六楼齐备', desc:'六座新建楼全部建成' },

    // —— 系统 ——
    { id:'group3', name:'深度托管', desc:'医疗集团开到深度托管' },
    { id:'specialty_5', name:'专科成群', desc:'建成 5 个重点专科' },
    { id:'research_100', name:'科研满分', desc:'科研分达到 100' },
    { id:'money_5000', name:'家底厚了', desc:'资金达到 5000 万' },
    { id:'zero_debt', name:'无债一身轻', desc:'还清全部债务' },

    // —— 负面 ——
    { id:'fire', name:'裁员', desc:'第一次解雇员工' },
    { id:'salary_down', name:'降薪', desc:'下调绩效总量' },
    { id:'bankrupt', name:'资不抵债', desc:'资金跌破 -2000 万' },
    { id:'insurance_fail', name:'协议中止', desc:'医保服务协议被解除' },
    { id:'rep_20', name:'门可罗雀', desc:'声誉跌破 25' },
    { id:'docs_150', name:'人去楼空', desc:'医生少于 150 人' },

    // —— 结局导向 ——
    { id:'end_rich', name:'财大气粗', desc:'资金攒到 20000 万' },
    { id:'end_empire', name:'医疗城', desc:'六座新建楼全部建成' },
    { id:'end_academic', name:'学术高地', desc:'科研满分 + 5 个重点专科' },
    { id:'end_beloved', name:'百姓医院', desc:'声誉 85 且患者满意度 90' },
    { id:'end_employer', name:'最佳雇主', desc:'员工满意度达到 90' },
    { id:'end_hub', name:'区域医疗中心', desc:'集团 2 档以上 + 资金 10000 + 2 座新建楼' },
    { id:'end_iron', name:'铁腕院长', desc:'累计裁员 100 人' }
  ];

  const QUOTES = [
    ['小林','老师，这个病人百度说自己是罕见病。'],
    ['沈国栋','百度还说我能活到 120 呢。'],
    ['赵铁柱','今天八台，明天八台。'],
    ['小林','主任，后天呢？'],
    ['赵铁柱','后天我门诊。'],
    ['高见','这个 DRG 组超支 6000。按道理该医生出，按文件该医院出，按实际……还是医院出。'],
    ['王德发','上次那个药挺好，这次怎么换了？'],
    ['医生','集采了，便宜。'],
    ['王德发','便宜没好货。'],
    ['医生','那您上次那个是原研，自费。'],
    ['王德发','……还是集采的吧。'],
    ['孙梅','夜班费涨了 20。'],
    ['护士','够买一杯奶茶。'],
    ['孙梅','大杯。'],
    ['周德海','消防通道不能堆东西。'],
    ['后勤','那是待报废的呼吸机。'],
    ['周德海','那就更得堆了，值钱。'],
    ['老陈','你们这个病历，主诉写了 300 字。'],
    ['秦岚','那是患者自己写的。'],
    ['老陈','那更不能这么写。'],
    ['小林','院长，我算了算，我每小时的值班费，比医院停车费还低。'],
    ['高见','建议你把车停外面。'],
    ['沈国栋','这个病人，我查房查了四十分钟。'],
    ['小林','主任，您讲了三十五分钟的文献。'],
    ['沈国栋','那五分钟是精华。'],
    ['赵铁柱','这台手术，我很有把握。'],
    ['麻醉','主任，您上次也这么说。'],
    ['赵铁柱','上次那不是成功了嘛。'],
    ['麻醉','病人醒了。'],
    ['赵铁柱','你看。']
  ];

  // 事件效果放大：让事件在 1500 万/周的体量里有分量
  EVENTS.forEach(e => {
    (e.options || []).forEach(o => {
      const f = o.eff;
      if (!f) return;
      if (f.money && Math.abs(f.money) <= 120) f.money = Math.round(f.money * 2.5);
      if (f.staff) f.staff = Math.round(f.staff * 1.8);
      if (f.pat) f.pat = Math.round(f.pat * 1.8);
      if (f.comp) f.comp = Math.round(f.comp * 1.5);
      if (f.rep) f.rep = Math.round(f.rep * 1.5);
    });
  });

  /* 科研项目 */
  const RESEARCH = [
    { id: 'nsfc', name: '国家自然科学基金', desc: '青年/面上项目，8 周评审，中标率约三成', cost: 60, weeks: 8, p: 0.32, win: 15, lose: 3, money: 0 },
    { id: 'gcp', name: 'GCP 临床试验', desc: '承接药企 III 期项目，12 周，稳定产出', cost: 40, weeks: 12, p: 1, win: 10, lose: 10, money: 120 },
    { id: 'paper', name: 'SCI 论文', desc: '4 周写作投稿，产出稳定但分值低', cost: 20, weeks: 4, p: 0.8, win: 6, lose: 2, money: 0 }
  ];

  /* 紧密型城市医疗集团：资源输出档位 */
  const GROUP = [
    { tier: 0, name: '各自为战', flow: 0, out: 0, staff: 0, desc: '不向成员单位输出资源，井水不犯河水' },
    { tier: 1, name: '轻度帮扶', flow: 0.04, out: 0.015, staff: -1, desc: '每周坐诊 1 天' },
    { tier: 2, name: '中度共建', flow: 0.08, out: 0.03, staff: -2, desc: '共建 2 个专科' },
    { tier: 3, name: '深度托管', flow: 0.12, out: 0.045, staff: -3, desc: '托管 1 家分院' }
  ];

  /* 重点专科 */
  const SPECIALTY = [
    { id: 'city', name: '市级重点专科', score: 52, cost: 120, rev: 0.10, rep: 2 },
    { id: 'province', name: '省级重点专科', score: 68, cost: 350, rev: 0.15, rep: 4 },
    { id: 'national', name: '国家临床重点专科', score: 82, cost: 800, rev: 0.20, rep: 6 }
  ];

  // 新事件的正面效果打七折，避免后期赚钱过易
  EVENTS.slice(47).forEach(e => {
    e.options.forEach(o => {
      if (!o.eff) return;
      ['money', 'rep', 'pat', 'staff', 'comp', 'four', 'cmi'].forEach(k => {
        if (typeof o.eff[k] === 'number' && o.eff[k] > 0) o.eff[k] = Math.round(o.eff[k] * 0.5 * 10) / 10;
      });
    });
  });


  /* 特殊结局：满足条件时优先于段位结局 */
  const ENDINGS = [
    { id:'rich', title:'财大气粗',
      cond: s => s.money >= 20000,
      text: s => '三年的账本最后一次合上：账上躺着 ' + Math.round(s.money).toLocaleString('zh-CN') + ' 万。\n\n你走的时候，财务科老吴追出来问：「院长，这钱留着还是花掉？」\n\n你说：「留着，让下一任也睡个安稳觉。」\n\n后来听说，新院长上任第一件事就是把这笔钱划进了基建账户。' },

    { id:'empire', title:'医疗城',
      cond: s => ['research', 'maternal', 'cancer', 'rehab', 'international', 'robot'].every(k => s.buildings[k]),
      text: '三年，六栋楼。妇儿中心、肿瘤中心、康复中心、科研楼、国际部、数智手术中心，一栋接一栋从图纸上立起来。\n\n剪彩那天，市领导说了句「这是我市医疗的一张名片」。\n\n你站在人群后面，想起第一年为了批一块地跑的那 17 趟。' },

    { id:'academic', title:'学术高地',
      cond: s => (((s.research && s.research.score) || 0) >= 100) && Object.keys(s.spec || {}).length >= 5,
      text: '你走的时候，医院有 5 个省市级重点专科，科研分满分。\n\n心内那个博士的论文曾经被撤稿，后来他重新做了实验，发在了更好的期刊上——新论文的致谢第一行，写给了这家医院。\n\n院里没人知道该怎么评价这件事。你也没说。' },

    { id:'beloved', title:'百姓医院',
      cond: s => s.rep >= 85 && s.patSat >= 90,
      text: '三年里，医院没做过一次广告。口碑是门诊大厅里排队的人一个传一个传出来的。\n\n你走那天，门口卖煎饼的大姐问：「院长，听说你不干了？」\n\n你说：「是啊。」\n\n她说：「那以后看病找谁？」' },

    { id:'employer', title:'最佳雇主',
      cond: s => s.staffSat >= 90,
      text: s => '员工满意度 ' + Math.round(s.staffSat) + '，是这家医院建院以来最高的。\n\n食堂换了承包商，夜班费涨了 30%，停车位重新划了线。都不是大事，但都是大家念叨了好几年的事。\n\n你走的时候，护士长塞给你一袋橘子。' },

    { id:'hub', title:'区域医疗中心',
      cond: s => s.group && s.group.tier >= 2 && s.money >= 10000 && ['research','maternal','cancer','rehab','international','robot'].filter(k => s.buildings && s.buildings[k]).length >= 2,
      text: s => '集团组建第三年，' + (((s.group && s.group.tier) || 0) >= 3 ? '深度托管' : '中度共建') + '覆盖了 ' + (8 + ((s.group && s.group.tier) || 0) * 2) + ' 家基层机构。\n\n区里的老百姓不用再往市里跑了——这是你当初签协议时没敢想的事。\n\n签约仪式上，你被安排坐在第三排。' },

    { id:'iron', title:'铁腕院长',
      cond: s => (s.stats.fired || 0) >= 100,
      text: '三年，你裁掉了一百多人。\n\n医院的账是平了，但走廊里遇见你，很多人会绕开走。\n\n离任审计那天，人事科递上来一摞材料，最上面那份是劳动仲裁。' }
  ];

  // 设备系统（V2）
  const EQUIPMENT = [
    { id:'ct', name:'64 排 CT', cost:500, dept:'imaging', bonus:0.15, upkeep:25, desc:'影像科产出 +15%' },
    { id:'mri', name:'3.0T MRI', cost:1500, dept:'imaging', bonus:0.25, upkeep:75, desc:'影像科产出 +25%' },
    { id:'dsa', name:'DSA 血管造影', cost:1200, dept:'cardio', bonus:0.2, upkeep:60, desc:'心内产出 +20%' },
    { id:'linac', name:'直线加速器', cost:3000, dept:'onco', bonus:0.25, upkeep:150, desc:'肿瘤科产出 +25%' }
  ];
  // 人才抽卡：领军专家（占专家池名额，给加成）
  const TALENTS = [
    { tier:'academician', name:'院士', cost:800, weight:4, slots:4, research:15, cmi:0.03, deptUp:1, desc:'国家级领军人才，带团队、带项目' },
    { tier:'jieqing', name:'杰青', cost:400, weight:14, slots:3, research:10, cmi:0.02, deptUp:0, desc:'国家杰出青年基金获得者' },
    { tier:'changjiang', name:'长江学者', cost:220, weight:26, slots:2, research:6, cmi:0.01, deptUp:0, desc:'教育部特聘教授' },
    { tier:'youqing', name:'优青', cost:100, weight:46, slots:1, research:3, cmi:0, deptUp:0, desc:'国家优秀青年基金获得者' },
    { tier:'none', name:'没有合适的', cost:0, weight:10, slots:0, research:0, cmi:0, deptUp:0, desc:'这轮没有遇到合适的人选' }
  ];
  global.HK_CONTENT = { EVENTS, POLICIES, ACHIEVEMENTS, QUOTES, RESEARCH, GROUP, SPECIALTY, ENDINGS, TALENTS, EQUIPMENT };
})(typeof window !== 'undefined' ? window : globalThis);
