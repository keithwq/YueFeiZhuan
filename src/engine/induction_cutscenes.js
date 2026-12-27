/**
 * SPEC-114 / SPEC-120 / SPEC-135: 大宋百态五镜立志片头与入世/军令 RPG 实景剧场引擎
 * - 片头每镜 3600ms 舒缓读速，支持轻触切镜与随时跳过
 * - 全剧场严格遵循 SPEC-114 活人对话、舒缓呼吸节拍、乒乓防霸麦、零单选项伪抉择与零攻略式剧透铁律
 * - 汴京「宗泽授阵图」实装古阵图 3 选 1 真实战术考校，绝不替主角抢答名句
 * - 风陵渡王彦实景遭遇、战后密报核对与归衙复命剧场全部采用真实双向活人对手戏
 */

export const TAIKOU_INTRO_REEL_BEATS = Object.freeze([
  {
    id: 'tk_intro_1',
    seal: '靖康',
    backdropSrc: './assets/map/qianli_jiangshan_corridor_hd.jpg',
    panClass: 'intro-pan-right',
    durationMs: 3600,
    text: '大宋靖康元年，千里江山犹在锦绣画卷之中。'
  },
  {
    id: 'tk_intro_2',
    seal: '樊楼',
    backdropSrc: './assets/scenes/scene_fanlou_pavilion.webp',
    panClass: 'intro-zoom-in',
    durationMs: 3600,
    text: '汴京樊楼彻夜笙歌，词客行商各寻青云之路。'
  },
  {
    id: 'tk_intro_3',
    seal: '江淮',
    backdropSrc: './assets/scenes/scene_xuyi_reed_ferry.webp',
    panClass: 'intro-pan-left',
    durationMs: 3600,
    text: '江淮芦苇暗流涌动，豪侠舟楫已在夜雾间聚义。'
  },
  {
    id: 'tk_intro_4',
    seal: '帅帐',
    backdropSrc: './assets/scenes/scene_ezhou_camp.webp',
    panClass: 'intro-zoom-in',
    durationMs: 3600,
    text: '塞北铁骑叩关在即，天下英杰谁挽狂澜于既倒？'
  },
  {
    id: 'tk_intro_5',
    seal: '立志',
    backdropSrc: './assets/prologue/bg_tangyin_frost_lane.jpg',
    panClass: 'intro-pan-left',
    durationMs: 3600,
    text: '一念立志入世，且看微末布衣如何改写山河。'
  }
]);

const KAIFENG_GATE_VETERAN = Object.freeze({
  id: 'kaifeng_gate_veteran',
  name: '伤退老卒',
  portraitId: 'arch_frontier_marshal'
});

/**
 * 构建入世与主线军令实景剧场分镜（遵循 SPEC-114 活人对话、四通道分离与主角自主破题原则）
 */
