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
      tech:['关节置换','脊柱内固定','关节镜'], next:'椎间孔镜/机器人辅助', color:'#6A8C4C' },
    { id:'ns', name:'神经外科', cat:'外科', abbr:'神外', beds:60, docs:20, nurses:38, cmi:1.68, alos:10.2, op:240, out:42, rev:70, four:0.55,
      tech:['开颅','动脉瘤夹闭','神经导航'], next:'脑干肿瘤手术', color:'#5C6E9C' },
    { id:'uro', name:'泌尿外科', cat:'外科', abbr:'泌尿', beds:56, docs:18, nurses:30, cmi:1.22, alos:5.8, op:380, out:44, rev:60, four:0.35,
      tech:['TURP','输尿管软镜','腹腔镜'], next:'机器人辅助前列腺癌根治', color:'#4C9C9C' },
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
    { id:'research', name:'科研教学楼', w:2, d:2, h:2.4, gx:6, gy:6, cost:2600, fixed:false, desc:'实验室、GCP、住培基地', effect:'科研 + 教学' },
    { id:'maternal', name:'妇儿中心', w:2, d:2, h:2.6, gx:8, gy:6, cost:3200, fixed:false, desc:'产科、妇科、儿科、NICU', effect:'妇儿床位 + 分娩量' },
    { id:'cancer', name:'肿瘤中心', w:2, d:2, h:2.2, gx:6, gy:8, cost:2800, fixed:false, desc:'日间化疗、放疗、核医学', effect:'肿瘤收入 + CMI' },
    { id:'rehab', name:'康复中心', w:2, d:2, h:1.4, gx:0, gy:8, cost:1800, fixed:false, desc:'康复、安宁疗护、医养', effect:'康复床位 + 满意度' },
    { id:'international', name:'国际医疗部', w:2, d:2, h:1.8, gx:3, gy:8, cost:4200, fixed:false, desc:'特需门诊、VIP 病房', effect:'高收入，低医保依赖' }
  ];

  /* 重点病例：每周抽 3 个让玩家决策 */
  const CASES = [
    { id:'ami', dept:'cardio', dx:'急性非 ST 段抬高型心肌梗死', drg:'循环系统 · 经皮冠状动脉介入', weight:1.86, cost:4.2, rev:6.0, los:5, risk:0.04, four:true,
      note:'68 岁男性，合并糖尿病、高血压，肌钙蛋白升高。',
      options:[
        { k:'pci', label:'急诊 PCI', desc:'开通血管，收治心内科，占用导管室', rev:6.0, cost:3.4, risk:0.04, cmi:0.03, sat:1 },
        { k:'med', label:'药物保守', desc:'抗凝 + 他汀，观察 48 小时', rev:2.8, cost:1.1, risk:0.09, cmi:-0.01, sat:-1 },
        { k:'ref', label:'转上级医院', desc:'规避风险，但患者会记住', rev:0, cost:0, risk:0, rep:-2, sat:-4 }
      ] },
    { id:'cerebral', dept:'neuro', dx:'急性前循环大血管闭塞性脑梗死', drg:'神经系统 · 脑血管介入', weight:2.10, cost:5.6, rev:7.8, los:11, risk:0.06, four:true,
      note:'72 岁女性，发病 3.5 小时，NIHSS 14 分。',
      options:[
        { k:'thromb', label:'静脉溶栓 + 取栓', desc:'卒中中心绿色通道全开', rev:7.8, cost:4.6, risk:0.06, cmi:0.05, sat:2 },
        { k:'thromb2', label:'仅静脉溶栓', desc:'条件有限，先溶栓观察', rev:3.2, cost:1.4, risk:0.08, cmi:0.0, sat:0 },
        { k:'ref', label:'转诊', desc:'超过时间窗风险', rev:0, cost:0, risk:0.01, rep:-3, sat:-5 }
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
        { k:'ref', label:'转诊', desc:'床满了，建议去分院', rev:0, cost:0, risk:0, rep:-2, sat:-4 }
      ] },
    { id:'crc', dept:'gs', dx:'乙状结肠癌（T3N1M0）', drg:'消化系统 · 腹腔镜结肠癌根治', weight:2.36, cost:7.4, rev:8.6, los:9, risk:0.05, four:true,
      note:'65 岁男性，肠镜确诊，无远处转移。',
      options:[
        { k:'lap', label:'腹腔镜根治术', desc:'微创，术后快速康复', rev:8.6, cost:5.4, risk:0.05, cmi:0.06, sat:1 },
        { k:'open', label:'开腹手术', desc:'更稳妥，住院日略长', rev:7.2, cost:4.8, risk:0.04, cmi:0.02, sat:0 },
        { k:'neo', label:'先新辅助化疗', desc:'降期后再手术', rev:5.0, cost:3.6, risk:0.02, cmi:0.04, sat:0 }
      ] },
    { id:'lung', dept:'cts', dx:'右肺上叶腺癌（cT2aN0M0）', drg:'呼吸系统 · 胸腔镜肺叶切除', weight:2.58, cost:7.8, rev:9.2, los:8, risk:0.05, four:true,
      note:'58 岁女性，体检发现，肺功能可耐受。',
      options:[
        { k:'vats', label:'胸腔镜肺叶切除', desc:'淋巴结清扫，术后辅助化疗', rev:9.2, cost:5.8, risk:0.05, cmi:0.08, sat:1 },
        { k:'seg', label:'肺段切除', desc:'保留肺功能，根治性略弱', rev:7.4, cost:4.6, risk:0.04, cmi:0.03, sat:1 },
        { k:'ref', label:'转诊', desc:'胸外科床位紧张', rev:0, cost:0, risk:0, rep:-3, sat:-5 }
      ] },
    { id:'cataract', dept:'ophth', dx:'老年性白内障（双眼）', drg:'眼 · 白内障超声乳化', weight:0.92, cost:0.9, rev:1.6, los:1, risk:0.01, four:false,
      note:'74 岁女性，视力 0.2，日间手术候选。',
      options:[
        { k:'day', label:'日间手术', desc:'当天出院，周转快', rev:1.6, cost:0.5, risk:0.01, cmi:0.01, sat:2 },
        { k:'in', label:'住院手术', desc:'观察一晚，患者更安心', rev:2.1, cost:0.8, risk:0.01, cmi:0.0, sat:1 },
        { k:'ref', label:'转诊', desc:'排队到三个月后', rev:0, cost:0, risk:0, rep:-1, sat:-3 }
      ] },
    { id:'preg', dept:'obgyn', dx:'妊娠期高血压疾病（重度子痫前期）', drg:'妊娠 · 剖宫产', weight:1.62, cost:2.6, rev:3.4, los:6, risk:0.05, four:false,
      note:'31 岁初产妇，34 周，血压 160/110。',
      options:[
        { k:'cs', label:'急诊剖宫产', desc:'产科、麻醉、新生儿科待命', rev:3.4, cost:1.8, risk:0.05, cmi:0.03, sat:2 },
        { k:'obs', label:'期待治疗', desc:'促胎肺成熟，严密监护', rev:2.2, cost:1.2, risk:0.07, cmi:0.01, sat:0 },
        { k:'ref', label:'转诊', desc:'母婴安全，一票否决', rev:0, cost:0, risk:0.02, rep:-6, sat:-6 }
      ] },
    { id:'append', dept:'gs', dx:'急性化脓性阑尾炎', drg:'消化系统 · 腹腔镜阑尾切除', weight:1.08, cost:1.8, rev:2.4, los:3, risk:0.02, four:false,
      note:'24 岁男性，右下腹痛 12 小时，发热 38.6℃。',
      options:[
        { k:'lap', label:'急诊腹腔镜', desc:'夜间加台，占用手术间', rev:2.4, cost:1.0, risk:0.02, cmi:0.0, sat:1 },
        { k:'cons', label:'保守观察', desc:'抗生素治疗，可能穿孔', rev:0.9, cost:0.3, risk:0.06, cmi:-0.01, sat:-1 },
        { k:'ref', label:'转诊', desc:'夜间无床', rev:0, cost:0, risk:0, rep:-1, sat:-3 }
      ] },
    { id:'copd', dept:'resp', dx:'慢性阻塞性肺疾病急性加重', drg:'呼吸系统 · 慢阻肺急性加重', weight:1.18, cost:1.9, rev:2.6, los:8, risk:0.03, four:false,
      note:'70 岁男性，吸烟 40 年，Ⅱ 型呼吸衰竭。',
      options:[
        { k:'nicu', label:'无创通气 + 收治', desc:'呼吸科加床', rev:2.6, cost:1.2, risk:0.03, cmi:0.01, sat:1 },
        { k:'icu', label:'直接入 ICU', desc:'占 ICU 床，费用高', rev:4.2, cost:2.6, risk:0.02, cmi:0.05, sat:0 },
        { k:'ref', label:'转诊', desc:'呼吸科没床', rev:0, cost:0, risk:0, rep:-2, sat:-4 }
      ] },
    { id:'leukemia', dept:'hema', dx:'急性髓系白血病（M2）', drg:'血液系统 · 化疗', weight:2.80, cost:8.6, rev:10.2, los:21, risk:0.08, four:false,
      note:'46 岁女性，初诊，需诱导化疗。',
      options:[
        { k:'chemo', label:'标准诱导化疗', desc:'层流床紧张，需协调', rev:10.2, cost:6.8, risk:0.08, cmi:0.1, sat:1 },
        { k:'chemo2', label:'减量化疗', desc:'耐受性更好，缓解率略低', rev:7.6, cost:4.8, risk:0.05, cmi:0.04, sat:0 },
        { k:'ref', label:'转诊', desc:'移植中心更合适', rev:0, cost:0, risk:0, rep:-2, sat:-3 }
      ] },
    { id:'thyroid', dept:'gs', dx:'甲状腺乳头状癌', drg:'内分泌 · 甲状腺癌根治', weight:1.42, cost:2.8, rev:3.6, los:4, risk:0.02, four:false,
      note:'39 岁女性，超声 TI-RADS 5，穿刺确诊。',
      options:[
        { k:'op', label:'甲状腺全切 + 中央区清扫', desc:'术中喉返神经监测', rev:3.6, cost:1.9, risk:0.02, cmi:0.02, sat:1 },
        { k:'op2', label:'腺叶切除', desc:'创伤小，可能需二次手术', rev:2.8, cost:1.4, risk:0.03, cmi:0.0, sat:0 },
        { k:'ref', label:'转诊', rev:0, cost:0, risk:0, rep:-1, sat:-2 }
      ] },
    { id:'stone', dept:'uro', dx:'输尿管上段结石伴肾积水', drg:'泌尿系统 · 输尿管镜碎石', weight:1.12, cost:1.6, rev:2.2, los:3, risk:0.02, four:false,
      note:'45 岁男性，绞痛反复，结石 1.2cm。',
      options:[
        { k:'urs', label:'输尿管软镜碎石', desc:'微创，当日或次日出院', rev:2.2, cost:1.0, risk:0.02, cmi:0.01, sat:2 },
        { k:'eswl', label:'体外碎石', desc:'门诊治疗，可能需多次', rev:1.1, cost:0.4, risk:0.01, cmi:-0.01, sat:1 },
        { k:'ref', label:'转诊', rev:0, cost:0, risk:0, rep:0, sat:-2 }
      ] },
    { id:'depression', dept:'psych', dx:'重度抑郁发作伴自杀意念', drg:'精神 · 抑郁障碍', weight:0.96, cost:1.2, rev:1.6, los:21, risk:0.04, four:false,
      note:'22 岁女性，家属陪同，有明确计划。',
      options:[
        { k:'ward', label:'收治封闭病房', desc:'安全，但床位紧张', rev:1.6, cost:0.8, risk:0.02, cmi:0.01, sat:1 },
        { k:'out', label:'门诊 + 随访', desc:'家属签知情同意', rev:0.4, cost:0.1, risk:0.08, cmi:-0.01, sat:-1 },
        { k:'ref', label:'转精神专科医院', desc:'更专业，但家属不理解', rev:0, cost:0, risk:0, rep:-1, sat:-3 }
      ] },
    { id:'dialysis', dept:'nephro', dx:'慢性肾脏病 5 期（尿毒症）', drg:'泌尿系统 · 血液透析', weight:1.30, cost:2.2, rev:2.8, los:12, risk:0.03, four:false,
      note:'56 岁男性，需建立长期血管通路。',
      options:[
        { k:'avf', label:'动静脉内瘘成形', desc:'为长期透析做准备', rev:2.8, cost:1.2, risk:0.03, cmi:0.02, sat:1 },
        { k:'cvc', label:'临时置管', desc:'快，但感染风险高', rev:1.6, cost:0.8, risk:0.05, cmi:0.0, sat:0 },
        { k:'ref', label:'转诊', rev:0, cost:0, risk:0, rep:-1, sat:-2 }
      ] },
    { id:'hipfx', dept:'ortho', dx:'腰椎间盘突出症（L4/5）', drg:'肌肉骨骼系统 · 脊柱融合', weight:1.88, cost:5.8, rev:7.2, los:7, risk:0.04, four:true,
      note:'48 岁男性，保守治疗 3 个月无效，下肢放射痛。',
      options:[
        { k:'fusion', label:'椎间孔镜/微创融合', desc:'技术成熟，周转快', rev:7.2, cost:4.0, risk:0.04, cmi:0.04, sat:2 },
        { k:'open', label:'开放融合', desc:'适应证更广，创伤大', rev:6.2, cost:3.6, risk:0.05, cmi:0.02, sat:0 },
        { k:'ref', label:'转诊', rev:0, cost:0, risk:0, rep:-1, sat:-2 }
      ] }
  ];

  global.HK_DATA = { DEPTS, BUILDINGS, CASES };
})(typeof window !== 'undefined' ? window : globalThis);
