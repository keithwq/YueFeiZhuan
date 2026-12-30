/**
 * SPEC-114 / SPEC-111: RPG 场景对话引擎、舒缓呼吸节拍、潜台词演出与四字刺字仪式
 * - 遵循真实人类阅读心理与多日生活留白：先立平常日子与家常温情，再看乱世撕碎安稳，彻底杜绝任务简报体压缩句
 * - 呼吸感变速（PACE_PROFILES）：brisk / natural / solemn / impact 四档舒缓语速与留白停顿
 * - 真·乒乓对手戏（严禁 NPC 连续霸麦超过 1 拍）、第一人称「我」、主角隐藏冗余名牌、姿态表情差分与器物特写
 */

export const PACE_PROFILES = Object.freeze({
  brisk: { id: 'brisk', charMs: 22, postDelayMs: 120 },
  natural: { id: 'natural', charMs: 34, postDelayMs: 240 },
  solemn: { id: 'solemn', charMs: 56, postDelayMs: 560 },
  impact: { id: 'impact', charMs: 18, postDelayMs: 420 }
});

export const INTRO_REEL_BEATS = Object.freeze([
  {
    id: 'intro_1',
    seal: '靖康',
    backdropSrc: './assets/map/qianli_jiangshan_corridor_hd.jpg',
    panClass: 'intro-pan-right',
    durationMs: 3600,
    text: '大宋靖康元年，千里江山犹在锦绣画卷之中。'
  },
  {
    id: 'intro_2',
    seal: '汴京',
    backdropSrc: './assets/scenes/scene_fanlou_pavilion.webp',
    panClass: 'intro-zoom-in',
    durationMs: 3600,
    text: '汴京樊楼彻夜笙歌，却无人听见塞北冰河已裂。'
  },
  {
    id: 'intro_3',
    seal: '霜起',
    backdropSrc: './assets/prologue/bg_tangyin_frost_lane.jpg',
    panClass: 'intro-pan-left',
    durationMs: 3600,
    text: '山河未碎之前，一切皆始于黄河之北一处寒村。'
  }
]);

/**
 * 慈母刺字四步交互式仪式数据（由玩家亲手一拍一字承针落墨，彻底废除自动弹字）
 */
export const TATTOO_RITUAL_STEPS = Object.freeze([
  {
    index: 0,
    char: '尽',
    buttonLabel: '承针定「尽」字',
    motherLine: '「鹏举，忍着些——这一针，是让你凡事竭尽心力，莫负苍生。」',
    innerVow: '冰凉针尖刺破脊背，我咬紧牙关，一动不动。',
    sfxCue: 'bamboo_slip_tick',
    paceProfile: 'solemn'
  },
  {
    index: 1,
    char: '忠',
    buttonLabel: '承针定「忠」字',
    motherLine: '「世道浑浊，奸佞当道——你只须守住胸中一点赤诚忠胆。」',
    innerVow: '醋墨渗入肌肤，滚烫如火，却烧得胸口愈发清明。',
    sfxCue: 'bamboo_slip_tick',
    paceProfile: 'solemn'
  },
  {
    index: 2,
    char: '报',
    buttonLabel: '承针定「报」字',
    motherLine: '「你自幼吃汤阴井水长大，如今河北父老流离，当思图报。」',
    innerVow: '油灯在母亲颤抖的手影下摇曳，我听见她极轻地吸了一口气。',
    sfxCue: 'bamboo_slip_tick',
    paceProfile: 'solemn'
  },
  {
    index: 3,
    char: '国',
    buttonLabel: '承针定「国」字',
    motherLine: '「最后一字落成——从今往后，你便不只是娘一个人的孩儿了。」',
    innerVow: '墨针落背，四字入骨，山河重担自此由我一肩挑起。',
    sfxCue: 'bronze_zheng_gong',
    paceProfile: 'solemn'
  }
]);

const ZHOUTONG_DAY1_OUTRO_BEATS = [
  {
    id: 'zt_master_praise',
    kind: 'dialogue',
    paceProfile: 'solemn',
    backdropOverride: 'zhoutong_sparring',
    focusSide: 'right',
    leftVisible: true,
    rightVisible: true,
    leftPose: 'spear',
    speaker: '周同',
    text: '「肯吃亏，又能在吃亏里立刻转念，比那些只背死招的强出不少。」'
  },
  {
    id: 'zt_yue_reflect',
    kind: 'dialogue',
    paceProfile: 'natural',
    backdropOverride: 'zhoutong_sparring',
    focusSide: 'left',
    leftVisible: true,
    rightVisible: true,
    leftPose: 'spear',
    isSelf: true,
    hideSpeakerLabel: true,
    text: '「弟子方才一枪落空，才明白师父常说『眼观来势，不逞匹夫之勇』。」'
  },
  {
    id: 'zt_master_homework',
    kind: 'dialogue',
    paceProfile: 'natural',
    backdropOverride: 'zhoutong_sparring',
    focusSide: 'right',
    leftVisible: true,
    rightVisible: true,
    leftPose: 'spear',
    speaker: '周同',
    text: '「这三势先记在心里细细温习，把家里托付的盐米办妥罢——过几日再来草堂，老夫另有话与你说。」'
  },
  {
    id: 'zt_yue_farewell',
    kind: 'dialogue',
    paceProfile: 'natural',
    backdropOverride: 'zhoutong_sparring',
    focusSide: 'left',
    leftVisible: true,
    rightVisible: true,
    leftPose: 'spear',
    isSelf: true,
    hideSpeakerLabel: true,
    text: '「是，弟子记下了，告辞老先生。」'
  }
];