export function buildInWorldInductionCutscene(sceneType, context = {}) {
  const playerChar = context.playerChar || { id: 'yue_fei', name: '岳飞', portraitId: 'hero_yue_fei' };
  const mentorChar = context.mentorChar || { id: 'zong_ze', name: '宗泽', portraitId: 'hero_zong_ze' };

  if (sceneType === 'kaifeng_first_arrival') {
    return {
      id: 'kaifeng_first_arrival',
      eraSeal: '靖康',
      locationSub: '东京开封府 · 宣德门外',
      locationTitle: '初入东京汴梁',
      endCueLabel: '步入汴京',
      backdropSrc: './assets/scenes/scene_fanlou_pavilion.webp',
      leftChar: playerChar,
      rightChar: KAIFENG_GATE_VETERAN,
      beats: [
        {
          id: 'kf_arr_1',
          kind: 'narration',
          paceProfile: 'natural',
          focusSide: 'none',
          leftVisible: false,
          rightVisible: false,
          text: '跋涉数日，汴京高峻的城垛终于在雪雾尽头现出轮廓。城门楼上弓弩紧绷，盘查的禁军呼喝不绝，可迈进宣德门不过两箭地，樊楼方向竟隐隐飘来暖融融的丝竹笙歌。'
        },
        {
          id: 'kf_arr_2',
          kind: 'thought',
          paceProfile: 'solemn',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: false,
          isSelf: true,
          hideSpeakerLabel: true,
          text: '北岸渡口已是烽烟遍野，城里却还这般彻夜笙歌……这便是大宋东京么。'
        },
        {
          id: 'kf_arr_3',
          kind: 'dialogue',
          paceProfile: 'natural',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '伤退老卒',
          text: '「后生，背着杆白蜡木枪风尘仆仆进城，也是从河北逃难下来的？」'
        },
        {
          id: 'kf_arr_4',
          kind: 'dialogue',
          paceProfile: 'natural',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          isSelf: true,
          hideSpeakerLabel: true,
          text: '「老哥好眼力，我是相州汤阴人。不是来躲难——听说东京有老帅死守国门，特地南下投军抗金。」'
        },
        {
          id: 'kf_arr_5',
          kind: 'dialogue',
          paceProfile: 'solemn',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '伤退老卒',
          text: '「嘿，好股不怕死的傻劲儿……老哥多句嘴：留守司高门槛，白身连门官都绕不过去。倒是城西校场这几日天天敲鼓点验新兵，真有胆色，不妨先去那边试试身手。」'
        },
        {
          id: 'kf_arr_6',
          kind: 'thought',
          paceProfile: 'natural',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: false,
          isSelf: true,
          hideSpeakerLabel: true,
          text: '先走一走这座危城街市，再去城西校场或留守司探探门路。'
        }
      ]
    };
  }

  if (sceneType === 'zongze_kaifeng_induction') {
    return {
      id: 'zongze_kaifeng_induction',
      eraSeal: '靖康',
      locationSub: '东京开封府 · 留守司帅堂',
      locationTitle: '宗泽阵图考校',
      backdropSrc: './assets/scenes/scene_kaifeng_shuaitang.jpg',
      leftChar: playerChar,
      rightChar: mentorChar,
      beats: [
        {
          id: 'zz_1',
          kind: 'narration',
          paceProfile: 'solemn',
          focusSide: 'none',
          leftVisible: false,
          rightVisible: false,
          text: '东京留守司正堂烛火通明，河北告急军报在案头堆成小山，白发老帅正扶案凝视一幅古旧阵图。'
        },
        {
          id: 'zz_2_origin',
          kind: 'dialogue',
          paceProfile: 'natural',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '宗泽',
          text: '「听亲兵报说，你是从相州汤阴背着一杆白蜡木枪走来的年轻人？一路南来，河北渡口如今是何光景？」'
        },
        {
          id: 'zz_3_yue_origin',
          kind: 'dialogue',
          paceProfile: 'solemn',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          isSelf: true,
          hideSpeakerLabel: true,
          text: '「回老帅，真定流民已南涌相州，北岸村寨十室九空。晚辈师从周同习过几年枪法，只求在帅帐前效一分死力。」'
        },
        {
          id: 'zz_2',
          kind: 'dialogue',
          paceProfile: 'natural',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '宗泽',
          text: '「好，既敢投老夫辕门，光凭一腔血性不够——你看案上这幅古阵图：金骑万余踏冰南下，若按古法列方阵硬顶，你以为当如何破之？」'
        },
        {
          id: 'zz_exam_choice',
          kind: 'choice',
          choicePromptText: '面对古阵残局，亮出你的用兵之见',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          branchPrompt: true,
          choices: [
            {
              id: 'adaptive_flank',
              seal: '奇变',
              tone: 'cinnabar',
              intentTitle: '弃死阵、因势奇变',
              subNote: '依河滩地形轻骑侧击断其归路',
              reply: '「阵而后战，兵法之常；运用之妙，存乎一心！古图乃死物，借河滩险阻出奇侧击，方破铁骑！」',
              followup: '「好个『运用之妙，存乎一心』！老夫阅将无数，唯你一眼看穿死阵之弊——破格拔你为效用小校，且先赴黄河前哨一试锋芒！」'
            },
            {
              id: 'lure_ambush',
              seal: '设伏',
              tone: 'gold',
              intentTitle: '示弱诱敌合围',
              subNote: '佯退引金骑入隘口再伏弩截杀',
              reply: '「金骑锐在初锋，与其在平川列死阵硬撼，不如示弱诱其深入河曲隘口，再伏弩断其后队！」',
              followup: '「虽未拘古法却深得诡道精髓！老夫授你效用小校，先赴黄河前哨一试锋芒！」'
            },
            {
              id: 'hold_classic_array',
              seal: '固守',
              tone: 'celadon',
              intentTitle: '严守八阵成法',
              subNote: '依古阵法结车阵长枪稳扎稳打',
              reply: '「古之名将立阵必有法度，不如依图结车阵拒马，以长枪强弩节节抵御金骑冲阵。」',
              followup: '「稳重有余，然金骑来去如风，死守古阵恐失战机。老夫暂授你效用小校，去黄河前线亲历阵势便懂了！」'
            }
          ]
        },
        {
          id: 'zz_yue_answer',
          kind: 'dialogue',
          paceProfile: 'solemn',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          isSelf: true,
          hideSpeakerLabel: true,
          dynamicText: 'reply',
          text: '「运用之妙，存乎一心！」'
        },
        {
          id: 'zz_mentor_verdict',
          kind: 'dialogue',
          paceProfile: 'solemn',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '宗泽',
          dynamicText: 'followup',
          text: '「老夫拔擢你为效用小校，拨军资六百贯！」'
        },
        {
          id: 'zz_choice',
          kind: 'choice',
          choicePromptText: '帅堂受职已定，择一去向',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          choices: [
            {
              id: 'scout_yellow_river',
              seal: '探河',
              tone: 'cinnabar',
              intentTitle: '请探黄河风陵渡',
              subNote: '领军令亲赴风陵渡协同王彦截查金骑'
            },
            {
              id: 'patrol_kaifeng',
              seal: '巡城',
              tone: 'celadon',
              intentTitle: '先安顿汴京营伍',
              subNote: '暂入京城校场整备牌匣后再领军令'
            }
          ]
        }
      ]
    };
  }

  if (sceneType === 'fengling_scout_encounter') {
    const wangYan = context.allyChar || { id: 'wang_yan', name: '王彦', portraitId: 'hero_wang_yan' };
    return {
      id: 'fengling_scout_encounter',
      eraSeal: '靖康',
      locationSub: '黄河风陵渡 · 冰岸前哨',
      locationTitle: '风陵渡截查金骑',
      endCueLabel: '纵马出枪',
      backdropSrc: './assets/scenes/scene_xuyi_reed_ferry.webp',
      leftChar: playerChar,
      rightChar: wangYan,
      beats: [
        {
          id: 'fl_1',
          kind: 'narration',
          paceProfile: 'natural',
          focusSide: 'none',
          leftVisible: false,
          rightVisible: false,
          text: '朔风卷过结冰的黄河津渡，岸边枯苇后悄无声息闪出一队面刺赤字的八字军伏兵。'
        },
        {
          id: 'fl_2',
          kind: 'dialogue',
          paceProfile: 'brisk',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '王彦',
          text: '「来的可是宗留守帐下岳小校？老帅身子骨近来可还好？对岸金骑斥候正踏冰摸过来，这批狗贼鬼得很！」'
        },
        {
          id: 'fl_3',
          kind: 'dialogue',
          paceProfile: 'natural',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          isSelf: true,
          hideSpeakerLabel: true,
          text: '「正是末将！老帅日夜批阅军报，虽已满头白发却犹自按剑誓守东京。王统制，对岸摸过冰面的金骑有多少人？」'
        },
        {
          id: 'fl_4',
          kind: 'dialogue',
          paceProfile: 'brisk',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '王彦',
          text: '「前头探冰的是一队精锐游哨，领头那白马百户怀里多半揣着渡口兵力实据！我带弟兄压住枯苇退路，迎头那员敌酋交给你截下？」'
        },
        {
          id: 'fl_5',
          kind: 'dialogue',
          paceProfile: 'impact',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          isSelf: true,
          hideSpeakerLabel: true,
          text: '「正合我意！王统制听我马嘶为号，前头那名金军斥候百户由我亲手生擒！」'
        }
      ]
    };
  }

  if (sceneType === 'fengling_duel_aftermath') {
    const wangYan = context.allyChar || { id: 'wang_yan', name: '王彦', portraitId: 'hero_wang_yan' };
    const won = context.won !== false;
    return {
      id: 'fengling_duel_aftermath',
      eraSeal: '靖康',
      locationSub: '黄河风陵渡 · 冰岸前哨',
      locationTitle: won ? '截获金骑渡口密报' : '八字军伏兵接应脱险',
      endCueLabel: '收报归汴',
      backdropSrc: './assets/scenes/scene_xuyi_reed_ferry.webp',
      leftChar: playerChar,
      rightChar: wangYan,
      beats: [
        {
          id: 'fla_1',
          kind: 'narration',
          paceProfile: 'impact',
          focusSide: 'none',
          leftVisible: false,
          rightVisible: false,
          text: won
            ? '金军斥候百户落马被擒，芦苇丛中八字军伏兵一拥而上，自敌酋贴身箭囊里搜出一卷漆封渡口兵力密报。'
            : '险象环生之际，王彦亲率八字军伏兵呐喊杀出逼退金骑，护着你自冰岸夺下半卷残破渡口密报与敌哨旗号。'
        },
        {
          id: 'fla_2',
          kind: 'dialogue',
          paceProfile: 'brisk',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '王彦',
          text: won
            ? '「好一记利落回马枪！你快瞧这封漆封兵簿里写的——金人打算等三日后河冰冻透三尺，便合兵强渡南岸！」'
            : '「莫挂心，那队本就是金军百战精锐游哨，能抢下半卷兵簿已是大功！你瞧上头记的日子——三日后河冰冻透，金骑便要强渡！」'
        },
        {
          id: 'fla_3',
          kind: 'dialogue',
          paceProfile: 'solemn',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          isSelf: true,
          hideSpeakerLabel: true,
          text: '「只剩三日光景……难怪敌百户今夜急着亲自踏冰探厚。王统制，你率八字军独守冰岸太险，若有急变务必举烽火知会东京。」'
        },
        {
          id: 'fla_4',
          kind: 'dialogue',
          paceProfile: 'solemn',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '王彦',
          text: '「这渡口有俺和弟兄们拿命顶着，金狗休想轻易踏过半步！倒是这卷渡口实据干系全城安危，你马快，即刻星夜赶回汴京亲呈宗老帅！」'
        },
        {
          id: 'fla_5',
          kind: 'dialogue',
          paceProfile: 'brisk',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          isSelf: true,
          hideSpeakerLabel: true,
          text: '「王统制多加保重！这卷密报我必亲手送到老帅案前——后会有期！」'
        }
      ]
    };
  }

  if (sceneType === 'zongze_debrief_cutscene') {
    const pathNote = context.pathSummary || '查明黄河津渡金骑动向';
    const nextTitle = context.nextMissionTitle || '筹措汴京河防冬衣与守城粮秣';
    return {
      id: 'zongze_debrief_cutscene',
      eraSeal: '靖康',
      locationSub: '东京开封府 · 留守司帅堂',
      locationTitle: '当堂复命 · 续颁军令',
      endCueLabel: '领命退堂',
      backdropSrc: './assets/scenes/scene_kaifeng_shuaitang.jpg',
      leftChar: playerChar,
      rightChar: mentorChar,
      beats: [
        {
          id: 'zd_1',
          kind: 'narration',
          paceProfile: 'natural',
          focusSide: 'none',
          leftVisible: false,
          rightVisible: false,
          text: '风尘仆仆归返东京留守司正堂，你解下结满冰碴的披风呈上渡口密报，满堂将校闻讯皆侧目相看。'
        },
        {
          id: 'zd_2',
          kind: 'dialogue',
          paceProfile: 'brisk',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '宗泽',
          text: `「好小子！你亲赴险地${pathNote}，这等胆识当真不负老夫所托！王彦在北岸可还安稳？」`
        },
        {
          id: 'zd_3',
          kind: 'dialogue',
          paceProfile: 'natural',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          isSelf: true,
          hideSpeakerLabel: true,
          text: '「王统制与八字军士气正旺，誓死钉在风陵渡口。只是金骑主力仍在河朔虎视眈眈，请老帅速下新令，末将不敢稍歇！」'
        },
        {
          id: 'zd_4',
          kind: 'dialogue',
          paceProfile: 'solemn',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '宗泽',
          text: `「正合我意！严冬将至，下一桩重任便是『${nextTitle}』——你且收好军令，歇足马力便即刻启程罢！」`
        },
        {
          id: 'zd_5',
          kind: 'dialogue',
          paceProfile: 'solemn',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          isSelf: true,
          hideSpeakerLabel: true,
          text: '「末将领命！此去必竭尽全力，绝不负老帅与东京父老！」'
        }
      ]
    };
  }

  // 非岳飞首发主角与自创角色开局专属入世立志短幕
  const postType = playerChar?.initialPost?.type || 'commoner';
  const nodeName = context.nodeName || '汴京';
  const eraSeal = context.eraSeal || '大宋';

  const backdropByPost = {
    court_commission: './assets/scenes/scene_kaifeng_shuaitang.jpg',
    merchant_owner: './assets/scenes/scene_fanlou_pavilion.webp',
    bandit_chief: './assets/scenes/scene_xuyi_reed_ferry.webp',
    envoy_spy: './assets/scenes/scene_fanlou_pavilion.webp',
    commoner: './assets/scenes/scene_washe_teahouse.webp'
  };

  const thoughtByPost = {
    court_commission: `身负「${playerChar?.initialPost?.postTitle || '军国重任'}」，当整饬军备以定山河。`,
    merchant_owner: '南北盐茶马匹皆系国脉，酒楼耳目可作乱世暗棋。',
    bandit_chief: '聚太行洞庭忠义儿郎，纵横山水亦能痛击胡骑。',
    envoy_spy: '温柔乡屏风之后，正藏着翻覆朝局的密折风声。',
    commoner: '今日携行囊步入风尘，且向官署市井闯出一番名堂。'
  };

  return {
    id: 'starter_career_opening',
    eraSeal,
    locationSub: `${nodeName} · 初入风云`,
    locationTitle: playerChar?.initialPost?.postTitle || '布衣立志',
    endCueLabel: `步入${nodeName}`,
    backdropSrc: backdropByPost[postType] || './assets/scenes/scene_washe_teahouse.webp',
    leftChar: playerChar,
    rightChar: null,
    beats: [
      {
        id: 'st_1',
        kind: 'narration',
        paceProfile: 'natural',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: `晨钟初响，${nodeName}街巷车马渐喧，山河棋局正待落子。`
      },
      {
        id: 'st_2',
        kind: 'thought',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: false,
        isSelf: true,
        hideSpeakerLabel: true,
        text: thoughtByPost[postType] || thoughtByPost.commoner
      }
    ]
  };
}
