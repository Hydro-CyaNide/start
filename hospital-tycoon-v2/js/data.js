/* =========================================================
   仁心与 KPI — 数据层
   所有科室 / 建筑 / 病例 / 事件 / 政策 / 成就
   ========================================================= */
(function (global) {
  'use strict';

  const DEPTS = [
    // ---------- 内科 ----------
    { id:'cardio', name:'心血管内科', cat:'内科', abbr:'心内', beds:86, docs:28, nurses:52, cmi:1.12, alos:7.2, op:480, out:70, rev:110, four:0.34,
      tech:['CCU','冠脉造影','PCI'], next:'电生理与射频消融', color:'#E05A5A' },
    { id:'resp', name:'呼吸与危重症医学科', cat:'内科', abbr:'呼吸', beds:72, docs:22, nurses:44, cmi:1.05, alos:8.1, op:520, out:64, rev:75, four:0.16,
      tech:['肺功能','支气管镜','RICU'], next:'EBUS-TBNA', color:'#4A9BD6' },
    { id:'gastro', name:'消化内科', cat:'内科', abbr:'消化', beds:60, docs:20, nurses:36, cmi:1.02, alos:6.8, op:410, out:56, rev:65, four:0.22,
      tech:['胃肠镜','ERCP','EUS'], next:'ESD 内镜黏膜下剥离', color:'#D99A3C' },
    { id:'neuro', name:'神经内科', cat:'内科', abbr:'神内', beds:78, docs:24, nurses:46, cmi:1.08, alos:9.2, op:390, out:62, rev:80, four:0.18,
      tech:['卒中单元','静脉溶栓','DSA'], next:'机械取栓', color:'#8B6FD1' },
    { id:'endo', name:'内分泌科', cat:'内科', abbr:'内分泌', beds:42, docs:14, nurses:24, cmi:0.88, alos:7.4, op:360, out:38, rev:40, four:0.02,
      tech:['糖化血红蛋白','胰岛素泵','糖尿病足'], next:'垂体瘤 MDT', color:'#C77FA8' },
    { id:'nephro', name:'肾内科', cat:'内科', abbr:'肾内', beds:46, docs:14, nurses:30, cmi:1.06, alos:10.5, op:280, out:40, rev:45, four:0.08,
      tech:['血液透析','腹膜透析','肾穿刺'], next:'CRRT 联合治疗', color:'#5FAFA0' },
    { id:'hema', name:'血液科', cat:'内科', abbr:'血液', beds:38, docs:12, nurses:26, cmi:1.35, alos:11.8, op:180, out:32, rev:40, four:0.05,
      tech:['化疗','层流病房','骨髓形态'], next:'自体造血干细胞移植', color:'#B45A7A' },
    { id:'rheuma', name:'风湿免疫科', cat:'内科', abbr:'风湿', beds:26, docs:9, nurses:14, cmi:0.96, alos:7.9, op:240, out:20, rev:25, four:0.01,
      tech:['自身抗体','生物制剂'], next:'关节超声评估', color:'#7E9BC4' },
    { id:'infect', name:'感染性疾病科', cat:'内科', abbr:'感染', beds:32, docs:10, nurses:20, cmi:1.10, alos:9.0, op:190, out:24, rev:30, four:0.01,
      tech:['发热门诊','负压病房','病原宏基因组'], next:'耐药菌联合药敏', color:'#C9A227' },
    { id:'geri', name:'老年医学科', cat:'内科', abbr:'老年', beds:36, docs:11, nurses:22, cmi:0.92, alos:12.4, op:210, out:22, rev:25, four:0.01,
      tech:['综合评估','多重用药管理'], next:'老年综合征 MDT', color:'#9AA86B' },
    { id:'onco', name:'肿瘤内科', cat:'内科', abbr:'肿瘤', beds:54, docs:18, nurses:34, cmi:1.28, alos:6.2, op:320, out:52, rev:70, four:0.03,
      tech:['化疗','靶向','免疫治疗'], next:'日间化疗中心', color:'#6B7FD1' },
    { id:'psych', name:'精神心理科', cat:'内科', abbr:'心理', beds:20, docs:8, nurses:14, cmi:0.85, alos:14.0, op:180, out:10, rev:18, four:0.00,
      tech:['心理测评','无抽搐电休克'], next:'青少年情绪障碍门诊', color:'#9C8AC4' },
    { id:'derm', name:'皮肤科', cat:'内科', abbr:'皮肤', beds:12, docs:10, nurses:8, cmi:0.72, alos:6.0, op:300, out:14, rev:15, four:0.02,
      tech:['皮肤镜','光疗'], next:'皮肤病理', color:'#D68A6A' },
    { id:'tcm', name:'中医科', cat:'内科', abbr:'中医', beds:18, docs:12, nurses:10, cmi:0.70, alos:8.6, op:260, out:16, rev:18, four:0.00,
      tech:['中药饮片','针灸','治未病'], next:'中西医结合病房', color:'#A88B5C' },

    // ---------- 外科 ----------
    { id:'gs', name:'普通外科', cat:'外科', abbr:'普外', beds:110, docs:32, nurses:58, cmi:1.32, alos:6.5, op:560, out:78, rev:110, four:0.32,
      tech:['腹腔镜','胃癌根治','肝癌切除'], next:'胰十二指肠切除', color:'#4C8C6A' },
    { id:'ortho', name:'骨科', cat:'外科', abbr:'骨科', beds:120, docs:34, nurses:62, cmi:1.45, alos:7.8, op:520, out:72, rev:120, four:0.42,
      tech:['关节置换','脊柱内固定','关节镜'], next:'椎间孔镜', color:'#6A8C4C' },
    { id:'ns', name:'神经外科', cat:'外科', abbr:'神外', beds:60, docs:20, nurses:38, cmi:1.68, alos:10.2, op:240, out:42, rev:70, four:0.55,
      tech:['开颅','动脉瘤夹闭','神经导航'], next:'脑干肿瘤手术', color:'#5C6E9C' },
    { id:'uro', name:'泌尿外科', cat:'外科', abbr:'泌尿', beds:56, docs:18, nurses:30, cmi:1.22, alos:5.8, op:380, out:44, rev:60, four:0.35,
      tech:['TURP','输尿管软镜','腹腔镜'], next:'腹腔镜前列腺癌根治', color:'#4C9C9C' },
    { id:'cts', name:'心胸外科', cat:'外科', abbr:'胸外', beds:50, docs:16, nurses:32, cmi:1.72, alos:9.5, op:260, out:36, rev:75, four:0.62,
      tech:['胸腔镜','冠脉搭桥','瓣膜置换'], next:'TAVR / 主动脉夹层', color:'#9C5C5C' },
    { id:'vasc', name:'血管外科', cat:'外科', abbr:'血管', beds:30, docs:10, nurses:18, cmi:1.40, alos:7.0, op:220, out:26, rev:45, four:0.40,
      tech:['腔内介入','EVAR','静脉曲张'], next:'TEVAR', color:'#8C5C7C' },
    { id:'burns', name:'烧伤整形科', cat:'外科', abbr:'烧伤', beds:24, docs:8, nurses:20, cmi:1.30, alos:12.0, op:140, out:16, rev:25, four:0.20,
      tech:['切痂植皮','皮瓣移植'], next:'游离皮瓣', color:'#C46A4C' },
    { id:'obgyn', name:'妇产科', cat:'外科', abbr:'妇产', beds:96, docs:30, nurses:60, cmi:1.10, alos:5.2, op:520, out:88, rev:80, four:0.26,
      tech:['腹腔镜','宫腔镜','剖宫产'], next:'宫颈癌根治 / 辅助生殖', color:'#C46A8C' },
    { id:'ophth', name:'眼科', cat:'外科', abbr:'眼科', beds:30, docs:12, nurses:16, cmi:0.95, alos:3.2, op:420, out:42, rev:45, four:0.18,
      tech:['白内障超声乳化','玻璃体切割'], next:'黄斑手术', color:'#4C7CC4' },
    { id:'ent', name:'耳鼻咽喉头颈外科', cat:'外科', abbr:'耳鼻喉', beds:32, docs:11, nurses:18, cmi:1.02, alos:5.6, op:330, out:34, rev:35, four:0.20,
      tech:['鼻内镜','鼓室成形','喉显微'], next:'头颈肿瘤切除重建', color:'#6C8CC4' },
    { id:'oral', name:'口腔科', cat:'外科', abbr:'口腔', beds:10, docs:14, nurses:10, cmi:0.88, alos:4.0, op:260, out:16, rev:28, four:0.10,
      tech:['种植牙','颌面创伤'], next:'游离皮瓣修复', color:'#8C9C5C' },

    // ---------- 平台 ----------
    { id:'emergency', name:'急诊医学科', cat:'平台', abbr:'急诊', beds:42, docs:26, nurses:54, cmi:1.05, alos:2.8, op:1600, out:0, rev:60, four:0.08,
      tech:['抢救室','EICU','胸痛/卒中/创伤中心'], next:'急诊复合手术室', color:'#D64545' },
    { id:'icu', name:'重症医学科', cat:'平台', abbr:'ICU', beds:24, docs:16, nurses:48, cmi:2.60, alos:6.8, op:0, out:0, rev:80, four:0.00,
      tech:['有创通气','CRRT','ECMO'], next:'ECMO 转运团队', color:'#8C4C4C' },
    { id:'rehab', name:'康复医学科', cat:'平台', abbr:'康复', beds:36, docs:10, nurses:20, cmi:0.75, alos:18.0, op:200, out:20, rev:25, four:0.00,
      tech:['运动治疗','作业治疗','言语治疗'], next:'早期康复介入', color:'#5C9C8C' },
    { id:'imaging', name:'医学影像科', cat:'平台', abbr:'影像', beds:0, docs:22, nurses:14, cmi:1.00, alos:0, op:2200, out:0, rev:45, four:0.00,
      tech:['CT','3.0T MR','DSA'], next:'PET-CT / 影像 AI', color:'#4C6C8C' },
    { id:'lab', name:'检验科', cat:'平台', abbr:'检验', beds:0, docs:18, nurses:10, cmi:1.00, alos:0, op:6000, out:0, rev:35, four:0.00,
      tech:['生化','免疫','分子诊断'], next:'质谱平台', color:'#5C8C9C' },
    { id:'path', name:'病理科', cat:'平台', abbr:'病理', beds:0, docs:9, nurses:4, cmi:1.00, alos:0, op:900, out:0, rev:12, four:0.00,
      tech:['常规病理','免疫组化'], next:'分子病理', color:'#7C6C8C' },
    { id:'pharmacy', name:'药学部', cat:'平台', abbr:'药学', beds:0, docs:12, nurses:0, cmi:1.00, alos:0, op:0, out:0, rev:30, four:0.00,
      tech:['门诊药房','静配中心','临床药师'], next:'智慧药房', color:'#6C8C6C' }
  ];

  const BUILDINGS = [
    { id:'outpatient', name:'门诊楼', w:3, d:2, h:2.6, gx:3, gy:3, cost:0, fixed:true, desc:'门诊诊室、挂号、药房、检验窗口', effect:'门诊容量' },
    { id:'inpatient', name:'住院楼 A', w:3, d:2, h:3.6, gx:3, gy:0, cost:0, fixed:true, desc:'主体病房，床位的主要来源', effect:'床位 +240' },
    { id:'inpatient2', name:'住院楼 B', w:2, d:2, h:3.2, gx:7, gy:0, cost:0, fixed:true, desc:'外科与妇儿病区', effect:'床位 +180' },
    { id:'emergency', name:'急诊楼', w:2, d:2, h:1.9, gx:8, gy:3, cost:0, fixed:true, desc:'急诊、抢救、EICU、留观', effect:'急诊容量' },
    { id:'medtech', name:'医技楼', w:2, d:2, h:2.3, gx:6, gy:3, cost:0, fixed:true, desc:'CT、MR、DSA、检验、病理', effect:'检查能力' },
    { id:'surgery', name:'手术中心', w:2, d:2, h:2.0, gx:0, gy:6, cost:0, fixed:true, desc:'手术间、麻醉、复苏、CSSD', effect:'手术台次' },
    { id:'icu', name:'重症楼', w:2, d:2, h:2.0, gx:0, gy:3, cost:0, fixed:true, desc:'综合 ICU 与专科 ICU', effect:'重症床位' },
    { id:'admin', name:'行政楼', w:2, d:2, h:1.6, gx:3, gy:6, cost:0, fixed:true, desc:'院办、医务处、护理部、医保办', effect:'管理效率' },
    { id:'research', name:'科研教学楼', w:2, d:2, h:2.4, gx:6, gy:6, cost:2000, fixed:false, desc:'实验室、GCP、住培基地', effect:'科研 + 教学' },
    { id:'maternal', name:'妇儿中心', w:2, d:2, h:2.6, gx:8, gy:6, cost:2400, fixed:false, desc:'产科、妇科、儿科、NICU', effect:'妇儿床位 + 分娩量' },
    { id:'cancer', name:'肿瘤中心', w:2, d:2, h:2.2, gx:6, gy:8, cost:2000, fixed:false, desc:'日间化疗、放疗、核医学', effect:'肿瘤收入 + CMI' },
    { id:'rehab', name:'康复中心', w:2, d:2, h:1.4, gx:0, gy:8, cost:1200, fixed:false, desc:'康复、安宁疗护、医养', effect:'康复床位 + 满意度' },
    { id:'international', name:'国际医疗部', w:2, d:2, h:1.8, gx:3, gy:8, cost:3000, fixed:false, desc:'特需门诊、VIP 病房', effect:'高收入，低医保依赖' },
    { id:'robot', name:'数智手术中心', w:2, d:2, h:2.0, gx:8, gy:8, cost:3600, fixed:false, desc:'手术机器人、杂交手术室、5G 远程', effect:'外科收入 +10%，解锁机器人手术' },
    { id:'daycare', name:'日间手术中心', w:2, d:2, h:1.2, gx:0, gy:0, cost:1600, fixed:false, req:{ alos:9.2 }, desc:'日间手术、短程病房、麻醉复苏', effect:'平均住院日下降，手术台次增加' },
    { id:'crc', name:'临床研究中心', w:2, d:1, h:1.0, gx:0, gy:2, cost:1800, fixed:false, req:{ research: 25 }, desc:'临床试验、IIT、GCP 病房', effect:'科研持续增长 + 转化收入' },
    { id:'helipad', name:'直升机停机坪', w:1, d:1, h:0.4, gx:5, gy:0, cost:900, fixed:false, req:{ rep: 70 }, desc:'急危重症转运、器官转运', effect:'声誉 + 急诊收入' }
  ];

  /* 重点病例：每周抽 3 个让玩家决策 */
  const CASES = [
    { id:'ami', dept:'cardio', dx:'急性非 ST 段抬高型心肌梗死', drg:'循环系统 · 经皮冠状动脉介入', weight:1.86, cost:4.2, rev:6.0, los:5, risk:0.04, four:true,
      note:'68 岁男性，合并糖尿病、高血压，肌钙蛋白升高。',
      options:[
        { k:'pci', label:'急诊 PCI', desc:'开通血管，收治心内科，占用导管室', rev:6.0, cost:3.4, risk:0.04, cmi:0.03, sat:1 },
        { k:'med', label:'药物保守', desc:'抗凝 + 他汀，观察 48 小时', rev:2.8, cost:1.1, risk:0.09, cmi:-0.01, sat:-1 },
        { k:'ref', label:'转上级医院', desc:'规避风险，但患者会记住', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },
    { id:'cerebral', dept:'neuro', dx:'急性前循环大血管闭塞性脑梗死', drg:'神经系统 · 脑血管介入', weight:2.10, cost:5.6, rev:7.8, los:11, risk:0.06, four:true,
      note:'72 岁女性，发病 3.5 小时，NIHSS 14 分。',
      options:[
        { k:'thromb', label:'静脉溶栓 + 取栓', desc:'卒中中心绿色通道全开', rev:7.8, cost:4.6, risk:0.06, cmi:0.05, sat:2 },
        { k:'thromb2', label:'仅静脉溶栓', desc:'条件有限，先溶栓观察', rev:3.2, cost:1.4, risk:0.08, cmi:0.0, sat:0 },
        { k:'ref', label:'转诊', desc:'超过时间窗风险', rev:0, cost:0, risk:0.01, rep:-4, sat:-5 }
      ] },
    { id:'whipple', dept:'gs', dx:'胰头癌', drg:'消化系统 · 胰十二指肠切除', weight:3.42, cost:11.5, rev:14.0, los:16, risk:0.11, four:true,
      note:'61 岁男性，梗阻性黄疸，可切除。',
      options:[
        { k:'op', label:'胰十二指肠切除', desc:'赵主任主刀，8 小时', rev:14.0, cost:9.0, risk:0.11, cmi:0.12, sat:1 },
        { k:'op2', label:'先减黄再手术', desc:'分两期，住院日拉长', rev:9.0, cost:6.0, risk:0.06, cmi:0.02, sat:0 },
        { k:'ref', label:'转诊', desc:'这台手术，我们做不了', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },
    { id:'thr', dept:'ortho', dx:'股骨颈骨折（Garden III 型）', drg:'肌肉骨骼系统 · 髋关节置换', weight:2.05, cost:5.2, rev:6.8, los:8, risk:0.03, four:true,
      note:'78 岁女性，跌倒致伤，合并骨质疏松。',
      options:[
        { k:'tha', label:'全髋关节置换', desc:'集采关节，48 小时内手术', rev:6.8, cost:3.8, risk:0.03, cmi:0.04, sat:2 },
        { k:'hf', label:'内固定', desc:'创伤小，但再手术率较高', rev:4.2, cost:2.2, risk:0.05, cmi:0.0, sat:0 },
        { k:'ref', label:'转诊', desc:'床满了，建议去分院', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },
    { id:'crc', dept:'gs', dx:'乙状结肠癌（T3N1M0）', drg:'消化系统 · 腹腔镜结肠癌根治', weight:2.36, cost:7.4, rev:8.6, los:9, risk:0.05, four:true,
      note:'65 岁男性，肠镜确诊，无远处转移。',
      options:[
        { k:'lap', label:'腹腔镜根治术', desc:'微创，术后快速康复', rev:8.6, cost:5.4, risk:0.05, cmi:0.06, sat:1 },
        { k:'open', label:'开腹手术', desc:'更稳妥，住院日略长', rev:7.2, cost:4.8, risk:0.04, cmi:0.02, sat:0 },
        { k:'ref', label:'转诊', desc:'床位周转不过来', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },
    { id:'lung', dept:'cts', dx:'右肺上叶腺癌（cT2aN0M0）', drg:'呼吸系统 · 胸腔镜肺叶切除', weight:2.58, cost:7.8, rev:9.2, los:8, risk:0.05, four:true,
      note:'58 岁女性，体检发现，肺功能可耐受。',
      options:[
        { k:'vats', label:'胸腔镜肺叶切除', desc:'淋巴结清扫，术后辅助化疗', rev:9.2, cost:5.8, risk:0.05, cmi:0.08, sat:1 },
        { k:'seg', label:'肺段切除', desc:'保留肺功能，根治性略弱', rev:7.4, cost:4.6, risk:0.04, cmi:0.03, sat:1 },
        { k:'ref', label:'转诊', desc:'胸外科床位紧张', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },
    { id:'cataract', dept:'ophth', dx:'老年性白内障（双眼）', drg:'眼 · 白内障超声乳化', weight:0.92, cost:0.9, rev:1.6, los:1, risk:0.01, four:false,
      note:'74 岁女性，视力 0.2，日间手术候选。',
      options:[
        { k:'day', label:'日间手术', desc:'当天出院，周转快', rev:1.6, cost:0.5, risk:0.01, cmi:0.01, sat:2 },
        { k:'in', label:'住院手术', desc:'观察一晚，患者更安心', rev:2.1, cost:0.8, risk:0.01, cmi:0.0, sat:1 },
        { k:'ref', label:'转诊', desc:'排队到三个月后', rev:0, cost:0, risk:0, rep:-2, sat:-3 }
      ] },
    { id:'preg', dept:'obgyn', dx:'妊娠期高血压疾病（重度子痫前期）', drg:'妊娠 · 剖宫产', weight:1.62, cost:2.6, rev:3.4, los:6, risk:0.05, four:false,
      note:'31 岁初产妇，34 周，血压 160/110。',
      options:[
        { k:'cs', label:'急诊剖宫产', desc:'产科、麻醉、新生儿科待命', rev:3.4, cost:1.8, risk:0.05, cmi:0.03, sat:2 },
        { k:'obs', label:'期待治疗', desc:'促胎肺成熟，严密监护', rev:2.2, cost:1.2, risk:0.07, cmi:0.01, sat:0 },
        { k:'ref', label:'转诊', desc:'母婴安全，一票否决', rev:0, cost:0, risk:0.02, rep:-3, sat:-4 }
      ] },
    { id:'append', dept:'gs', dx:'急性化脓性阑尾炎', drg:'消化系统 · 腹腔镜阑尾切除', weight:1.08, cost:1.8, rev:2.4, los:3, risk:0.02, four:false,
      note:'24 岁男性，右下腹痛 12 小时，发热 38.6℃。',
      options:[
        { k:'lap', label:'急诊腹腔镜', desc:'夜间加台，占用手术间', rev:2.4, cost:1.0, risk:0.02, cmi:0.0, sat:1 },
        { k:'cons', label:'保守观察', desc:'抗生素治疗，可能穿孔', rev:0.9, cost:0.3, risk:0.06, cmi:-0.01, sat:-1 },
        { k:'ref', label:'转诊', desc:'夜间无床', rev:0, cost:0, risk:0, rep:-2, sat:-3 }
      ] },
    { id:'copd', dept:'resp', dx:'慢性阻塞性肺疾病急性加重', drg:'呼吸系统 · 慢阻肺急性加重', weight:1.18, cost:1.9, rev:2.6, los:8, risk:0.03, four:false,
      note:'70 岁男性，吸烟 40 年，Ⅱ 型呼吸衰竭。',
      options:[
        { k:'nicu', label:'无创通气 + 收治', desc:'呼吸科加床', rev:2.6, cost:1.2, risk:0.03, cmi:0.01, sat:1 },
        { k:'icu', label:'直接入 ICU', desc:'占 ICU 床，费用高', rev:4.2, cost:2.6, risk:0.02, cmi:0.05, sat:0 },
        { k:'ref', label:'转诊', desc:'呼吸科没床', rev:0, cost:0, risk:0, rep:-2, sat:-3 }
      ] },
    { id:'leukemia', dept:'hema', dx:'急性髓系白血病（M2）', drg:'血液系统 · 化疗', weight:2.80, cost:8.6, rev:10.2, los:21, risk:0.08, four:false,
      note:'46 岁女性，初诊，需诱导化疗。',
      options:[
        { k:'chemo', label:'标准诱导化疗', desc:'层流床紧张，需协调', rev:10.2, cost:6.8, risk:0.08, cmi:0.1, sat:1 },
        { k:'chemo2', label:'减量化疗', desc:'耐受性更好，缓解率略低', rev:7.6, cost:4.8, risk:0.05, cmi:0.04, sat:0 },
        { k:'ref', label:'转诊', desc:'移植中心更合适', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },
    { id:'thyroid', dept:'gs', dx:'甲状腺乳头状癌', drg:'内分泌 · 甲状腺癌根治', weight:1.42, cost:2.8, rev:3.6, los:4, risk:0.02, four:false,
      note:'39 岁女性，超声 TI-RADS 5，穿刺确诊。',
      options:[
        { k:'op', label:'甲状腺全切 + 中央区清扫', desc:'术中喉返神经监测', rev:3.6, cost:1.9, risk:0.02, cmi:0.02, sat:1 },
        { k:'op2', label:'腺叶切除', desc:'创伤小，可能需二次手术', rev:2.8, cost:1.4, risk:0.03, cmi:0.0, sat:0 },
        { k:'ref', label:'转诊', desc:'建议去肿瘤专科', rev:0, cost:0, risk:0, rep:-3, sat:-4 }
      ] },
    { id:'stone', dept:'uro', dx:'输尿管上段结石伴肾积水', drg:'泌尿系统 · 输尿管镜碎石', weight:1.12, cost:1.6, rev:2.2, los:3, risk:0.02, four:false,
      note:'45 岁男性，绞痛反复，结石 1.2cm。',
      options:[
        { k:'urs', label:'输尿管软镜碎石', desc:'微创，当日或次日出院', rev:2.2, cost:1.0, risk:0.02, cmi:0.01, sat:2 },
        { k:'eswl', label:'体外碎石', desc:'门诊治疗，可能需多次', rev:1.1, cost:0.4, risk:0.01, cmi:-0.01, sat:1 },
        { k:'ref', label:'转诊', desc:'建议去上级医院', rev:0, cost:0, risk:0, rep:-2, sat:-3 }
      ] },
    { id:'depression', dept:'psych', dx:'重度抑郁发作伴自杀意念', drg:'精神 · 抑郁障碍', weight:0.96, cost:1.2, rev:1.6, los:21, risk:0.04, four:false,
      note:'22 岁女性，家属陪同，有明确计划。',
      options:[
        { k:'ward', label:'收治封闭病房', desc:'安全，但床位紧张', rev:1.6, cost:0.8, risk:0.02, cmi:0.01, sat:1 },
        { k:'out', label:'门诊 + 随访', desc:'家属签知情同意', rev:0.4, cost:0.1, risk:0.08, cmi:-0.01, sat:-1 },
        { k:'ref', label:'转精神专科医院', desc:'更专业，但家属不理解', rev:0, cost:0, risk:0, rep:-2, sat:-3 }
      ] },
    { id:'dialysis', dept:'nephro', dx:'慢性肾脏病 5 期（尿毒症）', drg:'泌尿系统 · 血液透析', weight:1.30, cost:2.2, rev:2.8, los:12, risk:0.03, four:false,
      note:'56 岁男性，需建立长期血管通路。',
      options:[
        { k:'avf', label:'动静脉内瘘成形', desc:'为长期透析做准备', rev:2.8, cost:1.2, risk:0.03, cmi:0.02, sat:1 },
        { k:'cvc', label:'临时置管', desc:'快，但感染风险高', rev:1.6, cost:0.8, risk:0.05, cmi:0.0, sat:0 },
        { k:'ref', label:'转诊', desc:'透析床位已满', rev:0, cost:0, risk:0, rep:-3, sat:-4 }
      ] },
    { id:'hipfx', dept:'ortho', dx:'腰椎间盘突出症（L4/5）', drg:'肌肉骨骼系统 · 脊柱融合', weight:1.88, cost:5.8, rev:7.2, los:7, risk:0.04, four:true,
      note:'48 岁男性，保守治疗 3 个月无效，下肢放射痛。',
      options:[
        { k:'fusion', label:'椎间孔镜/微创融合', desc:'技术成熟，周转快', rev:7.2, cost:4.0, risk:0.04, cmi:0.04, sat:2 },
        { k:'open', label:'开放融合', desc:'适应证更广，创伤大', rev:6.2, cost:3.6, risk:0.05, cmi:0.02, sat:0 },
        { k:'ref', label:'转诊', desc:'建议去上级医院', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },

    { id:'ards', dept:'resp', dx:'重症肺炎合并 ARDS', drg:'呼吸系统 · 有创机械通气', weight:2.40, cost:6.8, rev:8.2, los:12, risk:0.06, four:false,
      note:'72 岁男性，发热咳嗽 5 天，氧合指数 180。',
      options:[
        { k:'icu', label:'气管插管 + 转 ICU', desc:'有创通气，占 ICU 床', rev:8.2, cost:5.2, risk:0.06, cmi:0.05, sat:1 },
        { k:'niv', label:'无创通气，呼吸科监护', desc:'避免插管，可能失败', rev:5.6, cost:2.8, risk:0.09, cmi:0.01, sat:0 },
        { k:'ref', label:'转诊', desc:'ICU 没床', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },
    { id:'pancreatitis', dept:'gastro', dx:'急性重症胰腺炎（SAP）', drg:'消化系统 · 急性胰腺炎', weight:2.20, cost:5.4, rev:6.8, los:15, risk:0.07, four:false,
      note:'45 岁男性，暴饮暴食后剧痛，CT 示胰周渗出。',
      options:[
        { k:'icu', label:'ICU 液体复苏 + 器官支持', desc:'占 ICU 床，费用高', rev:6.8, cost:4.6, risk:0.07, cmi:0.06, sat:1 },
        { k:'ward', label:'消化科保守治疗', desc:'密切观察，可能恶化', rev:4.2, cost:2.2, risk:0.11, cmi:0.01, sat:0 },
        { k:'ref', label:'转诊', desc:'重症胰腺炎，建议转 ICU 更强的医院', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },
    { id:'diabeticfoot', dept:'endo', dx:'糖尿病足（Wagner 3 级）', drg:'内分泌 · 糖尿病足', weight:1.50, cost:3.2, rev:4.0, los:14, risk:0.05, four:false,
      note:'63 岁男性，足底溃疡深达骨面，合并感染。',
      options:[
        { k:'debrid', label:'清创 + 负压引流', desc:'保肢优先，住院时间长', rev:4.0, cost:2.4, risk:0.05, cmi:0.02, sat:1 },
        { k:'amp', label:'截肢', desc:'彻底，但患者难以接受', rev:3.2, cost:1.8, risk:0.03, cmi:0.0, sat:-2 },
        { k:'ref', label:'转诊', desc:'建议去血管外科强的医院', rev:0, cost:0, risk:0, rep:-3, sat:-4 }
      ] },
    { id:'aneurysm', dept:'ns', dx:'前交通动脉瘤（未破裂）', drg:'神经系统 · 颅内动脉瘤夹闭', weight:2.80, cost:9.2, rev:11.0, los:12, risk:0.08, four:true,
      note:'54 岁女性，体检发现，动脉瘤 7mm。',
      options:[
        { k:'clip', label:'开颅夹闭', desc:'神外团队，住院日长', rev:11.0, cost:7.6, risk:0.08, cmi:0.1, sat:1 },
        { k:'coil', label:'介入栓塞', desc:'创伤小，耗材贵', rev:9.6, cost:6.8, risk:0.06, cmi:0.06, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转神经介入中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },
    { id:'aaa', dept:'vasc', dx:'腹主动脉瘤（5.8cm）', drg:'循环系统 · 腹主动脉瘤腔内修复', weight:2.60, cost:8.4, rev:10.0, los:9, risk:0.07, four:true,
      note:'71 岁男性，瘤体 5.8cm，有破裂风险。',
      options:[
        { k:'evar', label:'腔内修复（EVAR）', desc:'微创，需支架', rev:10.0, cost:6.8, risk:0.06, cmi:0.07, sat:1 },
        { k:'open', label:'开放手术', desc:'创伤大，恢复慢', rev:8.2, cost:5.4, risk:0.10, cmi:0.04, sat:0 },
        { k:'ref', label:'转诊', desc:'建议转血管外科中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },
    { id:'burn', dept:'burns', dx:'全身 35% Ⅱ–Ⅲ 度烧伤', drg:'烧伤 · 切痂植皮', weight:3.00, cost:10.5, rev:12.4, los:28, risk:0.09, four:true,
      note:'38 岁男性，火焰烧伤，合并吸入性损伤。',
      options:[
        { k:'graft', label:'切痂 + 自体植皮', desc:'多次手术，占床位', rev:12.4, cost:8.4, risk:0.09, cmi:0.1, sat:1 },
        { k:'conserv', label:'保守换药', desc:'住院日更长，瘢痕重', rev:7.6, cost:4.6, risk:0.07, cmi:0.02, sat:0 },
        { k:'ref', label:'转诊', desc:'建议转烧伤专科', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },
    { id:'larynx', dept:'ent', dx:'声门型喉癌（T3N0M0）', drg:'头颈 · 喉部分切除', weight:2.30, cost:6.4, rev:7.8, los:12, risk:0.06, four:true,
      note:'62 岁男性，声音嘶哑半年，喉镜确诊。',
      options:[
        { k:'partial', label:'喉部分切除', desc:'保喉，需术后放疗', rev:7.8, cost:5.0, risk:0.06, cmi:0.06, sat:1 },
        { k:'total', label:'全喉切除', desc:'根治更彻底，失去发声', rev:7.0, cost:4.4, risk:0.04, cmi:0.03, sat:-1 },
        { k:'ref', label:'转诊', desc:'建议转头颈肿瘤中心', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },
    { id:'retina', dept:'ophth', dx:'孔源性视网膜脱离', drg:'眼 · 玻璃体切割', weight:1.30, cost:2.4, rev:3.2, los:4, risk:0.03, four:true,
      note:'56 岁男性，突发视野缺损 2 天。',
      options:[
        { k:'ppv', label:'玻璃体切割 + 硅油填充', desc:'急诊手术，术后俯卧位', rev:3.2, cost:1.8, risk:0.03, cmi:0.03, sat:1 },
        { k:'buckle', label:'巩膜扣带术', desc:'创伤小，适应证有限', rev:2.6, cost:1.4, risk:0.04, cmi:0.01, sat:0 },
        { k:'ref', label:'转诊', desc:'建议转眼底病专科', rev:0, cost:0, risk:0, rep:-3, sat:-4 }
      ] },
    { id:'cervical', dept:'obgyn', dx:'宫颈癌（IB2 期）', drg:'妇科 · 宫颈癌根治', weight:2.40, cost:7.2, rev:8.8, los:11, risk:0.06, four:true,
      note:'47 岁女性，活检确诊，无远处转移。',
      options:[
        { k:'radical', label:'广泛子宫切除 + 盆腔淋巴结清扫', desc:'根治性手术', rev:8.8, cost:5.8, risk:0.06, cmi:0.08, sat:1 },
        { k:'radio', label:'同步放化疗', desc:'不做手术，疗程长', rev:6.4, cost:4.0, risk:0.04, cmi:0.04, sat:0 },
        { k:'ref', label:'转诊', desc:'建议转妇科肿瘤中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },
    { id:'trauma', dept:'emergency', dx:'多发伤（脾破裂 + 骨盆骨折）', drg:'创伤 · 损害控制手术', weight:2.90, cost:10.0, rev:12.0, los:18, risk:0.10, four:true,
      note:'34 岁男性，车祸伤，血流动力学不稳定。',
      options:[
        { k:'damage', label:'损害控制手术 + ICU', desc:'先保命，二期确定性手术', rev:12.0, cost:8.2, risk:0.10, cmi:0.12, sat:2 },
        { k:'conserv', label:'保守复苏', desc:'风险极高', rev:5.0, cost:2.6, risk:0.18, cmi:0.02, sat:0 },
        { k:'ref', label:'转诊', desc:'创伤中心更合适', rev:0, cost:0, risk:0.02, rep:-5, sat:-6 }
      ] },
    { id:'hcc', dept:'gs', dx:'肝细胞癌（BCLC B 期）', drg:'消化系统 · 肝癌介入治疗', weight:2.70, cost:8.0, rev:9.6, los:10, risk:0.06, four:true,
      note:'58 岁男性，乙肝背景，多发结节。',
      options:[
        { k:'tace', label:'TACE 介入', desc:'微创，需多次', rev:9.6, cost:6.2, risk:0.06, cmi:0.07, sat:1 },
        { k:'resect', label:'手术切除', desc:'适应证窄，创伤大', rev:11.0, cost:8.0, risk:0.09, cmi:0.1, sat:0 },
        { k:'ref', label:'转诊', desc:'建议转肝癌中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },
    { id:'sepsis', dept:'infect', dx:'脓毒症休克（胆道感染）', drg:'感染 · 脓毒症', weight:2.50, cost:7.6, rev:9.0, los:14, risk:0.09, four:false,
      note:'69 岁女性，高热寒战，血压 80/50。',
      options:[
        { k:'icu', label:'ICU + 抗感染 + 引流', desc:'占 ICU 床，用特殊级抗菌药', rev:9.0, cost:6.0, risk:0.09, cmi:0.08, sat:1 },
        { k:'ward', label:'感染科强化治疗', desc:'可能延误', rev:5.6, cost:3.2, risk:0.14, cmi:0.02, sat:0 },
        { k:'ref', label:'转诊', desc:'建议转 ICU 更强的医院', rev:0, cost:0, risk:0.02, rep:-4, sat:-5 }
      ] },
    { id:'oral', dept:'oral', dx:'舌鳞状细胞癌（T2N1M0）', drg:'口腔 · 舌癌根治 + 皮瓣修复', weight:2.60, cost:8.8, rev:10.4, los:16, risk:0.08, four:true,
      note:'55 岁男性，舌侧缘溃疡 3 个月。',
      options:[
        { k:'flap', label:'根治 + 游离皮瓣修复', desc:'手术时间长，需显微外科', rev:10.4, cost:7.2, risk:0.08, cmi:0.09, sat:1 },
        { k:'simple', label:'局部扩大切除', desc:'修复简单，功能损失大', rev:7.2, cost:4.6, risk:0.05, cmi:0.03, sat:-1 },
        { k:'ref', label:'转诊', desc:'建议转口腔颌面肿瘤中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },
    { id:'schizo', dept:'psych', dx:'精神分裂症（首次发作）', drg:'精神 · 精神分裂症', weight:1.00, cost:1.4, rev:1.8, los:30, risk:0.03, four:false,
      note:'26 岁男性，幻听被害妄想，家属要求住院。',
      options:[
        { k:'ward', label:'收治封闭病房', desc:'长期占床，周转慢', rev:1.8, cost:0.9, risk:0.02, cmi:0.01, sat:1 },
        { k:'out', label:'门诊 + 社区随访', desc:'床位紧张，风险自担', rev:0.5, cost:0.2, risk:0.09, cmi:-0.01, sat:-1 },
        { k:'ref', label:'转精神专科医院', desc:'更专业，但家属不理解', rev:0, cost:0, risk:0, rep:-2, sat:-3 }
      ] },

    { id:'dissection', dept:'vasc', dx:'急性主动脉夹层（Stanford A 型）', drg:'循环系统 · 主动脉替换', weight:4.2, cost:11.2, rev:12.5, los:12, risk:0.14, four:true,
      note:'56 岁男性，突发撕裂样胸痛 3 小时，CTA 示升主动脉夹层。',
      options:[
        { k:'op', label:'急诊孙氏手术', desc:'深低温停循环，8 小时', rev:12.5, cost:11.2, risk:0.14, cmi:0.15, sat:2, load:0.12 },
        { k:'med', label:'保守治疗，转诊', desc:'24 小时内死亡率 50%', rev:0.7, cost:0.4, risk:0.20, cmi:-0.02, sat:-3, load:0.02 },
        { k:'ref', label:'转上级医院', desc:'路上可能出事', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },

    { id:'sah', dept:'ns', dx:'脑动脉瘤破裂（Hunt-Hess III 级）', drg:'神经系统 · 颅内动脉瘤夹闭', weight:3.6, cost:9.8, rev:11.8, los:18, risk:0.16, four:true,
      note:'49 岁女性，突发剧烈头痛伴呕吐，CT 示蛛网膜下腔出血。',
      options:[
        { k:'clip', label:'急诊开颅夹闭 + 腰大池引流', desc:'神外团队通宵', rev:11.8, cost:9.8, risk:0.16, cmi:0.12, sat:2 },
        { k:'coil', label:'介入栓塞', desc:'创伤小，但动脉瘤形态不适合', rev:10.5, cost:9.2, risk:0.18, cmi:0.08, sat:1 },
        { k:'ref', label:'转诊', desc:'神外床位满', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },

    { id:'necrotizing', dept:'gastro', dx:'重症急性胰腺炎合并感染性坏死', drg:'消化系统 · 胰腺坏死清除', weight:3.8, cost:12.4, rev:14.0, los:28, risk:0.15, four:true,
      note:'44 岁男性，暴饮暴食后腹痛 5 天，CT 示胰周大量坏死合并气泡。',
      options:[
        { k:'drain', label:'经皮穿刺引流 + 后期坏死清除', desc:'分阶段，住院日长', rev:14.0, cost:12.4, risk:0.15, cmi:0.14, sat:1 },
        { k:'open', label:'急诊开腹清创', desc:'风险高，但一次解决', rev:12.7, cost:11.8, risk:0.22, cmi:0.10, sat:0 },
        { k:'ref', label:'转诊', desc:'建议转 ICU 更强的医院', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },

    { id:'egfr', req:'cancer', dept:'onco', dx:'晚期肺腺癌（EGFR 19 外显子缺失）', drg:'肿瘤 · 靶向治疗', weight:1.8, cost:2.2, rev:3.2, los:5, risk:0.04, four:false,
      note:'62 岁女性，确诊时已骨转移，基因检测提示 EGFR 敏感突变。',
      options:[
        { k:'g1', label:'一代靶向药 + 定期复查', desc:'便宜，但耐药后要换', rev:3.2, cost:2.2, risk:0.04, cmi:0.02, sat:1 },
        { k:'g3', label:'三代靶向药', desc:'贵，但无进展生存期更长', rev:5.3, cost:4.8, risk:0.03, cmi:0.05, sat:2 },
        { k:'ref', label:'转诊', desc:'建议去肿瘤专科', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },

    { id:'allchild', dept:'hema', dx:'儿童急性淋巴细胞白血病（高危）', drg:'血液 · 儿童白血病化疗', weight:2.9, cost:7.4, rev:9.0, los:24, risk:0.09, four:false,
      note:'7 岁女孩，发热伴骨痛 2 周，骨髓穿刺确诊。',
      options:[
        { k:'chemo', label:'标准诱导化疗 + 层流床', desc:'儿科血液组主诊', rev:9.0, cost:7.4, risk:0.09, cmi:0.08, sat:2 },
        { k:'chemo2', label:'减量化疗', desc:'耐受性好，缓解率低 10%', rev:6.8, cost:5.2, risk:0.06, cmi:0.04, sat:1 },
        { k:'ref', label:'转诊', desc:'建议去儿童血液中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },

    { id:'oldhip', dept:'ortho', dx:'高龄髋部骨折合并多病', drg:'肌肉骨骼 · 髋关节置换', weight:2.6, cost:6.4, rev:7.8, los:14, risk:0.11, four:true,
      note:'89 岁女性，跌倒致股骨颈骨折，合并高血压、糖尿病、房颤，长期服用抗凝药。',
      options:[
        { k:'mdt', label:'多学科会诊后 48 小时内手术', desc:'骨科 + 麻醉 + 心内 + 老年科', rev:7.8, cost:6.4, risk:0.11, cmi:0.08, sat:2 },
        { k:'cons', label:'保守牵引，卧床休养', desc:'不手术，但肺炎、血栓风险高', rev:3.0, cost:1.8, risk:0.20, cmi:0.01, sat:-1 },
        { k:'ref', label:'转诊', desc:'建议转有老年骨科中心的医院', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },

    { id:'placenta', req:'maternal', dept:'obgyn', dx:'凶险性前置胎盘', drg:'妊娠 · 剖宫产伴大出血', weight:3.2, cost:7.2, rev:8.6, los:9, risk:0.13, four:true,
      note:'34 岁经产妇，瘢痕子宫，MRI 提示胎盘植入，孕 36 周。',
      options:[
        { k:'plan', label:'择期剖宫产 + 备血 + 血管介入待命', desc:'多学科保障', rev:8.6, cost:7.2, risk:0.13, cmi:0.10, sat:2 },
        { k:'ref', label:'转诊', desc:'建议转省级危重孕产妇救治中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 },
        { k:'emg', label:'急诊剖宫产', desc:'发生产后出血再处理', rev:7.4, cost:6.4, risk:0.20, cmi:0.06, sat:-1 }
      ] },

    { id:'nrds', req:'maternal', dept:'obgyn', dx:'新生儿呼吸窘迫综合征', drg:'新生儿 · 早产儿呼吸支持', weight:2.2, cost:5.2, rev:6.4, los:18, risk:0.08, four:false,
      note:'孕 31 周早产，出生体重 1.4kg，生后 2 小时出现呻吟、发绀。',
      options:[
        { k:'ps', label:'肺表面活性物质 + 无创通气', desc:'新生儿科团队', rev:6.4, cost:5.2, risk:0.08, cmi:0.06, sat:2 },
        { k:'ref', label:'转诊', desc:'建议转新生儿救治中心', rev:0, cost:0, risk:0, rep:-4, sat:-5 },
        { k:'o2', label:'仅吸氧观察', desc:'条件有限', rev:2.8, cost:1.6, risk:0.18, cmi:0.01, sat:0 }
      ] },

    { id:'polytrauma', dept:'emergency', dx:'严重多发伤合并失血性休克', drg:'创伤 · 损害控制手术', weight:4.0, cost:13.4, rev:16.2, los:22, risk:0.18, four:true,
      note:'28 岁男性，车祸伤，脾破裂 + 骨盆骨折 + 失血性休克，入院血压 70/40。',
      options:[
        { k:'damage', label:'损害控制手术 + ICU + 二期确定性手术', desc:'先保命', rev:16.2, cost:13.4, risk:0.18, cmi:0.16, sat:2, load:0.13 },
        { k:'resus', label:'仅保守复苏', desc:'转运风险极高', rev:5.2, cost:3.2, risk:0.26, cmi:0.02, sat:-1, load:0.03 },
        { k:'ref', label:'转诊', desc:'建议转创伤中心', rev:0, cost:0, risk:0, rep:-6, sat:-6 }
      ] },

    { id:'schizodka', dept:'psych', dx:'精神分裂症合并糖尿病酮症酸中毒', drg:'精神 · 精神分裂症伴躯体并发症', weight:1.6, cost:3.4, rev:4.8, los:26, risk:0.07, four:false,
      note:'31 岁男性，停药后病情复发，同时出现恶心、呼吸深快，血糖 28mmol/L。',
      options:[
        { k:'endo', label:'内分泌科先纠正酮症，再转精神科', desc:'分工明确', rev:4.8, cost:3.4, risk:0.07, cmi:0.04, sat:1 },
        { k:'ward', label:'精神科封闭病房 + 内分泌会诊', desc:'精神科压力大', rev:4.4, cost:3.2, risk:0.09, cmi:0.03, sat:0 },
        { k:'ref', label:'转诊', desc:'建议转精神专科医院', rev:0, cost:0, risk:0, rep:-3, sat:-4 }
      ] },

    { id:'sle', dept:'rheum', dx:'系统性红斑狼疮（狼疮肾炎 IV 型）', drg:'风湿 · 狼疮性肾炎', weight:2.0, cost:3.8, rev:5.2, los:14, risk:0.06, four:false,
      note:'28 岁女性，面部蝶形红斑 3 个月，尿蛋白 3.8g/24h，肾穿示 IV 型。',
      options:[
        { k:'ctx', label:'激素 + 环磷酰胺冲击', desc:'经典方案，起效慢', rev:5.2, cost:3.8, risk:0.06, cmi:0.05, sat:1 },
        { k:'bio', label:'激素 + 生物制剂', desc:'贵，但副作用小', rev:8.2, cost:7.4, risk:0.04, cmi:0.08, sat:2 },
        { k:'ref', label:'转诊', desc:'建议转风湿专科', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },

    { id:'ra', dept:'rheum', dx:'类风湿关节炎（难治性）', drg:'风湿 · 类风湿关节炎', weight:1.3, cost:2.8, rev:3.4, los:9, risk:0.03, four:false,
      note:'52 岁女性，双手小关节肿痛 6 年，甲氨蝶呤无效。',
      options:[
        { k:'bio', label:'换生物制剂', desc:'有效，但年费高', rev:4.7, cost:4.2, risk:0.03, cmi:0.04, sat:2 },
        { k:'jak', label:'加用 JAK 抑制剂', desc:'口服方便，价格中等', rev:3.7, cost:3.0, risk:0.04, cmi:0.02, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转风湿专科', rev:0, cost:0, risk:0, rep:-3, sat:-4 }
      ] },

    { id:'delirium', dept:'geri', dx:'高龄患者术后谵妄', drg:'老年 · 谵妄', weight:1.1, cost:2.2, rev:3.0, los:12, risk:0.05, four:false,
      note:'86 岁男性，髋部骨折术后第 2 天出现谵妄，夜间躁动，家属不理解。',
      options:[
        { k:'geri', label:'老年科会诊 + 非药物干预', desc:'慢，但安全', rev:3.0, cost:2.2, risk:0.05, cmi:0.02, sat:2 },
        { k:'restrain', label:'约束 + 镇静', desc:'快，但会增加跌倒和肺炎风险', rev:2.3, cost:1.4, risk:0.08, cmi:0, sat:-2 },
        { k:'icu', label:'转 ICU 监护', desc:'过度治疗，占 ICU 床', rev:4.3, cost:3.8, risk:0.02, cmi:0.05, sat:-1 }
      ] },

    { id:'gastricca', req:'cancer', dept:'onco', dx:'晚期胃癌（腹膜转移）', drg:'肿瘤 · 胃癌化疗', weight:1.9, cost:3.6, rev:4.6, los:6, risk:0.05, four:false,
      note:'64 岁男性，胃癌术后 2 年复发，腹膜转移，腹水。',
      options:[
        { k:'chemo', label:'化疗 + 腹腔灌注', desc:'积极，副作用大', rev:4.6, cost:3.6, risk:0.05, cmi:0.05, sat:1, load:0.03 },
        { k:'support', label:'最佳支持治疗', desc:'舒缓，不延长生存', rev:2.0, cost:1.2, risk:0.03, cmi:0.01, sat:2, load:0.01 },
        { k:'ref', label:'转诊', desc:'建议转肿瘤专科', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },

    { id:'breast', dept:'gs', dx:'乳腺癌（新辅助化疗后）', drg:'乳腺 · 乳腺癌根治', weight:2.2, cost:4.2, rev:5.5, los:8, risk:0.04, four:true,
      note:'46 岁女性，HER2 阳性，新辅助化疗 6 周期后肿瘤明显缩小。',
      options:[
        { k:'bcs', label:'保乳手术 + 前哨淋巴结活检', desc:'微创，需放疗', rev:5.5, cost:4.2, risk:0.04, cmi:0.05, sat:2 },
        { k:'mast', label:'全乳切除 + 重建', desc:'彻底，创伤大', rev:6.8, cost:5.8, risk:0.05, cmi:0.07, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转乳腺中心', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },

    { id:'sjs', dept:'derm', dx:'重症药疹（Stevens-Johnson 综合征）', drg:'皮肤 · 重症药疹', weight:2.4, cost:5.6, rev:6.8, los:16, risk:0.12, four:false,
      note:'41 岁男性，服用别嘌醇 2 周后出现全身大疱，口腔黏膜糜烂，体表面积 25%。',
      options:[
        { k:'joint', label:'皮肤科 + 烧伤科联合，静脉激素 + 支持', desc:'规范，住院日长', rev:6.8, cost:5.6, risk:0.12, cmi:0.08, sat:2 },
        { k:'icu', label:'转 ICU', desc:'重症监护，费用高', rev:8.8, cost:7.8, risk:0.08, cmi:0.12, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转烧伤或皮肤专科', rev:0, cost:0, risk:0, rep:-6, sat:-6 }
      ] },

    { id:'psoriasis', dept:'derm', dx:'中重度银屑病', drg:'皮肤 · 银屑病', weight:1.0, cost:1.8, rev:2.4, los:7, risk:0.02, four:false,
      note:'35 岁男性，全身斑块状银屑病 10 年，外用药无效。',
      options:[
        { k:'bio', label:'生物制剂 + 光疗', desc:'有效，年费高', rev:3.5, cost:3.2, risk:0.02, cmi:0.03, sat:2 },
        { k:'sys', label:'传统系统用药', desc:'便宜，起效慢', rev:1.8, cost:1.2, risk:0.03, cmi:0.01, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转皮肤专科', rev:0, cost:0, risk:0, rep:-3, sat:-4 }
      ] },

    { id:'strokerehab', req:'rehab', dept:'rehab', dx:'脑卒中后康复（黄金期）', drg:'康复 · 脑卒中康复', weight:1.2, cost:2.8, rev:3.6, los:28, risk:0.02, four:false,
      note:'63 岁男性，脑梗后左侧偏瘫，发病 3 周，肌力 2 级。',
      options:[
        { k:'robot', label:'早期强化康复 + 机器人辅助', desc:'效果好，占床位久', rev:4.0, cost:3.0, risk:0.02, cmi:0.03, sat:2 },
        { k:'routine', label:'常规康复训练', desc:'稳妥，进度慢', rev:2.7, cost:1.8, risk:0.02, cmi:0.01, sat:1 },
        { k:'community', label:'转社区康复', desc:'分级诊疗，但患者不放心', rev:1.0, cost:0.6, risk:0.01, cmi:0, sat:-3 }
      ] },

    { id:'sci', req:'rehab', dept:'rehab', dx:'脊髓损伤（胸腰段）康复', drg:'康复 · 脊髓损伤康复', weight:1.5, cost:3.8, rev:4.8, los:35, risk:0.03, four:false,
      note:'38 岁男性，高处坠落致 T12 骨折脱位，术后双下肢截瘫。',
      options:[
        { k:'inp', label:'住院强化康复 2 个月', desc:'压疮、泌尿系感染风险高', rev:5.2, cost:4.0, risk:0.03, cmi:0.04, sat:1 },
        { k:'ref', label:'转康复专科医院', desc:'更专业，但会流失病人', rev:1.5, cost:0.9, risk:0.02, cmi:0.01, sat:-2 },
        { k:'out', label:'门诊康复 + 家庭指导', desc:'省钱，效果有限', rev:2.0, cost:1.2, risk:0.04, cmi:0, sat:-1 }
      ] },

    { id:'af', dept:'cardio', dx:'心房颤动（导管消融）', drg:'循环系统 · 射频消融', weight:2.3, cost:5.2, rev:6.5, los:5, risk:0.03, four:true,
      note:'58 岁男性，阵发性房颤 2 年，药物控制不佳。',
      options:[
        { k:'rf', label:'射频消融', desc:'根治性，耗材贵', rev:6.5, cost:5.2, risk:0.03, cmi:0.06, sat:2 },
        { k:'cryo', label:'冷冻球囊消融', desc:'手术快，耗材更贵', rev:7.2, cost:6.2, risk:0.03, cmi:0.07, sat:1 },
        { k:'drug', label:'药物控制心率', desc:'保守，需长期服药', rev:2.0, cost:1.0, risk:0.05, cmi:0.01, sat:0 }
      ] },

    { id:'pe', dept:'resp', dx:'急性肺栓塞（中高危）', drg:'呼吸系统 · 肺栓塞', weight:2.1, cost:3.8, rev:4.8, los:10, risk:0.07, four:false,
      note:'67 岁女性，髋关节置换术后 5 天，突发胸痛、呼吸困难，CTPA 示双肺动脉栓塞。',
      options:[
        { k:'filter', label:'抗凝 + 下腔静脉滤器', desc:'稳妥，需介入', rev:4.8, cost:3.8, risk:0.07, cmi:0.05, sat:1 },
        { k:'lyse', label:'溶栓治疗', desc:'见效快，出血风险高', rev:4.3, cost:3.2, risk:0.11, cmi:0.04, sat:2 },
        { k:'ref', label:'转诊', desc:'建议转有介入条件的医院', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },

    { id:'varices', dept:'gastro', dx:'肝硬化食管胃底静脉破裂出血', drg:'消化系统 · 肝硬化出血', weight:2.2, cost:3.4, rev:4.4, los:9, risk:0.09, four:false,
      note:'54 岁男性，乙肝肝硬化，呕血 800ml，血压 90/60。',
      options:[
        { k:'evl', label:'急诊内镜下套扎 + 止血', desc:'首选，需 24 小时待命', rev:4.7, cost:3.4, risk:0.09, cmi:0.06, sat:2 },
        { k:'balloon', label:'药物 + 三腔二囊管', desc:'临时，但止血不彻底', rev:3.2, cost:2.0, risk:0.14, cmi:0.02, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转有 TIPS 条件的医院', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },

    { id:'uc', dept:'gastro', dx:'溃疡性结肠炎（重度）', drg:'消化系统 · 炎症性肠病', weight:1.7, cost:3.6, rev:4.4, los:12, risk:0.05, four:false,
      note:'29 岁女性，黏液脓血便 10 次/日，发热 38.5℃，激素治疗 5 天无效。',
      options:[
        { k:'bio', label:'生物制剂 + 激素', desc:'起效快，价格高', rev:5.7, cost:4.8, risk:0.05, cmi:0.05, sat:2 },
        { k:'imm', label:'加用免疫抑制剂', desc:'慢，但便宜', rev:3.0, cost:2.0, risk:0.06, cmi:0.02, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转 IBD 中心', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },

    { id:'hiv', dept:'infect', dx:'艾滋病合并肺孢子菌肺炎', drg:'感染 · 艾滋病机会性感染', weight:2.0, cost:4.4, rev:5.5, los:15, risk:0.10, four:false,
      note:'36 岁男性，确诊 HIV 3 年未治疗，发热、干咳 2 周，CD4 计数 38。',
      options:[
        { k:'ward', label:'收治感染科，抗 PCP + 抗病毒', desc:'规范，但要注意职业暴露', rev:5.5, cost:4.4, risk:0.10, cmi:0.06, sat:1 },
        { k:'ref', label:'转专科医院', desc:'更专业，但会流失病人', rev:0.5, cost:0.3, risk:0, cmi:0, sat:-3 },
        { k:'out', label:'门诊抗病毒，定期随访', desc:'省床，但病情重', rev:1.7, cost:0.9, risk:0.14, cmi:0.01, sat:0 }
      ] },

    { id:'gastrectomy', dept:'gs', dx:'胃癌根治（T3N1M0）', drg:'消化系统 · 胃癌根治', weight:2.8, cost:6.4, rev:8.0, los:10, risk:0.06, four:true,
      note:'59 岁男性，胃窦癌，T3N1M0，无远处转移。',
      options:[
        { k:'lap', label:'腹腔镜根治 + D2 清扫', desc:'微创，需腔镜技术', rev:8.0, cost:6.4, risk:0.06, cmi:0.09, sat:2 },
        { k:'open', label:'开腹根治', desc:'稳妥，创伤大', rev:7.3, cost:5.8, risk:0.05, cmi:0.06, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转肿瘤中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },

    { id:'prostate', req:'robot', dept:'uro', dx:'前列腺癌根治（机器人辅助）', drg:'泌尿系统 · 前列腺癌根治', weight:2.6, cost:9.2, rev:10.2, los:7, risk:0.04, four:true,
      note:'66 岁男性，PSA 18，穿刺确诊前列腺癌，Gleason 7 分。',
      options:[
        { k:'robot', label:'机器人辅助根治', desc:'出血少，但机器人开机费高', rev:10.2, cost:9.2, risk:0.04, cmi:0.10, sat:2 },
        { k:'lap', label:'腹腔镜根治', desc:'便宜，学习曲线长', rev:7.8, cost:6.6, risk:0.05, cmi:0.06, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转泌尿肿瘤中心', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },

    { id:'pituitary', dept:'ns', dx:'垂体腺瘤（经鼻蝶手术）', drg:'神经系统 · 经鼻蝶垂体瘤切除', weight:2.4, cost:5.6, rev:7.0, los:8, risk:0.06, four:true,
      note:'42 岁女性，闭经泌乳 2 年，MRI 示垂体大腺瘤 2.4cm。',
      options:[
        { k:'endo', label:'经鼻蝶内镜手术', desc:'微创，需内镜技术', rev:7.0, cost:5.6, risk:0.06, cmi:0.07, sat:2 },
        { k:'drug', label:'药物（溴隐亭）治疗', desc:'便宜，肿瘤大时效果有限', rev:1.8, cost:0.8, risk:0.04, cmi:0.01, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转垂体瘤中心', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },

    { id:'cabg', dept:'cts', dx:'冠心病（冠脉搭桥）', drg:'循环系统 · 冠状动脉旁路移植', weight:3.4, cost:10.2, rev:11.5, los:12, risk:0.08, four:true,
      note:'63 岁男性，三支病变，左主干狭窄 80%，不适合介入。',
      options:[
        { k:'onpump', label:'体外循环下搭桥', desc:'经典，创伤大', rev:11.5, cost:10.2, risk:0.08, cmi:0.12, sat:1, load:0.11 },
        { k:'offpump', label:'非体外循环搭桥', desc:'创伤小，技术要求高', rev:12.2, cost:10.8, risk:0.06, cmi:0.13, sat:2, load:0.09 },
        { k:'ref', label:'转诊', desc:'建议转心脏中心', rev:0, cost:0, risk:0, rep:-6, sat:-6 }
      ] },

    { id:'ectopic', dept:'obgyn', dx:'宫外孕（输卵管妊娠破裂）', drg:'妇科 · 异位妊娠手术', weight:1.5, cost:1.8, rev:2.8, los:5, risk:0.05, four:false,
      note:'27 岁女性，停经 45 天，突发下腹痛，血压 90/60，后穹窿穿刺抽出不凝血。',
      options:[
        { k:'lap', label:'急诊腹腔镜手术', desc:'快，需夜间加台', rev:3.0, cost:1.8, risk:0.05, cmi:0.03, sat:2, load:0.05 },
        { k:'mtx', label:'药物保守（甲氨蝶呤）', desc:'仅适用于未破裂', rev:1.5, cost:0.8, risk:0.09, cmi:0.01, sat:1, load:0.01 },
        { k:'ref', label:'转诊', desc:'建议转上级医院', rev:0, cost:0, risk:0, rep:-4, sat:-5 }
      ] },

    { id:'cholecystitis', dept:'gs', dx:'急性结石性胆囊炎', drg:'消化系统 · 腹腔镜胆囊切除', weight:1.4, cost:1.8, rev:2.4, los:4, risk:0.03, four:false,
      note:'52 岁女性，右上腹痛 2 天，Murphy 征阳性，超声示胆囊壁增厚 5mm。',
      options:[
        { k:'lap', label:'腹腔镜胆囊切除', desc:'首选，48 小时内手术', rev:2.4, cost:1.8, risk:0.03, cmi:0.02, sat:2, load:0.05 },
        { k:'cons', label:'抗感染 + 择期手术', desc:'稳，但可能复发', rev:1.4, cost:0.8, risk:0.05, cmi:0.01, sat:1, load:0.015 },
        { k:'ref', label:'转诊', desc:'建议转上级医院', rev:0, cost:0, risk:0, rep:-3, sat:-4 }
      ] },
    { id:'robotic_whipple', req:'robot', dept:'gs', dx:'胰头癌（机器人辅助切除）', drg:'消化系统 · 胰十二指肠切除', weight:3.6, cost:11.5, rev:12.8, los:15, risk:0.10, four:true,
      note:'58 岁男性，胰头占位 3cm，无血管侵犯。',
      options:[
        { k:'robot', label:'机器人辅助胰十二指肠切除', desc:'出血少，住院日短', rev:12.8, cost:11.5, risk:0.10, cmi:0.13, sat:2, load:0.09 },
        { k:'open', label:'开腹手术', desc:'稳妥，创伤大', rev:11.7, cost:10.8, risk:0.12, cmi:0.10, sat:1, load:0.12 },
        { k:'ref', label:'转诊', desc:'建议转肝胆胰中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },

    { id:'robotic_lung', req:'robot', dept:'cts', dx:'右肺中叶腺癌（机器人辅助肺叶切除）', drg:'呼吸系统 · 胸腔镜肺叶切除', weight:2.9, cost:8.5, rev:9.8, los:7, risk:0.05, four:true,
      note:'61 岁男性，体检发现 2.2cm 结节，肺功能可耐受。',
      options:[
        { k:'robot', label:'机器人辅助肺叶切除', desc:'淋巴结清扫更精细', rev:9.8, cost:8.5, risk:0.05, cmi:0.10, sat:2, load:0.06 },
        { k:'vats', label:'胸腔镜肺叶切除', desc:'便宜，视野受限', rev:8.5, cost:7.2, risk:0.06, cmi:0.06, sat:1, load:0.07 },
        { k:'ref', label:'转诊', desc:'建议转胸外科中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },

    { id:'robotic_gastric', req:'robot', dept:'gs', dx:'胃癌（机器人辅助根治）', drg:'消化系统 · 胃癌根治', weight:3.0, cost:7.0, rev:8.6, los:9, risk:0.05, four:true,
      note:'55 岁女性，胃体癌 T2N1M0。',
      options:[
        { k:'robot', label:'机器人辅助根治 + D2 清扫', desc:'清扫更彻底', rev:8.6, cost:7.0, risk:0.05, cmi:0.10, sat:2 },
        { k:'lap', label:'腹腔镜根治', desc:'便宜，学习曲线长', rev:7.4, cost:6.0, risk:0.06, cmi:0.06, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转胃肠肿瘤中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },

    { id:'cart', req:'cancer', dept:'hema', dx:'复发难治性弥漫大 B 细胞淋巴瘤（CAR-T）', drg:'血液 · 细胞免疫治疗', weight:4.5, cost:18.0, rev:21.0, los:21, risk:0.12, four:false,
      note:'42 岁男性，二线化疗失败，符合 CAR-T 适应证。',
      options:[
        { k:'cart', label:'CAR-T 细胞治疗', desc:'一次性治愈机会，但细胞因子风暴风险', rev:21.0, cost:18.0, risk:0.12, cmi:0.20, sat:2 },
        { k:'chemo', label:'挽救化疗', desc:'便宜，缓解率低', rev:9.0, cost:6.5, risk:0.08, cmi:0.05, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转血液肿瘤中心', rev:0, cost:0, risk:0, rep:-6, sat:-6 }
      ] },

    { id:'sbrt', req:'cancer', dept:'onco', dx:'肝细胞癌（SBRT 立体定向放疗）', drg:'肿瘤 · 放射治疗', weight:2.6, cost:6.5, rev:8.0, los:14, risk:0.05, four:false,
      note:'67 岁男性，乙肝背景，单个 3.5cm 病灶，不适合手术。',
      options:[
        { k:'sbrt', label:'SBRT 立体定向放疗', desc:'无创，需精准定位', rev:8.0, cost:6.5, risk:0.05, cmi:0.08, sat:2 },
        { k:'tace', label:'TACE 介入', desc:'常规，需多次', rev:7.2, cost:5.8, risk:0.06, cmi:0.06, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转肝癌中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },

    { id:'twins', req:'maternal', dept:'obgyn', dx:'双胎妊娠（32 周早产）', drg:'妊娠 · 双胎剖宫产', weight:2.8, cost:7.5, rev:9.2, los:20, risk:0.10, four:false,
      note:'31 岁女性，双胎，32 周出现规律宫缩，宫颈管缩短。',
      options:[
        { k:'cs', label:'急诊剖宫产 + NICU', desc:'母婴安全，费用高', rev:9.2, cost:7.5, risk:0.10, cmi:0.09, sat:2 },
        { k:'tocolysis', label:'保胎治疗', desc:'争取孕周，可能失败', rev:4.2, cost:2.8, risk:0.16, cmi:0.02, sat:1 },
        { k:'ref', label:'转诊', desc:'建议转危重孕产妇中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 }
      ] },

    { id:'pregheart', req:'maternal', dept:'obgyn', dx:'妊娠合并先天性心脏病', drg:'妊娠 · 高危剖宫产', weight:3.0, cost:8.0, rev:9.6, los:12, risk:0.12, four:true,
      note:'29 岁女性，孕 34 周，房间隔缺损修补术后，心功能 II 级。',
      options:[
        { k:'mdt', label:'心内 + 产科 + 麻醉 MDT 剖宫产', desc:'多学科保障', rev:9.6, cost:8.0, risk:0.12, cmi:0.10, sat:2 },
        { k:'ref', label:'转诊', desc:'建议转省级危重孕产妇中心', rev:0, cost:0, risk:0, rep:-5, sat:-6 },
        { k:'cons', label:'继续妊娠，严密监测', desc:'风险高', rev:5.2, cost:3.4, risk:0.18, cmi:0.04, sat:0 }
      ] },

    { id:'severe_rehab', req:'rehab', dept:'rehab', dx:'重症脑外伤后康复', drg:'康复 · 重症康复', weight:1.8, cost:4.5, rev:5.6, los:40, risk:0.03, four:false,
      note:'45 岁男性，颅脑外伤术后 2 个月，意识模糊，气管切开状态。',
      options:[
        { k:'inp', label:'重症康复病房 2 个月', desc:'需呼吸治疗师、康复治疗师', rev:5.6, cost:4.5, risk:0.03, cmi:0.05, sat:1 },
        { k:'ref', label:'转康复专科医院', desc:'更专业，但会流失病人', rev:1.8, cost:1.0, risk:0.02, cmi:0.01, sat:-2 },
        { k:'out', label:'门诊康复 + 家庭护理', desc:'省钱，效果差', rev:2.0, cost:1.2, risk:0.05, cmi:0, sat:-1 }
      ] },

    { id:'dysphagia', req:'rehab', dept:'rehab', dx:'脑卒中后吞咽障碍', drg:'康复 · 吞咽功能训练', weight:1.1, cost:2.2, rev:3.0, los:20, risk:0.02, four:false,
      note:'70 岁男性，脑梗后饮水呛咳，洼田饮水试验 3 级。',
      options:[
        { k:'train', label:'吞咽功能训练 + 电刺激', desc:'恢复经口进食', rev:3.0, cost:2.2, risk:0.02, cmi:0.02, sat:2 },
        { k:'tube', label:'留置鼻胃管', desc:'简单，但生活质量差', rev:1.8, cost:1.0, risk:0.03, cmi:0, sat:-1 },
        { k:'ref', label:'转诊', desc:'建议转康复专科', rev:0, cost:0, risk:0, rep:-3, sat:-4 }
      ] },

    { id:'vip_surgery', req:'international', dept:'gs', dx:'腹腔镜胆囊切除（特需）', drg:'消化系统 · 腹腔镜胆囊切除', weight:2.4, cost:6.0, rev:12.0, los:6, risk:0.03, four:true,
      note:'企业高管，胆囊结石反复发作，要求特需病房和指定专家。',
      options:[
        { k:'vip', label:'特需病房 + 专家主刀', desc:'自费，不走医保', rev:12.0, cost:6.0, risk:0.03, cmi:0.08, sat:3 },
        { k:'normal', label:'普通病房', desc:'按医保结算', rev:7.5, cost:5.0, risk:0.03, cmi:0.06, sat:0 },
        { k:'ref', label:'转诊', desc:'建议去私立医院', rev:0, cost:0, risk:0, rep:-3, sat:-4 }
      ] }
  ];
  // 病例收入上调 20%，让收治亏损从约 6 万降到 3 万以内（仍为负）
  CASES.forEach(c => c.options.forEach(o => { if (o.rev) o.rev = Math.round(o.rev * 1.2 * 10) / 10; }));

  global.HK_DATA = { DEPTS, BUILDINGS, CASES };
})(typeof window !== 'undefined' ? window : globalThis);