export const DIALOGUE_SCENES = Object.freeze({
  // 1. 第一日（十一月初一）寒晨 · 乱世叩问流「岳家茅舍寒晨入戏段」（SPEC-153）
  cottage_dawn: [
    {
      id: 'cottage_curtain',
      kind: 'curtain',
      paceProfile: 'solemn',
      stagePhase: 'buildup',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      curtainSeal: '靖康',
      curtainTitle: '相州汤阴 · 永和乡',
      curtainSub: '靖康元年冬，金骑渡河的急报已顺北风吹过汤阴。'
    },
    {
      id: 'buildup_frost_outside',
      kind: 'narration',
      paceProfile: 'solemn',
      stagePhase: 'buildup',
      backdropOverride: 'tangyin_village',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '昨夜三更，一队河北流民踏霜南逃，把破城哭声留在了村口官道。'
    },
    {
      id: 'buildup_cottage_lamp',
      kind: 'narration',
      paceProfile: 'natural',
      stagePhase: 'buildup',
      backdropOverride: 'cottage_dawn',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '五更未明，岳家茅舍破窗透风，案头豆灯却亮了整宿。'
    },
    {
      id: 'self_porridge',
      kind: 'dialogue',
      paceProfile: 'solemn',
      stagePhase: 'self',
      backdropOverride: 'cottage_dawn',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: false,
      leftPose: 'unarmed',
      isSelf: true,
      hideSpeakerLabel: true,
      isInnerThought: true,
      text: '河北真要守不住了，我缩在这间土屋里，还能躲过今冬么？'
    },
    {
      id: 'self_spear',
      kind: 'dialogue',
      paceProfile: 'natural',
      stagePhase: 'self',
      backdropOverride: 'cottage_dawn',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: false,
      leftPose: 'unarmed',
      propCutIn: 'white_wax_spear',
      isSelf: true,
      hideSpeakerLabel: true,
      isInnerThought: true,
      text: '昨夜听见官道上流民哭嚎，我攥着这根自削的练功旧木杆，虎口勒得生疼。'
    },
    {
      id: 'self_vow',
      kind: 'dialogue',
      paceProfile: 'solemn',
      stagePhase: 'self',
      backdropOverride: 'cottage_dawn',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: false,
      leftPose: 'unarmed',
      propCutIn: 'white_wax_spear',
      isSelf: true,
      hideSpeakerLabel: true,
      isInnerThought: true,
      text: '可空有一身蛮力远远不够，连周老先生外院那关我都还没闯过去。'
    },
    {
      id: 'mother_stitch_coins',
      kind: 'narration',
      interactiveProp: 'receive_coins',
      paceProfile: 'solemn',
      stagePhase: 'mother',
      backdropOverride: 'cottage_dawn',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      propCutIn: 'copper_coin_pouch',
      text: '母亲默不作声，将攒了一冬的三百文铜钱系紧布袋，重重按进我掌心。'
    },
    {
      id: 'mother_speak_1',
      kind: 'dialogue',
      paceProfile: 'solemn',
      stagePhase: 'mother',
      backdropOverride: 'cottage_dawn',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      speaker: '母亲',
      text: '「鹏举，昨夜村外流民哭喊，娘听见你一夜没合眼。」'
    },
    {
      id: 'yue_cottage_chat_1',
      kind: 'dialogue',
      paceProfile: 'natural',
      stagePhase: 'mother',
      backdropOverride: 'cottage_dawn',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「娘，听逃难的人说，金人游骑已经快摸到相州北境了。」'
    },
    {
      id: 'mother_speak_2',
      kind: 'dialogue',
      paceProfile: 'solemn',
      stagePhase: 'mother',
      backdropOverride: 'cottage_dawn',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      speaker: '母亲',
      text: '「真到了山河倾覆那天，这根练功木杆你是打算留着看家，还是提着出乡？」'
    },
    {
      id: 'cottage_choice',
      kind: 'choice',
      paceProfile: 'natural',
      stagePhase: 'mother',
      backdropOverride: 'cottage_dawn',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      isSelf: true,
      hideSpeakerLabel: true,
      promptSpeaker: '母亲',
      promptText: '「真到了山河倾覆那天，这根练功木杆你是打算留着看家，还是提着出乡？」',
      actionType: 'cottage',
      choices: [
        {
          id: 'border_vow',
          priority: 'primary',
          intentTitle: '提枪北上迎敌',
          spokenLine: '「金骑若真渡河，我总不能缩在茅檐下等死，我想练好枪去挡住他们。」',
          reply: '「金骑若真渡河，我总不能缩在茅檐下等死，我想练好枪去挡住他们。」',
          followup: '「你这股血性娘早看穿了，可蛮干只是送命，先去周老先生院里练成真本事。」'
        },
        {
          id: 'filial_vow',
          intentTitle: '练枪护母守乡',
          spokenLine: '「黄河若破，汤阴哪还有安稳灶台——我练枪，先护住娘和这方乡邻。」',
          reply: '「黄河若破，汤阴哪还有安稳灶台——我练枪，先护住娘和这方乡邻。」',
          followup: '「护家与护国原是一回事，去周老先生草堂把下盘扎稳，莫负这身力气。」'
        },
        {
          id: 'provide_vow',
          intentTitle: '谋生探明世局',
          spokenLine: '「世道将乱，我先去镇上挣盘缠、探北边虚实，绝不让娘跟着挨饿。」',
          reply: '「世道将乱，我先去镇上挣盘缠、探北边虚实，绝不让娘跟着挨饿。」',
          followup: '「乱世先立脚跟是对的，先去周老先生院里点过晨卯，再去镇上谋生探风声。」'
        }
      ]
    },
    {
      id: 'cottage_yue_reply',
      kind: 'dialogue',
      paceProfile: 'natural',
      stagePhase: 'mother',
      backdropOverride: 'cottage_dawn',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      isSelf: true,
      hideSpeakerLabel: true,
      dynamicText: 'reply'
    },
    {
      id: 'cottage_mother_sendoff',
      kind: 'dialogue',
      paceProfile: 'solemn',
      stagePhase: 'mother',
      backdropOverride: 'cottage_dawn',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      speaker: '母亲',
      dynamicText: 'followup'
    }
  ],

  // 2. 第一日晨曦（可选发小闲话）：村口枯树与牛皋打柴叙旧，立住寻常故土情谊
  village_day1_chat: [
    {
      id: 'v1_establish',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '村口枯树下霜气未散，牛皋正搓着冻红的手哈白气，脚边靠着一担刚砍好的干柴。'
    },
    {
      id: 'v1_niu_greet',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightExpr: 'cheerful',
      speaker: '牛皋',
      text: '「鹏举起得早啊！我刚去坡上打了担柴，看你拎着木枪，又往周老先生那儿去？」'
    },
    {
      id: 'v1_yue_reply',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightExpr: 'cheerful',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「嗯，昨日马步还晃着，今早趁天冷再去讨教几招。」'
    },
    {
      id: 'v1_niu_invite',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightExpr: 'cheerful',
      speaker: '牛皋',
      text: '「你这股轴劲我可比不了——回头去集市换盐若顺路，咱们在茶棚外喝碗热枣汤！」'
    },
    {
      id: 'v1_choice',
      kind: 'choice',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightExpr: 'cheerful',
      isSelf: true,
      hideSpeakerLabel: true,
      actionType: 'village-day1',
      choices: [
        {
          id: 'promise_tea',
          seal: '应约',
          tone: 'celadon',
          intentTitle: '应下热枣汤',
          subNote: '约好午市茶棚外碰头',
          reply: '「一言为定，练完枪我便去集市茶棚寻你。」'
        },
        {
          id: 'tease_niugao',
          seal: '打趣',
          tone: 'amber',
          intentTitle: '笑他偷懒躲课',
          subNote: '打趣牛皋那担柴太轻',
          reply: '「你那担柴还没我半个时辰扎马费劲，待会儿枣汤钱可归你。」'
        }
      ]
    },
    {
      id: 'v1_yue_chosen',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightExpr: 'cheerful',
      isSelf: true,
      hideSpeakerLabel: true,
      dynamicText: 'reply'
    }
  ],

  // 3. 第一日晨曦 · 周同草堂见礼与初试后留课（聚焦师徒磨砺，尚不草率赠枪）
  zhoutong_intro: [
    {
      id: 'zt_yard_establish',
      kind: 'narration',
      paceProfile: 'solemn',
      backdropOverride: 'zhoutong_sparring',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '推开草堂柴门，枯松寒梅下，青衫长者正负手立于雪地，听见脚步声也不回头。'
    },
    {
      id: 'zt_master_greet',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'zhoutong_sparring',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      speaker: '周同',
      text: '「脚跟落雪声还是太重——鹏举，冬日练枪最忌心浮气躁。」'
    },
    {
      id: 'zt_yue_bow',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'zhoutong_sparring',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「弟子知错，昨日收枪急了些，请老先生试我下盘。」'
    },
    {
      id: 'zt_master_cue',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'zhoutong_sparring',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      speaker: '周同',
      text: '「好，先把你练了一冬的那记直刺递过来，让老夫看看斤两。」'
    }
  ],

  zhoutong_outro: ZHOUTONG_DAY1_OUTRO_BEATS,
  zhoutong_day1_outro: ZHOUTONG_DAY1_OUTRO_BEATS,

  zhoutong_revisit: [
    {
      id: 'zt_revisit_master',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'zhoutong_sparring',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      speaker: '周同',
      text: '「三招枪意既通，回家先把今日盐米办妥罢——过几日再来听老夫吩咐。」'
    },
    {
      id: 'zt_revisit_yue',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'zhoutong_sparring',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「弟子记下了，告辞老先生。」'
    }
  ],

  // 4. 第一日午时 · 汤阴集市：先听粮价暗涨，再遇县衙恶差借军需克扣，事后留出牛皋与街坊余韵
  tangyin_market: [
    {
      id: 'market_establish',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_market',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '午时汤阴粮行茶棚外人声比往常躁乱。街坊正窃窃私语近来粗盐涨价，一名佩铁尺的县衙恶差却一脚踩住了老农的米袋。'
    },
    {
      id: 'market_bailiff_bark',
      kind: 'dialogue',
      paceProfile: 'brisk',
      backdropOverride: 'tangyin_market',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightActorRole: 'bailiff',
      speaker: '县衙恶差',
      text: '「北边风声紧，县里急征军粮！尔等庄户糙米一律按半价折收，少废话！」'
    },
    {
      id: 'market_yue_challenge',
      kind: 'dialogue',
      paceProfile: 'brisk',
      backdropOverride: 'tangyin_market',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightActorRole: 'bailiff',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「军需公文何在？你这杆官斗秤尾压得偏沉，分明是借风声私吞民粮！」'
    },
    {
      id: 'market_bailiff_threat',
      kind: 'dialogue',
      paceProfile: 'impact',
      backdropOverride: 'tangyin_market',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightActorRole: 'bailiff',
      speaker: '县衙恶差',
      text: '「好个不知死活的乡下小子，再敢多嘴，连你怀里这袋米一并拿去充公！」'
    },
    {
      id: 'market_choice',
      kind: 'choice',
      paceProfile: 'brisk',
      backdropOverride: 'tangyin_market',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightActorRole: 'bailiff',
      isSelf: true,
      hideSpeakerLabel: true,
      actionType: 'market',
      choices: [
        {
          id: 'reason',
          seal: '验秤',
          tone: 'celadon',
          intentTitle: '当街拆秤',
          subNote: '亲手验看官斗破绽',
          reply: '「且慢动粗！请满座乡亲近前，咱们当场查验你这杆官斗！」'
        },
        {
          id: 'spear',
          seal: '亮枪',
          tone: 'cinnabar',
          intentTitle: '执枪较量',
          subNote: '挺枪与恶差过招',
          reply: '「血汗糙米岂容强夺，你手里的铁尺若硬，便试过我这杆木枪！」'
        },
        {
          id: 'silver',
          seal: '护邻',
          tone: 'amber',
          intentTitle: '掏八十文息事',
          subNote: '自掏铜钱莫累乡邻',
          reply: '「莫连累茶棚街坊，这八十文铜钱拿去，按市价称足粗盐姜枣！」'
        }
      ]
    },
    {
      id: 'market_yue_reply',
      kind: 'dialogue',
      paceProfile: 'brisk',
      backdropOverride: 'tangyin_market',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightActorRole: 'bailiff',
      isSelf: true,
      hideSpeakerLabel: true,
      dynamicText: 'reply'
    },
    {
      id: 'market_outcome',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_market',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      dynamicText: 'followup'
    },
    {
      id: 'market_aftermath_niu',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_market',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightActorRole: 'niu_gao',
      rightExpr: 'cheerful',
      speaker: '牛皋',
      text: '「痛快！茶棚掌柜多塞了把老姜给你。日头西斜了，快把盐姜提回家交与伯母，莫叫她惦记！」'
    }
  ],

  // 集市 1v1 执枪慑恶差战后实景剧情承接（严格遵守胜局直连剧情，告别空跳转）
  market_duel_aftermath_win: [
    {
      id: 'mkt_duel_win_nar',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_market',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '一杆练武木枪磕飞恶差铁尺，街坊茶客齐声叫好；那县衙恶吏捂着手腕仓皇逃出长街，临走却阴狠记下了你的相貌。'
    },
    {
      id: 'mkt_duel_win_niu',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_market',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightActorRole: 'niu_gao',
      rightExpr: 'cheerful',
      speaker: '牛皋',
      text: '「痛快！满街父老都瞧见你的手段了——茶棚掌柜刚称足粗盐老姜塞进袋里，趁暮色未沉，快先提回家交与伯母，乡里也正盼着你出头立杆公秤呢！」'
    }
  ],

  market_duel_aftermath_loss: [
    {
      id: 'mkt_duel_loss_nar',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_market',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '乱战中肩头挨了一记铁尺，你仍横枪死死护住脚下糙米袋不退半步；牛皋抄起扁担大喝冲进人群，满街乡亲齐声叱骂，恶差见势不妙只得灰溜溜退走。'
    },
    {
      id: 'mkt_duel_loss_niu',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_market',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightActorRole: 'niu_gao',
      rightExpr: 'angry',
      speaker: '牛皋',
      text: '「好兄弟，没叫那厮抢走一粒米！掌柜已照足分量换好粗盐老姜——先提回家交与伯母，往后咱们还得把村里桩功与保甲立起来！」'
    }
  ],

  // 集市「当街拆秤」实景破绽点破 + 事后余韵
  market_reason_inspect: [
    {
      id: 'market_inspect_clue',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_market',
      focusSide: 'none',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightActorRole: 'bailiff',
      text: '恶差护着木斗后退半步，斗底隐约泛着暗沉铅色，秤杆却仍挂着县衙火印。'
    },
    {
      id: 'market_inspect_choice',
      kind: 'choice',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_market',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightActorRole: 'bailiff',
      isSelf: true,
      hideSpeakerLabel: true,
      actionType: 'market-proof',
      choices: [
        {
          id: 'lead_bottom',
          seal: '拆铅',
          tone: 'gold',
          intentTitle: '掀翻官斗验底铅',
          subNote: '当众揭穿斗底灌铅铁证',
          reply: '「大伙儿睁眼瞧瞧！这官斗底下灌了三斤黑铅，一斗活生生克扣三升！」'
        },
        {
          id: 'price_argue',
          seal: '质问',
          tone: 'celadon',
          intentTitle: '斥责无文硬征',
          subNote: '逼其出示相州征粮公文',
          reply: '「既称奉相州之命征粮，把盖着州印的公文亮给乡亲们看！」'
        }
      ]
    },
    {
      id: 'market_proof_reply',
      kind: 'dialogue',
      paceProfile: 'impact',
      backdropOverride: 'tangyin_market',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightActorRole: 'bailiff',
      isSelf: true,
      hideSpeakerLabel: true,
      dynamicText: 'reply'
    },
    {
      id: 'market_proof_outcome',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_market',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      dynamicText: 'followup'
    },
    {
      id: 'market_proof_aftermath_niu',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_market',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightActorRole: 'niu_gao',
      rightExpr: 'cheerful',
      speaker: '牛皋',
      text: '「哈哈，你掀翻黑铅斗那一下，全街坊都拍肿了巴掌！快提着盐姜回茅舍报平安罢！」'
    }
  ],

  market_early: [
    {
      id: 'mkt_early_establish',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'market_early',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '晨雾锁着汤阴半条土街，粮行盐铺的门板尚只卸了一半，木斗铜秤还挂在檐下未曾开张。'
    },
    {
      id: 'mkt_early_keeper',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'market_early',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightActorRole: 'refugee',
      speaker: '盐铺老掌柜',
      text: '「是岳家小哥呀！早雾还未散，粗盐老姜得等日头上了竿才开秤。清早见周老先生在雪院里扫桩候你，快莫误了老人家的晨课！」'
    },
    {
      id: 'mkt_early_yue',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'market_early',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightActorRole: 'refugee',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「多谢老伯提点。我这便先去周老先生草堂习枪，待午时日暖再来替娘亲称盐。」'
    }
  ],

  market_revisit: [
    {
      id: 'mkt_revisit_line',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_market',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '茶棚外盐米已归于平价，乡亲见我走过皆纷纷颔首致意。'
    }
  ],

  // 5. 第一日暮色 · 提盐姜归家交母、喝热汤夜话并安歇跨日（立住「平静的故土与家」）
  cottage_deliver_salt: [
    {
      id: 'salt_home_establish',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'cottage_dawn',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '残阳落尽，汤阴村巷飘起淡淡炊烟。我提着换妥的粗盐与老姜，推开了自家吱呀作响的柴扉。'
    },
    {
      id: 'salt_mother_greet',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'cottage_dawn',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      speaker: '母亲',
      text: '「回来啦？外头起风了，快把灶上温着的姜汤端来暖暖手。」'
    },
    {
      id: 'salt_yue_report',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'cottage_dawn',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「娘，盐姜都称足了，没叫粮行短斤两。今日周老先生也夸我下盘稳了些。」'
    },
    {
      id: 'salt_mother_wish',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'cottage_dawn',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      speaker: '母亲',
      text: '「稳了就好……方才井边婶子说今年冬冷得格外早，娘不图别的，只盼咱娘俩平平安安过完这冬。」'
    },
    {
      id: 'salt_home_choice',
      kind: 'choice',
      paceProfile: 'natural',
      backdropOverride: 'cottage_dawn',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      isSelf: true,
      hideSpeakerLabel: true,
      actionType: 'cottage-salt-sleep',
      choices: [
        {
          id: 'warm_supper',
          seal: '家常',
          tone: 'celadon',
          intentTitle: '陪娘喝汤话家常',
          subNote: '宽慰母亲今冬柴米无忧，早些安歇',
          reply: '「娘宽心，有孩儿在，往后柴米盐姜都不叫娘再操劳。」',
          followup: '「嗯，这碗热汤喝完便早些睡罢，明后日怕是要落雪了。」'
        },
        {
          id: 'tighten_fence',
          seal: '守夜',
          tone: 'amber',
          intentTitle: '先去紧好院外篱笆',
          subNote: '暗暗留意北风异响，护好这座茅舍',
          reply: '「娘先歇下，我去把院外篱笆再捆紧些，免得夜里北风吹透。」',
          followup: '「傻孩子，自己也莫冻着，早些回屋安寝罢。」'
        }
      ]
    },
    {
      id: 'salt_yue_chosen',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'cottage_dawn',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      isSelf: true,
      hideSpeakerLabel: true,
      dynamicText: 'reply'
    },
    {
      id: 'salt_mother_goodnight',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'cottage_dawn',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      speaker: '母亲',
      dynamicText: 'followup'
    },
    {
      id: 'salt_time_passage',
      kind: 'narration',
      paceProfile: 'solemn',
      backdropOverride: 'tangyin_village',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '那一夜灶火余温犹在。只是不过三日后，从真定吹来的寒风，终于把这份安稳彻底撕开了口子。'
    }
  ],

  cottage_visit: [
    {
      id: 'cottage_visit_mother',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'cottage_dawn',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      speaker: '母亲',
      text: '「鹏举回来歇脚了？外头风紧，灶上还温着水。」'
    },
    {
      id: 'cottage_visit_yue',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'cottage_dawn',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'calm',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「娘歇着罢，孩儿这就出门办事去。」'
    }
  ],

  // 6. 数日之后（十一月初四）晨曦 · 村口枯树：河北流民潮打破汤阴宁静
  village_refugees: [
    {
      id: 'refugee_establish',
      kind: 'narration',
      paceProfile: 'solemn',
      backdropOverride: 'tangyin_village',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '三日后晨雾未散，村口枯树下却不再清静——十余名衣衫褴褛的河北父老正瘫坐在雪地里喘息。'
    },
    {
      id: 'refugee_niugao',
      kind: 'dialogue',
      paceProfile: 'brisk',
      backdropOverride: 'tangyin_village',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'angry',
      speaker: '牛皋',
      text: '「鹏举你快来看！他们是从真定一路逃下来的，说前线败了，金骑正往黄河边压！」'
    },
    {
      id: 'refugee_yue_ask',
      kind: 'dialogue',
      paceProfile: 'brisk',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightExpr: 'angry',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「前线真破了？前几日集市里大伙儿还只当是街谈巷议……」'
    },
    {
      id: 'refugee_speak',
      kind: 'dialogue',
      paceProfile: 'impact',
      backdropOverride: 'tangyin_village',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightActorRole: 'refugee',
      speaker: '河北流民',
      text: '「哪是什么巷议啊小哥！村子烧得只剩黑灰，官军跑得比百姓还快，河北……怕是守不住了！」'
    },
    {
      id: 'refugee_choice',
      kind: 'choice',
      paceProfile: 'solemn',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightExpr: 'angry',
      isSelf: true,
      hideSpeakerLabel: true,
      actionType: 'refugee',
      choices: [
        {
          id: 'ask_frontier',
          seal: '探情',
          tone: 'gold',
          intentTitle: '细问金骑路数',
          subNote: '记下河北溃败实情与兵路',
          reply: '「老丈喘口气慢慢说，金骑是从哪条官道南下的？相州城里可曾设防？」'
        },
        {
          id: 'share_coins',
          seal: '济难',
          tone: 'celadon',
          intentTitle: '解囊施三十文',
          subNote: '分与流民买碗热粥暖身',
          reply: '「这三十文铜钱诸位拿去买碗热粥暖身，先垫垫肚子，别冻坏了老人孩子。」'
        }
      ]
    },
    {
      id: 'refugee_reply',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightExpr: 'angry',
      isSelf: true,
      hideSpeakerLabel: true,
      dynamicText: 'reply'
    },
    {
      id: 'refugee_aftermath',
      kind: 'narration',
      paceProfile: 'solemn',
      backdropOverride: 'tangyin_village',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '枯树下压抑的哭声顺着风钻进衣领。想起三日前周老先生说「过几日另有话与我说」，我心头忽地一沉。'
    }
  ],

  village_gate_revisit: [
    {
      id: 'vg_revisit_niu',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightExpr: 'cheerful',
      speaker: '牛皋',
      text: '「鹏举，去周老先生那儿罢，回头午市茶棚见！」'
    },
    {
      id: 'vg_revisit_yue',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightExpr: 'cheerful',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「好，回头见。」'
    }
  ],

  // 7. 十一月初四午时 · 二访周同草堂：闻河朔烽火，恩师郑重赠白蜡木枪托付
  zhoutong_spear_entrust: [
    {
      id: 'zt_entrust_establish',
      kind: 'narration',
      paceProfile: 'solemn',
      backdropOverride: 'zhoutong_sparring',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '再推开草堂柴门，院中积雪未扫。周老先生静静立在檐下，手里横着那杆伴他半生的白蜡木枪。'
    },
    {
      id: 'zt_entrust_open',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'zhoutong_sparring',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      speaker: '周同',
      text: '「村口逃难来的河北父老，你都见过了罢。」'
    },
    {
      id: 'zt_entrust_yue_ask',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'zhoutong_sparring',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「见过了……弟子从未见过那样惨的流民。老先生，这世道当真要大乱了么？」'
    },
    {
      id: 'zt_entrust_offer',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'zhoutong_sparring',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      propCutIn: 'white_wax_spear',
      speaker: '周同',
      text: '「你平日攥着那根自削旧木杆练桩，遇上金骑铁矛一碰便折。老夫这身骨头已上不得马背了——这杆伴我半生的白蜡木枪，今日正式传你。」'
    },
    {
      id: 'zt_entrust_choice',
      kind: 'choice',
      paceProfile: 'solemn',
      backdropOverride: 'zhoutong_sparring',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      propCutIn: 'white_wax_spear',
      isSelf: true,
      hideSpeakerLabel: true,
      actionType: 'spear-entrust',
      choices: [
        {
          id: 'accept_solemn',
          seal: '拜领',
          tone: 'gold',
          intentTitle: '双手拜领恩师之枪',
          subNote: '誓以手中枪护佑河北父老',
          reply: '「弟子拜谢恩师赠枪！此枪在手，定不负师父数载教诲！」',
          followup: '「记住，枪可护一家，亦可护一国。去城门看看风色罢，往后的路要你自己走。」'
        },
        {
          id: 'ask_mentor_stay',
          seal: '牵挂',
          tone: 'celadon',
          intentTitle: '忧心恩师孤身留村',
          subNote: '挂念草堂寒冬与师父安危',
          reply: '「师父既把随身之枪传我，那草堂这边……弟子实在放心不下。」',
          followup: '「老夫在这雪院里活了一辈子，哪儿也不去。倒是你，莫把一身本事烂在屋檐下。」'
        }
      ]
    },
    {
      id: 'zt_entrust_yue_reply',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'zhoutong_sparring',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      poseEquipCue: true,
      isSelf: true,
      hideSpeakerLabel: true,
      dynamicText: 'reply'
    },
    {
      id: 'zt_entrust_master_end',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'zhoutong_sparring',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      speaker: '周同',
      dynamicText: 'followup'
    }
  ],

  // 8. 十一月初四暮色 · 相州土城门风雪贴榜与忠孝挣扎
  city_gate_early: [
    {
      id: 'gate_early_nar',
      kind: 'narration',
      paceProfile: 'solemn',
      backdropOverride: 'edict_dusk',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '相州土城门外车马杂沓，河北南渡的流民与丢盔弃甲的散兵正源源涌入。'
    },
    {
      id: 'gate_early_yue',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'edict_dusk',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: false,
      leftPose: 'fierce',
      isSelf: true,
      hideSpeakerLabel: true,
      isInnerThought: true,
      text: '城头哨卒正焦急望向北边官道，怕是很快便有大事发生。'
    }
  ],

  edict_dusk: [
    {
      id: 'edict_establish',
      kind: 'narration',
      paceProfile: 'impact',
      backdropOverride: 'edict_dusk',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '残阳将相州土城门染得像铁锈。一骑满身冰霜的驿卒策马贴下黄榜，城下顿时鸦雀无声。'
    },
    {
      id: 'edict_niugao_shout',
      kind: 'dialogue',
      paceProfile: 'brisk',
      backdropOverride: 'edict_dusk',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightActorRole: 'niu_gao',
      rightExpr: 'angry',
      showEdictBanner: true,
      speaker: '牛皋',
      text: '「鹏举……你看清那行红字了么？东京留守司急募敢战士，金骑真到黄河渡口了！」'
    },
    {
      id: 'edict_yue_read',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'edict_dusk',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightExpr: 'angry',
      showEdictBanner: true,
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「『凡河北忠义男儿、善射能枪者，皆可揭榜驰援东京』……」'
    },
    {
      id: 'edict_niugao_empathy',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'edict_dusk',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightActorRole: 'niu_gao',
      rightExpr: 'angry',
      showEdictBanner: true,
      speaker: '牛皋',
      text: '「我家里还有哥嫂照应，今晚便去画押。可伯母身子骨弱……你要是不去，兄弟绝不笑话你。」'
    },
    {
      id: 'edict_choice',
      kind: 'choice',
      paceProfile: 'solemn',
      backdropOverride: 'edict_dusk',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightExpr: 'angry',
      isSelf: true,
      hideSpeakerLabel: true,
      showEdictBanner: true,
      actionType: 'edict-resolve',
      choices: [
        {
          id: 'vow_north',
          seal: '赴难',
          tone: 'cinnabar',
          intentTitle: '胸中难安、愿赴国难',
          subNote: '黄河若破则茅舍难全，今晚禀明慈母',
          reply: '「伯远，若黄河真破了，汤阴这间茅舍又能安稳几日？待我今晚亲口禀明慈母，同你去汴京！」'
        },
        {
          id: 'filial_torn',
          seal: '两难',
          tone: 'amber',
          intentTitle: '忠孝两难、先问母心',
          subNote: '挂念孤母难舍，先归家看娘再决断',
          reply: '「我心里像压着块石头……家里唯独娘一人，今晚先回去看看娘，再作决断。」'
        }
      ]
    },
    {
      id: 'edict_yue_reply',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'edict_dusk',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightExpr: 'angry',
      showEdictBanner: true,
      isSelf: true,
      hideSpeakerLabel: true,
      dynamicText: 'reply'
    },
    {
      id: 'edict_aftermath',
      kind: 'narration',
      paceProfile: 'solemn',
      backdropOverride: 'edict_dusk',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '晚风吹得黄榜猎猎作响。牛皋重重拍了拍我肩头，没再催促，只在雪地里目送我慢慢往永和乡走去。'
    }
  ],

  city_gate_after_edict: [
    {
      id: 'gate_after_line',
      kind: 'narration',
      paceProfile: 'solemn',
      backdropOverride: 'edict_dusk',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '《大宋募敢战士榜》在晚风中猎猎作响，回岳家茅舍辞别慈母，便可启程赴汴。'
    }
  ],

  // 9. 十一月初四子夜 · 柴扉外雪地徘徊 → 豆灯下不言自明 → 无缝衔接四步亲手落针刺字
  tattoo_night: [
    {
      id: 'tattoo_door_hesitate',
      kind: 'narration',
      paceProfile: 'solemn',
      backdropOverride: 'tangyin_village',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '子夜风雪愈紧。我背着白蜡木枪立在自家柴扉外，望着窗纸透出的那点豆灯，手抬了两次，竟不敢推门。'
    },
    {
      id: 'tattoo_door_thought',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: false,
      leftPose: 'spear',
      isSelf: true,
      hideSpeakerLabel: true,
      isInnerThought: true,
      text: '三日前才在灯下答应娘平平安安过冬……如今这番话，教我怎么开口？'
    },
    {
      id: 'tattoo_establish',
      kind: 'narration',
      paceProfile: 'solemn',
      backdropOverride: 'tattoo_night',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '柴扉却从里头轻轻拉开了。屋里案上温着一碗热汤，旁侧静静摆着一碟醋墨与一枚银针。'
    },
    {
      id: 'tattoo_mother_1',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'tattoo_night',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'solemn',
      speaker: '母亲',
      text: '「傻孩子，外头雪这么大，站在门外作甚？进来喝口热汤罢。」'
    },
    {
      id: 'tattoo_yue_stammer',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'tattoo_night',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'solemn',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「娘……我……」'
    },
    {
      id: 'tattoo_mother_insight',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'tattoo_night',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightExpr: 'solemn',
      speaker: '母亲',
      text: '「这几夜你对着木枪翻来覆去叹气，娘在里屋都听见了。城门贴榜的事，井边婶子傍晚也来说过了。」'
    },
    {
      id: 'tattoo_yue_vow',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'tattoo_night',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightExpr: 'solemn',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「孩儿不孝……可真定逃难的乡亲就在村口哭，孩儿实在闭不上眼。」'
    },
    {
      id: 'tattoo_mother_2',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'tattoo_night',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'fierce',
      rightExpr: 'solemn',
      speaker: '母亲',
      text: '「娘没怪你。国既不保，家何以存？褪去短褐转过身来，让娘在你背上亲手刺下四个字。」'
    }
  ],

  // SPEC-157: 打铁兵器作「太行押运硬焦炭」风雪互动切片
  tangyin_coal_escort: [
    {
      id: 'coal_escort_establish',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '太行麓风雪卷地。我帮鲁老铁匠推着满满一车硬焦炭刚出山口，官道破庙檐下忽然传来一阵压抑的咳喘。'
    },
    {
      id: 'coal_escort_refugee',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightActorRole: 'refugee',
      speaker: '河北老流民',
      text: '「小哥行行好……俺们从真定逃出来，怀里小孙子冻得嘴唇发紫，能不能讨两块炭引个火？」'
    },
    {
      id: 'coal_escort_yue_look',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightActorRole: 'refugee',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「天色眼看转暮，鲁老爹的铁炉还等着这车炭封火。可破庙里这群乡亲，真要捱过今夜怕是悬了……」'
    },
    {
      id: 'coal_escort_choice',
      kind: 'choice',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightActorRole: 'refugee',
      isSelf: true,
      hideSpeakerLabel: true,
      promptSpeaker: '河北老流民',
      promptText: '「小哥行行好……怀里小孙子冻得嘴唇发紫，能不能讨两块炭引个火？」',
      actionType: 'coal-escort-choice',
      choices: [
        {
          id: 'share_refugees',
          priority: 'primary',
          seal: '济民',
          tone: 'jade',
          intentTitle: '卸下一筐焦炭生火暖身',
          subNote: '少挣些工钱，先救破庙里受冻的河北乡亲',
          reply: '「老丈莫慌，这筐焦炭你们拿去架火，我这就替你们把湿柴引着！」',
          followup: '破庙里很快燃起一蓬旺火，流民连声道谢；虽耽搁半晌少运了一筐，鲁老铁匠听明原委反倒竖起大拇指，照旧塞来一百四十文酬资。'
        },
        {
          id: 'rush_forge',
          seal: '践诺',
          tone: 'gold',
          intentTitle: '赠点零钱，疾行全车回炉',
          subNote: '不误鲁匠封炉之约，足额交炭获重谢',
          reply: '「这车炭是鲁匠赶制农具兵刃的急货，不能短斤两——这点散钱老丈拿去镇口粥棚先暖暖身子！」',
          followup: '我顶着风雪一路疾推，赶在炉火将熄前将满满一车硬焦炭推进鲁氏炉坊；鲁老铁匠大喜过望，当场拍出一百九十文重谢！'
        }
      ]
    },
    {
      id: 'coal_escort_yue_reply',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightActorRole: 'refugee',
      isSelf: true,
      hideSpeakerLabel: true,
      dynamicText: 'reply'
    },
    {
      id: 'coal_escort_aftermath',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_smithy',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      dynamicText: 'followup'
    }
  ],

  // SPEC-157: 杏林药铺「雪坡采掘柴胡寒草」风雪互动切片
  tangyin_herb_gather: [
    {
      id: 'herb_gather_establish',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '背阴雪坡寒风割面。我刚采满半篓柴胡寒草，山脚官道忽然掠过几骑披毡黑马，马蹄在积雪里踏出凌乱蹄印。'
    },
    {
      id: 'herb_gather_yue_spot',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: false,
      leftPose: 'fierce',
      isSelf: true,
      hideSpeakerLabel: true,
      isInnerThought: true,
      text: '那毡帽短弓不是宋军装束——金人游骑竟已摸到汤阴北坡探路了！'
    },
    {
      id: 'herb_gather_choice',
      kind: 'choice',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: false,
      leftPose: 'fierce',
      isSelf: true,
      hideSpeakerLabel: true,
      promptText: '北坡风雪迷眼，山脚游骑正缓缓折向相州官道。',
      actionType: 'herb-gather-choice',
      choices: [
        {
          id: 'scout_tracks',
          priority: 'primary',
          seal: '谍报',
          tone: 'cinnabar',
          intentTitle: '伏雪暗记金骑去向与蹄印',
          subNote: '携寒草归堂后顺道向北道戍楼梁兴报信',
          reply: '「且先按兵不动——看清他们人数、马蹄朝向与探道规律，回去立刻报与梁兴兄弟！」',
          followup: '我伏在枯蒿后默记游骑人数与折返时辰，带回柴胡寒草交与孙郎中，又将绘下的蹄印去向递给梁兴，戍楼防务登时警醒三分。'
        },
        {
          id: 'gather_extra_herbs',
          seal: '济贫',
          tone: 'jade',
          intentTitle: '避开官道绕背坡多采两篓寒草',
          subNote: '趁风雪遮掩满载回药堂，多救几户流民',
          reply: '「单枪匹马难敌游骑，莫惊动他们——绕到东面雪坳多挖两篓柴胡，药堂里还有几十口伤病百姓等着下锅！」',
          followup: '我借雪雾绕到背坡深坳，硬是挖满两大篓肥厚柴胡背回杏林药铺；孙郎中眼眶微红，连夜支起大锅煎药施救流民，厚谢一百七十文。'
        }
      ]
    },
    {
      id: 'herb_gather_yue_reply',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_village',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: false,
      leftPose: 'fierce',
      isSelf: true,
      hideSpeakerLabel: true,
      dynamicText: 'reply'
    },
    {
      id: 'herb_gather_aftermath',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_clinic',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      dynamicText: 'followup'
    }
  ],

  // SPEC-157: 米行平恶差后归返岳家茅舍，母亲姚氏针对盐姜与恶差的专属温情回应
  cottage_mother_salt_reply: [
    {
      id: 'mother_salt_establish',
      kind: 'narration',
      paceProfile: 'natural',
      backdropOverride: 'cottage_dawn',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '推开自家柴扉，灶膛正飘着暖烘烘的米香。母亲听见脚步声迎到门边，一眼便瞧见我手里提着的粗盐老姜与袖口沾上的雪泥。'
    },
    {
      id: 'mother_salt_ask',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'cottage_dawn',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightActorRole: 'mother_yao',
      rightExpr: 'calm',
      speaker: '母亲',
      text: '「鹏举回来啦？方才井边婶子急匆匆来说，你在米行替乡亲挡了县衙恶差……快让娘瞧瞧，没磕着碰着罢？」'
    },
    {
      id: 'mother_salt_choice',
      kind: 'choice',
      paceProfile: 'natural',
      backdropOverride: 'cottage_dawn',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightActorRole: 'mother_yao',
      rightExpr: 'calm',
      isSelf: true,
      hideSpeakerLabel: true,
      promptSpeaker: '母亲',
      promptText: '「方才井边婶子来说你在米行挡了县衙恶差……快让娘瞧瞧，没磕着碰着罢？」',
      actionType: 'mother-salt-reply',
      choices: [
        {
          id: 'reassure_mother',
          priority: 'primary',
          seal: '宽慰',
          tone: 'jade',
          intentTitle: '递上盐姜笑着报平安',
          subNote: '宽慰慈母自己毫发无伤，顺手把粗盐老姜归置上灶',
          reply: '「娘放心，孩儿皮糙肉厚半点没伤着！您瞧，粗盐老姜都按足秤换回来了，还替街坊出了一口恶气。」',
          followup: '「你呀，打小就见不得人受欺负……罢了，盐姜既买妥了，快喝碗灶上温着的姜汤暖暖身子，往后出门凡事留三分小心。」'
        },
        {
          id: 'vow_protect',
          seal: '担当',
          tone: 'gold',
          intentTitle: '坦言世道不平当护乡邻',
          subNote: '表明既学武艺，便不能坐视恶吏鱼肉乡里',
          reply: '「那恶差往官斗里灌铅克扣乡亲口粮，我若缩着头装看不见，怎对得起师父教的这一身本事？」',
          followup: '「有骨气是好事，可乱世里小人记仇最狠。快把这碗热姜汤趁热喝了，娘在家里替你守着灶火。」'
        }
      ]
    },
    {
      id: 'mother_salt_yue_reply',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'cottage_dawn',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightActorRole: 'mother_yao',
      rightExpr: 'calm',
      isSelf: true,
      hideSpeakerLabel: true,
      dynamicText: 'reply'
    },
    {
      id: 'mother_salt_mother_close',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'cottage_dawn',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'unarmed',
      rightActorRole: 'mother_yao',
      rightExpr: 'calm',
      speaker: '母亲',
      dynamicText: 'followup'
    }
  ],

  // SPEC-158: 次日晨雪 · 汤阴村口辞乡收官短剧（彻底消灭一帧硬切）
  tangyin_dawn_farewell: [
    {
      id: 'farewell_dawn_bridge',
      kind: 'narration',
      paceProfile: 'solemn',
      backdropOverride: 'tangyin_dawn_farewell',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      text: '次日晨雾初散，汤阴村口石桥覆着一层薄雪，冷清的雪道尽头几缕孤烟缓缓升起，风里满是故乡盼归的寂静。'
    },
    {
      id: 'farewell_mother_pack',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'tangyin_dawn_farewell',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightActorRole: 'mother_yao',
      rightExpr: 'calm',
      speaker: '母亲',
      text: '「钱袋和干粮娘都替你系牢在肩头了。到了汴京天冷路滑，打完仗莫忘往家里捎个平安信。」'
    },
    {
      id: 'farewell_yue_bow',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'tangyin_dawn_farewell',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightActorRole: 'mother_yao',
      rightExpr: 'calm',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「娘保重身子！待驱尽北虏、山河无恙，孩儿定披甲归来侍奉娘亲左右。」'
    },
    {
      id: 'farewell_zhoutong_counsel',
      kind: 'dialogue',
      paceProfile: 'solemn',
      backdropOverride: 'tangyin_dawn_farewell',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightActorRole: 'zhou_tong',
      speaker: '周同',
      text: '「枪道在稳，兵机在心。你既得老夫平生所学，往后临阵须沉得住气——河朔父老的命，如今系在你们这辈年轻人手里了。」'
    },
    {
      id: 'farewell_yue_salute_master',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_dawn_farewell',
      focusSide: 'left',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightActorRole: 'zhou_tong',
      isSelf: true,
      hideSpeakerLabel: true,
      text: '「弟子谨遵恩师教诲！定不负周门枪法与这杆白蜡木枪！」'
    },
    {
      id: 'farewell_comrades_sendoff',
      kind: 'dialogue',
      paceProfile: 'natural',
      backdropOverride: 'tangyin_dawn_farewell',
      focusSide: 'right',
      leftVisible: true,
      rightVisible: true,
      leftPose: 'spear',
      rightActorRole: 'niu_gao',
      rightExpr: 'cheerful',
      speaker: '牛皋',
      text: '「鹏举，王贵师兄与乡亲凑足了干粮！你先一步赴东京留守司投效，等我安顿妥当、梁兴整好太行义众，咱们在汴京与河朔前线再会！」'
    },
    {
      id: 'farewell_chapter_curtain',
      kind: 'curtain',
      paceProfile: 'solemn',
      backdropOverride: 'tangyin_dawn_farewell',
      focusSide: 'none',
      leftVisible: false,
      rightVisible: false,
      curtainSeal: '卷一',
      curtainTitle: '卷一 · 靖康雪 · 初入辕门',
      curtainSub: '晨雪漫过汤阴石桥，少年提枪南望，千里江山就此展卷。'
    }
  ]
});

export const PROLOGUE_TIMELINES = DIALOGUE_SCENES;

export function createTimelineCursor(sceneKey) {
  return {
    sceneKey: DIALOGUE_SCENES[sceneKey] ? sceneKey : 'cottage_dawn',
    beatIndex: 0,
    chosenBranchId: null,
    replyText: '',
    followupText: ''
  };
}

export const createDialogueCursor = createTimelineCursor;

export function getCurrentBeat(cursor) {
  const list = DIALOGUE_SCENES[cursor?.sceneKey] || DIALOGUE_SCENES.cottage_dawn;
  const idx = Math.max(0, Math.min(list.length - 1, Number(cursor?.beatIndex) || 0));
  const raw = list[idx];
  if (!raw) return null;

  if (raw.dynamicText === 'reply') {
    return { ...raw, text: cursor.replyText || raw.text || '' };
  }
  if (raw.dynamicText === 'followup') {
    return { ...raw, text: cursor.followupText || raw.text || '' };
  }
  return { ...raw };
}

export function isAutoAdvanceableBeat(beat, context = null) {
  if (!beat) return false;
  if (beat.interactiveProp === 'receive_coins' && context && !context.coinsReceived) {
    return false;
  }
  return Boolean(beat.kind === 'curtain' || beat.kind === 'narration' || beat.kind === 'dialogue');
}

export function advanceTimelineBeat(cursor) {
  const list = DIALOGUE_SCENES[cursor?.sceneKey] || DIALOGUE_SCENES.cottage_dawn;
  const current = getCurrentBeat(cursor);
  if (!current) {
    return { cursor, beat: null, finished: true };
  }
  if (!isAutoAdvanceableBeat(current)) {
    return { cursor, beat: current, finished: false, blockedByInteractive: true };
  }
  const nextIndex = (Number(cursor.beatIndex) || 0) + 1;
  if (nextIndex >= list.length) {
    return {
      cursor: { ...cursor, beatIndex: list.length - 1 },
      beat: current,
      finished: true
    };
  }
  const nextCursor = { ...cursor, beatIndex: nextIndex };
  return {
    cursor: nextCursor,
    beat: getCurrentBeat(nextCursor),
    finished: false
  };
}

export const advanceDialogueBeat = advanceTimelineBeat;

export function selectTimelineChoice(cursor, choiceId, replyText = '', followupText = '') {
  const list = DIALOGUE_SCENES[cursor?.sceneKey] || [];
  const nextIndex = Math.min(list.length - 1, (Number(cursor?.beatIndex) || 0) + 1);
  const nextCursor = {
    ...cursor,
    beatIndex: nextIndex,
    chosenBranchId: choiceId,
    replyText,
    followupText
  };
  return {
    cursor: nextCursor,
    beat: getCurrentBeat(nextCursor)
  };
}

export const selectDialogueChoice = selectTimelineChoice;
