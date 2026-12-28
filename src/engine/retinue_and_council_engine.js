/**
 * SPEC-140: 常驻活人亲随营帐班底（吉倩、牛皋、张宪）与东京留守司大帐评定引擎
 * - 零一次性工具人：同袍随卷章演进换台词、支持校场 1v1 切磋、差遣分工协办与 1v1 人情援护
 * - 卷一终章《首次列席东京留守司大帐》群像大戏（宗泽/王彦/刘浩/杜充同堂 + 3 选 1 首次发言 + 八百里加急）
 * - 卷二起每 30 天《东京留守司月度大帐评定》循环交差、评功与军令状发条
 */
import { gainCultivation, roundSongGuan } from './character_career_and_ledger.js';
import { ensureChronicleState } from './chronicle_volume_engine.js';
import { commissionCaseAtNode } from './settlement_life_engine.js';

export const RETINUE_ROSTER_DEFS = Object.freeze({
  ji_qian: {
    id: 'ji_qian',
    name: '吉倩',
    courtesy: '河朔义豪',
    title: '磁相义勇首领 · 亲随游骑',
    faction: 'loyalist_band',
    portraitId: 'arch_greenwood_overlord',
    role: '熟谙河北暗道与城郊眼线，统领城外三百八十河朔健儿',
    sparStat: 72,
    assistTasks: ['wall_patrol_alley', 'granary_watch'],
    assistLabel: '暗盯北城暗巷断金探退路',
    favorCard: {
      id: 'favor_ji_qian_cavalry',
      supporterId: 'ji_qian',
      label: '吉倩率河朔游骑侧翼驰援',
      power: 56,
      consumed: false
    },
    battleViceBonus: { attackBonus: 8, moraleBonus: 6, trait: '河朔游骑' }
  },
  niu_gao: {
    id: 'niu_gao',
    name: '牛皋',
    courtesy: '伯远',
    title: '汤阴发小 · 亲随悍将',
    faction: 'song_yue',
    portraitId: null, // 1126 由年龄感知立绘自动映射 portrait_niu_gao_youth.jpg
    role: '汤阴自幼相伴的铁血发小，双锏悍勇，最擅酒肆堵人与阵前死战',
    sparStat: 75,
    assistTasks: ['wall_patrol_tavern', 'granary_seal'],
    assistLabel: '扮作醉客守住城门酒肆堵外应',
    favorCard: {
      id: 'favor_niu_gao_mace',
      supporterId: 'niu_gao',
      label: '牛皋挥双锏破阵驰援',
      power: 62,
      consumed: false
    },
    battleViceBonus: { attackBonus: 10, hpBonus: 15, trait: '铁锏猛将' }
  },
  zhang_xian: {
    id: 'zhang_xian',
    name: '张宪',
    courtesy: '子刚',
    title: '校场相惜 · 先锋副将',
    faction: 'song_yue',
    portraitId: 'hero_zhang_xian',
    role: '枪法精严，通晓军籍粮务与行阵协防，日后岳家军第一副帅',
    sparStat: 78,
    assistTasks: ['granary_audit', 'vol2_supply_escort'],
    assistLabel: '协核营中粮籍与演武护翼',
    favorCard: {
      id: 'favor_zhang_xian_spear',
      supporterId: 'zhang_xian',
      label: '张宪挺枪破围护翼',
      power: 64,
      consumed: false
    },
    battleViceBonus: { defenseBonus: 10, moraleBonus: 10, trait: '中军铁壁' }
  }
});

const COUNCIL_CAST = Object.freeze({
  zong_ze: { id: 'zong_ze', name: '宗泽', portraitId: 'hero_zong_ze' },
  wang_yan: { id: 'wang_yan', name: '王彦', portraitId: 'arch_frontier_marshal' },
  liu_hao: { id: 'liu_hao', name: '刘浩', portraitId: 'arch_frontier_marshal' },
  du_chong: { id: 'du_chong', name: '杜充', portraitId: 'arch_civil_minister' },
  urgent_courier: { id: 'urgent_courier', name: '八百里急递马卒', portraitId: 'arch_frontier_marshal' }
});

export function ensureRetinueState(gameState) {
  if (!gameState) return { members: {}, assignments: {}, favorReadyByMember: {} };
  if (!gameState.retinue || typeof gameState.retinue !== 'object') {
    gameState.retinue = { members: {}, assignments: {}, favorReadyByMember: {} };
  }
  if (!gameState.retinue.members || typeof gameState.retinue.members !== 'object') {
    gameState.retinue.members = {};
  }
  if (!gameState.retinue.assignments || typeof gameState.retinue.assignments !== 'object') {
    gameState.retinue.assignments = {};
  }
  if (!gameState.retinue.favorReadyByMember || typeof gameState.retinue.favorReadyByMember !== 'object') {
    gameState.retinue.favorReadyByMember = {};
  }
  return gameState.retinue;
}

export function recruitRetinueMember(gameState, memberId, joinContext = {}) {
  const def = RETINUE_ROSTER_DEFS[memberId];
  if (!def) throw new Error(`未知常驻同袍编号: ${memberId}`);
  const ret = ensureRetinueState(gameState);
  const existing = ret.members[memberId];
  if (existing) {
    existing.loyalty = Math.min(100, (existing.loyalty || 78) + (joinContext.loyaltyDelta || 4));
    return existing;
  }
  const rec = {
    id: def.id,
    name: def.name,
    courtesy: def.courtesy,
    title: def.title,
    faction: def.faction,
    portraitId: def.portraitId,
    role: def.role,
    sparStat: def.sparStat,
    loyalty: joinContext.initialLoyalty || (memberId === 'niu_gao' ? 92 : 80),
    joinedStage: joinContext.stage || gameState?.chronicle?.stageId || 'road_ji_qian',
    joinedDay: gameState?.world?.totalDaysElapsed || 0,
    talkCount: 0,
    sparCount: 0
  };
  ret.members[memberId] = rec;
  ret.favorReadyByMember[memberId] = true;
  return rec;
}

export function getRecruitedRetinueList(gameState) {
  const ret = ensureRetinueState(gameState);
  const order = ['ji_qian', 'niu_gao', 'zhang_xian'];
  return order
    .filter((id) => Boolean(ret.members[id]))
    .map((id) => ({
      ...RETINUE_ROSTER_DEFS[id],
      ...ret.members[id]
    }));
}

export function assignRetinueAssistance(gameState, memberId, taskId) {
  const ret = ensureRetinueState(gameState);
  const member = ret.members[memberId];
  if (!member) {
    return { ok: false, reason: '该同袍尚未入驻营帐，无法委派协办' };
  }
  ret.assignments[taskId] = memberId;
  member.loyalty = Math.min(100, (member.loyalty || 80) + 4);

  const c = ensureChronicleState(gameState);
  if (c && taskId.startsWith('wall_patrol_')) {
    c.wallPatrolAssignments = c.wallPatrolAssignments || {};
    c.wallPatrolAssignments[memberId] = taskId;
  }

  const taskDesc = {
    wall_patrol_alley: '今夜暗伏北城暗巷截断细作退路',
    wall_patrol_tavern: '今夜扮作醉客坐镇酸枣门酒肆堵截外应',
    granary_audit: '随行协核城南粮仓账册封存霉米物证',
    vol2_supply_escort: '押护河防军粮兼作前军副将'
  }[taskId] || '随行协办军务';

  return {
    ok: true,
    memberId,
    taskId,
    narrative: `已向${member.name}交托分工：${taskDesc}（同袍默契提升）。`
  };
}

/**
 * 为 1v1 关键实战生成真实可触发的常驻同袍人情援护牌（接入 duel_card_engine favorCardId）
 */
export function buildActiveRetinueFavorCards(gameState, preferredIds = null) {
  const ret = ensureRetinueState(gameState);
  const ids = Array.isArray(preferredIds) && preferredIds.length
    ? preferredIds
    : ['niu_gao', 'ji_qian', 'zhang_xian'];
  const out = [];
  for (const id of ids) {
    if (!ret.members[id]) continue;
    const def = RETINUE_ROSTER_DEFS[id];
    if (!def?.favorCard) continue;
    out.push({ ...def.favorCard, consumed: false });
  }
  return out;
}

/**
 * 随卷一七段及卷二动态换词的常驻亲随活人对谈剧场（100% 符合 SPEC-114 乒乓与无方括号门禁）
 */
export function getRetinueDialogueForCurrentStage(gameState, memberId) {
  const def = RETINUE_ROSTER_DEFS[memberId];
  if (!def) throw new Error(`未知亲随编号: ${memberId}`);
  const ret = ensureRetinueState(gameState);
  const rec = ret.members[memberId];
  if (rec) rec.talkCount = (rec.talkCount || 0) + 1;

  const playerChar = gameState?.roster?.characters?.[gameState.playerId] || { id: 'yue_fei', name: '岳飞' };
  const c = ensureChronicleState(gameState);
  const stageId = c?.stageId || 'grassroots_twin_cases';
  const rations = c?.outskirtsRationDays ?? 10;
  const settled = Boolean(c?.outskirtsSettled);
  const villageLv = gameState?.prologue?.villageLevel || 1;
  const memberChar = gameState?.roster?.characters?.[memberId] || {
    id: def.id,
    name: def.name,
    portraitId: def.portraitId,
    faction: def.faction
  };

  if (memberId === 'ji_qian') {
    if (!settled && (stageId === 'road_ji_qian' || stageId === 'kaifeng_gate_snub' || stageId === 'barracks_enlist_niugao')) {
      return {
        id: `retinue_talk_ji_qian_${stageId}`,
        eraSeal: '营帐',
        locationSub: '汴京城西 · 客舍灯下',
        locationTitle: '与吉倩夜话城外弟兄',
        endCueLabel: '回帐整备',
        backdropSrc: './assets/prologue/bg_yue_cottage_dawn.jpg',
        leftChar: playerChar,
        rightChar: memberChar,
        beats: [
          {
            id: 'rt_jq_e1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: '风雪敲打客舍窗纸，吉倩正借着残灯擦拭钢刀，眉头拧成一道深沟。'
          },
          {
            id: 'rt_jq_e2',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '吉倩',
            text: `「岳兄弟，方才城外窑口摸进来的小弟捎话——三百八十号人挤在破砖窑里，手里存粮拢共还能撑 ${rations} 天。留守司杜充那帮门官把咱们当贼防，弟兄们心里都悬着呢。」`
          },
          {
            id: 'rt_jq_e3',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「我心里有数。杜充的人越是冷眼卡咱们，咱们越不能乱了章法——只要我在城西校场扎下脚跟，第一桩事便是替城外弟兄把军籍和口粮撕开一道口子。」'
          },
          {
            id: 'rt_jq_e4',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '吉倩',
            text: '「俺信你！只是杜充那厮瞧着阴得很，弟兄们这两夜在城外冻得直跺脚，你看要不要先吩咐窑口那边几句？」'
          },
          {
            id: 'rt_jq_e_choice',
            kind: 'choice',
            choicePromptText: '安抚吉倩与城外三百八十弟兄',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            branchPrompt: true,
            choices: [
              {
                id: 'jq_encourage_hold',
                intentTitle: '嘱托弟兄忍寒守约',
                subNote: '严守不扰民之诺，静候前军录籍',
                reply: '「烦你明日拂晓出城传话：宁可我卖枪典衣贴补糙米，绝不叫弟兄们再落人口实。守住这几日，定有出头之日！」',
                followup: '「有你这句兜底的话，窑口那三百八十条汉子心里就稳了一大半！放心，俺亲自盯着，绝不叫人给杜充递刀子！」'
              },
              {
                id: 'jq_scout_granary',
                intentTitle: '请吉倩暗查城南粮仓',
                subNote: '借河朔游骑耳目摸清军粮去向',
                reply: '「你带两个机灵弟兄白日去城南粮仓外转转，瞧瞧杜充手下那些仓吏到底把前军的新米倒腾到哪儿去了。」',
                followup: '「哈哈，摸哨探路本就是俺们河朔汉子的老本行！明日太阳落山前，准给你摸个底朝天！」'
              }
            ]
          },
          {
            id: 'rt_jq_e_reply',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            dynamicText: 'reply',
            text: '「守住这几日，定有出头之日！」'
          },
          {
            id: 'rt_jq_e_follow',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '吉倩',
            dynamicText: 'followup',
            text: '「放心，俺亲自盯着！」'
          }
        ]
      };
    }

    if (stageId === 'first_grand_council' || c?.volumeId === 'vol2_heshuo_edge') {
      return {
        id: `retinue_talk_ji_qian_council`,
        eraSeal: '营帐',
        locationSub: '东京城西 · 先锋营帐',
        locationTitle: '与吉倩抚今追昔',
        endCueLabel: '回帐整备',
        backdropSrc: './assets/scenes/scene_ezhou_camp.webp',
        leftChar: playerChar,
        rightChar: memberChar,
        beats: [
          {
            id: 'rt_jq_c1',
            kind: 'narration',
            paceProfile: 'natural',
            focusSide: 'none',
            leftVisible: false,
            rightVisible: false,
            text: '营帐炭盆烧得正旺，吉倩身上已换上整肃的宋军青布战袄，正笑着替你掸去肩头雪沫。'
          },
          {
            id: 'rt_jq_c2',
            kind: 'dialogue',
            paceProfile: 'natural',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '吉倩',
            text: '「岳大哥，搁在磁相雪隘那会儿，俺做梦也不敢想三百八十号流民真能穿正经军服吃官粮，更没想到你如今竟要迈进东京留守司大帐与诸将同席议事！」'
          },
          {
            id: 'rt_jq_c3',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            text: '「这一步不是我一人走出来的。若无城外弟兄忍寒守纪、若无你在滑州与酸枣门替我压住后路，我哪能站到今日这步田地。」'
          },
          {
            id: 'rt_jq_c4',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '吉倩',
            text: '「嘿，自家弟兄不说两家话！往后进了大帐，杜充那老贼定然还要使绊子——营里这帮河朔骑兵我都给你操练得滚瓜烂熟，大哥只管放手去干！」'
          },
          {
            id: 'rt_jq_c_choice',
            kind: 'choice',
            choicePromptText: '向吉倩托付先锋游骑重任',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            branchPrompt: true,
            choices: [
              {
                id: 'jq_c_vanguard',
                intentTitle: '紧盯北岸冰情待命渡河',
                subNote: '磨砺河朔轻骑锐气，静候北伐号令',
                reply: '「河冰一日厚过一日，你带熟路的弟兄盯死北岸浅滩。他日老帅一声令下，咱们第一个杀回磁州！」',
                followup: '「哈哈，就等大哥这句话！俺这就回马棚备好双份草料，随时听令渡河！」'
              },
              {
                id: 'jq_c_guard',
                intentTitle: '暗防杜充余党营中生事',
                subNote: '严守先锋营粮草门禁与军纪',
                reply: '「明枪易躲，暗箭难防。如今咱们刚进大帐最扎眼，营中粮草门禁你多替我留心，别叫小人钻了空子。」',
                followup: '「明白！谁敢往咱们先锋营里塞霉米安细作，俺头一个拧下他脑袋！」'
              }
            ]
          },
          {
            id: 'rt_jq_c_reply',
            kind: 'dialogue',
            paceProfile: 'solemn',
            focusSide: 'left',
            leftVisible: true,
            rightVisible: true,
            isSelf: true,
            hideSpeakerLabel: true,
            dynamicText: 'reply',
            text: '「他日老帅一声令下，咱们杀回河北！」'
          },
          {
            id: 'rt_jq_c_follow',
            kind: 'dialogue',
            paceProfile: 'brisk',
            focusSide: 'right',
            leftVisible: true,
            rightVisible: true,
            speaker: '吉倩',
            dynamicText: 'followup',
            text: '「随时听大哥差遣！」'
          }
        ]
      };
    }

    return {
      id: `retinue_talk_ji_qian_mid`,
      eraSeal: '营帐',
      locationSub: '汴京城西 · 效用营帐',
      locationTitle: '与吉倩议城防粮事',
      endCueLabel: '回帐整备',
      backdropSrc: './assets/scenes/scene_ezhou_camp.webp',
      leftChar: playerChar,
      rightChar: memberChar,
      beats: [
        {
          id: 'rt_jq_m1',
          kind: 'narration',
          paceProfile: 'natural',
          focusSide: 'none',
          leftVisible: false,
          rightVisible: false,
          text: '吉倩掀帘带进一阵寒风，搓着冻红的手坐到炭盆边，低声细数今日城郊打探来的动静。'
        },
        {
          id: 'rt_jq_m2',
          kind: 'dialogue',
          paceProfile: 'natural',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '吉倩',
          text: settled
            ? '「城外三百八十号弟兄总算吃上热乎官粮了！今早点卯个个精神抖擞，都念叨着岳大哥没白疼咱们。」'
            : `「岳大哥，城外弟兄的口粮如今只剩 ${rations} 天光景，好在牛皋那夯货日日陪着巡营压场子，没出半点乱子。」`
        },
        {
          id: 'rt_jq_m3',
          kind: 'dialogue',
          paceProfile: 'natural',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          isSelf: true,
          hideSpeakerLabel: true,
          text: settled
            ? '「吃饱穿暖只是第一步。北岸金骑这几日游哨愈来愈近，叫弟兄们把兵刃磨亮，很快便有硬仗。」'
            : '「辛苦你们顶住这口气。城南粮仓和酸枣门两桩差事办妥了，刘统制便再没借口压着名册。」'
        },
        {
          id: 'rt_jq_m4',
          kind: 'dialogue',
          paceProfile: 'brisk',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '吉倩',
          text: '「对头！酸枣门北边那些黑漆漆的暗巷俺都踩熟了，今夜要是巡防抓金探，大哥只管把断后路的事交给俺！」'
        },
        {
          id: 'rt_jq_m_choice',
          kind: 'choice',
          choicePromptText: '回应吉倩请缨',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          branchPrompt: true,
          choices: [
            {
              id: 'jq_m_assign',
              priority: 'primary',
              seal: '派',
              intentTitle: '托付暗盯北城暗巷',
              subNote: '酸枣门夜防时截断细作退路',
              reply: '「好，酸枣门北巷就交给你。记着见赤灯先别打草惊蛇，等我哨声一响再封死巷口！」',
              followup: '「妥妥的！有俺吉倩卡着北巷，连只野猫也休想钻出城去！」'
            },
            {
              id: 'jq_m_drink',
              intentTitle: '先喝碗热姜汤驱寒',
              subNote: '同袍共饮暖身后再行巡营',
              reply: '「外头雪大，先把锅里热姜汤喝了再走。打硬仗之前，人可不能先冻垮了。」',
              followup: '「哈哈，跟着岳大哥就是暖心！干了这碗，咱这就去盯哨！」'
            }
          ]
        },
        {
          id: 'rt_jq_m_reply',
          kind: 'dialogue',
          paceProfile: 'natural',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          isSelf: true,
          hideSpeakerLabel: true,
          dynamicText: 'reply',
          text: '「北巷就交给你了。」'
        },
        {
          id: 'rt_jq_m_follow',
          kind: 'dialogue',
          paceProfile: 'brisk',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '吉倩',
          dynamicText: 'followup',
          text: '「妥妥的！」'
        }
      ]
    };
  }

  if (memberId === 'niu_gao') {
    const hometownLine = villageLv >= 3
      ? '「俺临出汤阴前，乡亲们正围着你修的保甲木栅喝义粥，连姚伯母气色都比去年冬里强多了！」'
      : villageLv >= 2
        ? '「俺临走时还去看了姚伯母，你修缮的冬灶烧得暖烘烘的，集市上大伙儿提起你重立公秤都竖大拇指！」'
        : '「俺临走前帮姚伯母劈满了一院子冬柴，伯母只嘱咐俺到了汴京劝你莫太拼命，记得添衣。」';
    return {
      id: `retinue_talk_niu_gao_${stageId}`,
      eraSeal: '营帐',
      locationSub: '汴京城西 · 效用营帐',
      locationTitle: '与发小牛皋浊酒夜谈',
      endCueLabel: '回帐整备',
      backdropSrc: './assets/scenes/scene_ezhou_camp.webp',
      leftChar: playerChar,
      rightChar: memberChar,
      beats: [
        {
          id: 'rt_ng_1',
          kind: 'narration',
          paceProfile: 'natural',
          focusSide: 'none',
          leftVisible: false,
          rightVisible: false,
          text: '牛皋拍开一坛粗瓷浊酒，大马金刀往矮凳上一坐，手里一对熟铁简擦得泛青光。'
        },
        {
          id: 'rt_ng_2',
          kind: 'dialogue',
          paceProfile: 'brisk',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '牛皋',
          text: stageId === 'first_grand_council' || c?.volumeId === 'vol2_heshuo_edge'
            ? '「哈哈！鹏举哥，明天五鼓你就要穿官袍进留守司大帐跟那帮大官平起平坐啦！想想杜充那张臭脸，俺今晚能多干三大碗！」'
            : `「鹏举哥，别老皱着眉看案卷了！${hometownLine}」`
        },
        {
          id: 'rt_ng_3',
          kind: 'dialogue',
          paceProfile: 'natural',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          isSelf: true,
          hideSpeakerLabel: true,
          text: stageId === 'first_grand_council' || c?.volumeId === 'vol2_heshuo_edge'
            ? '「少喝点罢，进了大帐反而是风口浪尖。杜充绝不会咽下辕门那口气，以后军中行止更要步步小心。」'
            : '「辛苦你一路惦记着俺娘。眼下刚在刘统制手下谋了个末等什长，处处受杜充那边掣肘，倒叫你跟着住通铺受委屈了。」'
        },
        {
          id: 'rt_ng_4',
          kind: 'dialogue',
          paceProfile: 'brisk',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '牛皋',
          text: '「呸！什么委屈不委屈！俺卖了瘦骡子跑这几百里，图的就是跟你一起杀金贼！城南粮仓那些黑心仓吏还是酸枣门酒肆里的金狗暗探，你点个头，俺提铁锏替你开路！」'
        },
        {
          id: 'rt_ng_choice',
          kind: 'choice',
          choicePromptText: '与牛皋商议眼下分工',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          branchPrompt: true,
          choices: [
            {
              id: 'ng_assign_tavern',
              priority: 'primary',
              seal: '派',
              intentTitle: '托付蹲守酸枣门酒肆',
              subNote: '扮醉客堵死城门外应暗线',
              reply: '「那可正好派上用场——酸枣门酒肆鱼龙混杂，你坐里头大声喝酒装粗人，专盯半夜出城打暗号的细作！」',
              followup: '「哈哈！喝酒抓奸细两不误，这差事简直是给俺老牛量身定做的！」'
            },
            {
              id: 'ng_remind_discipline',
              intentTitle: '嘱他切忌冲动先拿实证',
              subNote: '稳住性情，莫落政敌口实',
              reply: '「杜充正满世界找咱们的把柄，你的双锏留着砸金骑脑袋，对付城里这帮蛀虫得拿住账册实证再动手。」',
              followup: '「行行行，全听鹏举哥的！俺先忍着不砸他们大门，可真要上阵救人时你可别拦俺！」'
            }
          ]
        },
        {
          id: 'rt_ng_reply',
          kind: 'dialogue',
          paceProfile: 'natural',
          focusSide: 'left',
          leftVisible: true,
          rightVisible: true,
          isSelf: true,
          hideSpeakerLabel: true,
          dynamicText: 'reply',
          text: '「对付城里蛀虫得拿住实证再动手。」'
        },
        {
          id: 'rt_ng_follow',
          kind: 'dialogue',
          paceProfile: 'brisk',
          focusSide: 'right',
          leftVisible: true,
          rightVisible: true,
          speaker: '牛皋',
          dynamicText: 'followup',
          text: '「全听鹏举哥的！」'
        }
      ]
    };
  }

  // zhang_xian
  return {
    id: `retinue_talk_zhang_xian_${stageId}`,
    eraSeal: '营帐',
    locationSub: '东京城西 · 先锋营帐',
    locationTitle: '与张宪论枪议军',
    endCueLabel: '回帐整备',
    backdropSrc: './assets/scenes/scene_ezhou_camp.webp',
    leftChar: playerChar,
    rightChar: memberChar,
    beats: [
      {
        id: 'rt_zx_1',
        kind: 'narration',
        paceProfile: 'natural',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '张宪正伏案核对先锋营新领的箭矢甲胄簿册，见你推帘而入，立即搁笔起身拱手。'
      },
      {
        id: 'rt_zx_2',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '张宪',
        text: '「岳兄回来了。吉倩带入营的三百八十名河北弟兄我都造册编伍妥当，牛兄也把前队器械验过一遍，唯有杜副留守那边今早又遣人来查点军粮损耗。」'
      },
      {
        id: 'rt_zx_3',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「劳子刚费心了。你本在前军有稳妥前程，偏肯请调入我这刚立起来的新营，不怕杜充连你一并忌恨？」'
      },
      {
        id: 'rt_zx_4',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '张宪',
        text: '「自校场那一枪起，宪便知岳兄非池中之物。乱世从军，宁随真能带兵杀回河朔的明主顶风冒雪，也不愿在庸官帐下苟且偷安。」'
      },
      {
        id: 'rt_zx_choice',
        kind: 'choice',
        choicePromptText: '向张宪托付军务或邀约演武',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        branchPrompt: true,
        choices: [
          {
            id: 'zx_entrust_roster',
            intentTitle: '托付营中粮籍与军纪',
            subNote: '与张宪共立先锋营铁律法度',
            reply: '「得子刚相助如虎添翼！自今日起，营中粮籍赏罚由你总核——冻死不拆屋、饿死不掳掠，咱把这条铁律刻进骨子里。」',
            followup: '「宪定不负重托！账目清白如水，任杜充派多少人来查，也休想挑出半分毛病！」'
          },
          {
            id: 'zx_discuss_spear',
            intentTitle: '共研钩镰破骑阵法',
            subNote: '推演克制铁浮屠重骑的枪阵',
            reply: '「金军铁骑最重正面冲阵，待大帐议事之后，你我抽空在校场推演几套钩镰破骑与侧翼合围的阵法。」',
            followup: '「正合我意！宪已绘就半卷草图，随时静候岳兄斧正！」'
          }
        ]
      },
      {
        id: 'rt_zx_reply',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        isSelf: true,
        hideSpeakerLabel: true,
        dynamicText: 'reply',
        text: '「得子刚相助如虎添翼！」'
      },
      {
        id: 'rt_zx_follow',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        speaker: '张宪',
        dynamicText: 'followup',
        text: '「宪定不负重托！」'
      }
    ]
  };
}

/**
 * 卷一终章高潮：《首次列席东京留守司大帐》全屏群像大戏（100% 符合 SPEC-114 零霸麦/无方括号门禁）
 */
export function buildFirstGrandCouncilSceneSpec(gameState) {
  const playerChar = gameState?.roster?.characters?.[gameState.playerId] || { id: 'yue_fei', name: '岳飞' };
  const zongZe = gameState?.roster?.characters?.zong_ze || COUNCIL_CAST.zong_ze;
  const wangYan = gameState?.roster?.characters?.wang_yan || COUNCIL_CAST.wang_yan;
  const hasDuLeverage = (gameState?.leverageBag || []).some((ev) => !ev.consumed && /杜充|粮/.test(ev.evidenceText || ''));

  const councilChoices = [
    {
      id: 'cross_river_vanguard',
      priority: 'primary',
      seal: '渡',
      tone: 'cinnabar',
      intentTitle: '力主主动渡河试锋',
      subNote: '请缨率先锋营联合太行义军北渡奇袭',
      reply: '「回老帅与诸位统制！金人以为大宋只敢缩首城下，与其坐等河冰冻透被动挨打，不如趁其前锋未稳，遣精骑主动渡河试锋、联合太行忠义社夹击！」',
      followup: '「哈哈，好一股吞虎气魄！王彦、刘浩听见没有——老夫就缺这等敢向北岸亮剑的先锋！唯杜副留守面沉如水，冷哼一声偏过头去。」'
    },
    {
      id: 'fortify_river_supply',
      priority: 'primary',
      seal: '固',
      tone: 'celadon',
      intentTitle: '主张先固沿河堡垒与粮道',
      subNote: '沿河连筑控河堡垒，整顿前线冬粮',
      reply: '「回老帅！严冬渡河粮草最难续接，末将以为当先沿风陵渡至滑州连筑二十四座控河堡垒，清查各仓冬粮直供前营，令金骑寸步难进，再择机北伐！」',
      followup: '「沉稳老辣，滴水不漏！连素来严苛的刘浩亦抚掌称善，老帅当场批拨沿河军粮四百石交你督运，杜充一时竟寻不出半句挑刺之词。」'
    },
    {
      id: 'impeach_grain_corrupt',
      priority: 'primary',
      seal: '劾',
      tone: 'gold',
      intentTitle: hasDuLeverage ? '拍案亮证弹劾杜充蠹虫' : '当堂直斥军粮霉烂蠹虫',
      subNote: '严查粮司克扣弊政，整肃满堂风纪',
      reply: hasDuLeverage
        ? '「欲破金骑，必先除内蠹！前日城南粮仓以陈年霉米克扣河北义勇口粮，末将已于樊楼查获倒卖官米实证——请问杜副留守，此案当如何严办？！」'
        : '「欲御强敌，必先安士心！城南粮仓近来频现陈年霉米，克扣前线弟兄冬饷，若不趁今日大帐严查粮司蠹虫，将士寒心何以守城？！」',
      followup: '「满堂鸦雀无声！杜充猛拍案几色变怒目，宗泽却冷声喝住杜充、当场传令严核粮司旧账，目视岳飞颔首赞道：『铁骨铮铮，不负此席！』」'
    }
  ];

  return {
    id: 'yue_1126_first_grand_council',
    eraSeal: '卷一终',
    locationSub: '东京留守司正堂 · 朔日五鼓大帐评定',
    locationTitle: '首次列席留守司大帐',
    endCueLabel: '展阅卷一结卷画卷',
    backdropSrc: './assets/scenes/scene_kaifeng_shuaitang.jpg',
    leftChar: playerChar,
    rightChar: zongZe,
    beats: [
      {
        id: 'fgc_1',
        kind: 'narration',
        paceProfile: 'solemn',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '次月初一五鼓雷动，漫天飞雪映照东京留守司朱漆大门。你整了整新赐的青年铁甲官袍，在辕门亲兵朗声唱名中，第一次昂首跨过那道昔日门官冷眼相拒的高槛。'
      },
      {
        id: 'fgc_2',
        kind: 'narration',
        paceProfile: 'natural',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '正堂之内炭火通明，诸路统制按序分列。白发老帅宗泽端坐主位含笑抚须，副席上的杜充垂眼抿茶、神色阴沉，王彦与刘浩分别立于武班前席。'
      },
      {
        id: 'fgc_3',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        rightChar: zongZe,
        speaker: '宗泽',
        text: '「诸位统制，今日大帐新添一席——相州汤阴岳飞，自白身入校场、平粮弊、擒夜探、救滑州百姓于胡刀之下，今破格拔为留守司准统制，赐入大帐共议北伐！」'
      },
      {
        id: 'fgc_4',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        rightChar: zongZe,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「末将岳飞，拜见老帅，见过诸位大人与前辈！出身微末蒙此重托，唯有一腔热血、一杆铁枪报效山河！」'
      },
      {
        id: 'fgc_5',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        rightChar: wangYan,
        speaker: '王彦',
        text: '「哈哈，好一个精神抖擞的河北后生！早听闻你在磁相道上义服三百八十壮士，今日能在大帐与你同席，老夫先替河朔父老道一声贺！」'
      },
      {
        id: 'fgc_6',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        rightChar: wangYan,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「王统制赤心八字军威震太行，末将在汤阴时便久仰大名。他日北岸有警，愿随王统制并肩死守黄河！」'
      },
      {
        id: 'fgc_7',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        rightChar: COUNCIL_CAST.liu_hao,
        speaker: '刘浩',
        text: '「嗯，昔日在城西校场我曾疑你年少浮躁，如今方知老帅眼光独到。既入了正堂，往后前军粮道与河防，便多仰仗岳统制了。」'
      },
      {
        id: 'fgc_8',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        rightChar: COUNCIL_CAST.liu_hao,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「刘统制严于治军，当日校场点验与双案历练令末将受益匪浅，岳飞铭记在心。」'
      },
      {
        id: 'fgc_9',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        rightChar: COUNCIL_CAST.du_chong,
        speaker: '杜充',
        text: '「哼，满堂尽是贺喜之声，本官倒要泼一盆冷水——留守司大帐议的是军国大事，不是乡野比武。既坐上这张椅子，岳准统制且说说，眼下黄河冰封将至，你凭什么守住东京？」'
      },
      {
        id: 'fgc_10',
        kind: 'thought',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        rightChar: COUNCIL_CAST.du_chong,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '满堂目光齐齐落在我身上。白身受辱、校场挥汗、粮仓查账、雪夜擒探、滑州血战……一路熬到今日，大帐上的第一句话，绝不能有半分怯懦！'
      },
      {
        id: 'fgc_choice',
        kind: 'choice',
        choicePromptText: '首次列席留守司大帐，亮出你的北岸防务主张',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        rightChar: zongZe,
        branchPrompt: true,
        choices: councilChoices
      },
      {
        id: 'fgc_reply',
        kind: 'dialogue',
        paceProfile: 'impact',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        rightChar: zongZe,
        isSelf: true,
        hideSpeakerLabel: true,
        dynamicText: 'reply',
        text: '「末将请缨北渡试锋！」'
      },
      {
        id: 'fgc_reaction',
        kind: 'narration',
        paceProfile: 'solemn',
        focusSide: 'none',
        leftVisible: true,
        rightVisible: true,
        rightChar: zongZe,
        dynamicText: 'followup',
        text: '诸将神色各异，宗泽抚须微笑，杜充目露寒光。'
      },
      {
        id: 'fgc_urgent_1',
        kind: 'narration',
        paceProfile: 'impact',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: '大帐议事正酣，忽然辕门外一声凄厉马嘶撕裂雪幕！一名浑身冰霜、背插三支红羽急递令箭的信使撞开正堂大门滚鞍跪倒——'
      },
      {
        id: 'fgc_urgent_2',
        kind: 'dialogue',
        paceProfile: 'impact',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        rightChar: COUNCIL_CAST.urgent_courier,
        speaker: '八百里急递马卒',
        text: '「报——！金军四太子完颜宗弼铁骑前锋已逼近黄河风陵渡，洛阳与颍昌方向烽火连天，北岸渡口告急！」'
      },
      {
        id: 'fgc_urgent_3',
        kind: 'dialogue',
        paceProfile: 'impact',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        rightChar: zongZe,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「终于来了……老帅，末将麾下先锋营与吉倩、牛皋、张宪早已枕戈待旦，请老帅即刻点将！」'
      },
      {
        id: 'fgc_urgent_4',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        rightChar: zongZe,
        speaker: '宗泽',
        text: '「好！锵啷一声宝剑出鞘——诸将听令！自今日起，东京大帐再无闲日，随老夫迎击金骑，誓要杀过黄河去！」'
      }
    ]
  };
}

/**
 * 卷二起每 30 天《东京留守司月度大帐评定》
 */
export function buildMonthlyCouncilSceneSpec(gameState) {
  const playerChar = gameState?.roster?.characters?.[gameState.playerId] || { id: 'yue_fei', name: '岳飞' };
  const zongZe = gameState?.roster?.characters?.zong_ze || COUNCIL_CAST.zong_ze;
  const c = ensureChronicleState(gameState);
  const sessionNo = (c?.monthlyCouncil?.sessionCount || 0) + 1;
  const pressure = c?.jinPressure ?? 45;

  const choices = [
    {
      id: 'scout_yellow_river_mandate',
      priority: 'primary',
      seal: '巡',
      tone: 'cinnabar',
      intentTitle: '请领巡河令 · 驰援风陵渡',
      subNote: '拨付军资三百贯，遏阻金骑渡河',
      reply: '「末将请领本月头一道军令：亲率轻骑巡查黄河风陵渡与太行一线，压制金骑渡河势头！」',
      followup: '「准奏！拨付军资三百贯，限期三十日奏捷归报，杜副留守勿再拖延粮马！」'
    },
    {
      id: 'grain_fortification_mandate',
      priority: 'primary',
      seal: '粮',
      tone: 'celadon',
      intentTitle: '请领筹粮令 · 整备沿河粮甲',
      subNote: '督运沿线军粮与步人重甲充实前营',
      reply: '「末将愿领筹粮督械之令，整顿汴京至颍昌沿途军仓与步人甲工坊，令前线再无断饷之忧！」',
      followup: '「兵马未动粮草先行，老夫准你全权督办本月粮械！」'
    },
    {
      id: 'kaifeng_battle_mandate',
      priority: 'primary',
      seal: '战',
      tone: 'gold',
      intentTitle: '请领出征令 · 北郊列阵迎敌',
      subNote: '点齐本部精锐直奔黄河南岸迎战金骑',
      reply: '「金骑前锋已近京畿，请老帅准我拔营出城，在黄河南岸列阵迎战铁浮屠，斩旗振奋全城军心！」',
      followup: '「壮哉！老夫亲擂战鼓为你壮行，去把金贼帅旗挑落马下！」'
    }
  ];

  return {
    id: `monthly_grand_council_${sessionNo}`,
    eraSeal: '评定',
    locationSub: `东京留守司正堂 · 第 ${sessionNo} 届朔日大帐评定`,
    locationTitle: '留守司月度大帐评定',
    endCueLabel: '领命退帐',
    backdropSrc: './assets/scenes/scene_kaifeng_shuaitang.jpg',
    leftChar: playerChar,
    rightChar: zongZe,
    beats: [
      {
        id: 'mc_1',
        kind: 'narration',
        paceProfile: 'natural',
        focusSide: 'none',
        leftVisible: false,
        rightVisible: false,
        text: `朔日五鼓再响，诸路统制齐聚留守司大帐。案上北岸烽报已积寸许，金军南窥压力直逼 ${pressure} 分。`
      },
      {
        id: 'mc_2',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        rightChar: zongZe,
        speaker: '宗泽',
        text: '「光阴荏苒又是一月。诸将上月戍守辛劳，老夫俱记在功簿之上。只是金骑势盛，本月三十日军令状，岳统制欲担何责？」'
      },
      {
        id: 'mc_3',
        kind: 'dialogue',
        paceProfile: 'natural',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        rightChar: zongZe,
        isSelf: true,
        hideSpeakerLabel: true,
        text: '「回老帅，先锋营士卒日夜操练不辍，吉倩、牛皋、张宪俱在帐外候命。请老帅示下本月军令！」'
      },
      {
        id: 'mc_4',
        kind: 'dialogue',
        paceProfile: 'brisk',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        rightChar: COUNCIL_CAST.du_chong,
        speaker: '杜充',
        text: '「军令状立下便无戏言，倘若三十日后空手而归，休怪本官按军法追责！」'
      },
      {
        id: 'mc_choice',
        kind: 'choice',
        choicePromptText: '择定本月东京留守司三十日军令状',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        rightChar: zongZe,
        branchPrompt: true,
        choices
      },
      {
        id: 'mc_reply',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'left',
        leftVisible: true,
        rightVisible: true,
        rightChar: zongZe,
        isSelf: true,
        hideSpeakerLabel: true,
        dynamicText: 'reply',
        text: '「末将领命！」'
      },
      {
        id: 'mc_followup',
        kind: 'dialogue',
        paceProfile: 'solemn',
        focusSide: 'right',
        leftVisible: true,
        rightVisible: true,
        rightChar: zongZe,
        speaker: '宗泽',
        dynamicText: 'followup',
        text: '「准奏！」'
      }
    ]
  };
}

export function resolveMonthlyCouncilOutcome(gameState, choiceId = 'scout_yellow_river_mandate') {
  const c = ensureChronicleState(gameState);
  const player = gameState?.roster?.characters?.[gameState.playerId];
  c.monthlyCouncil.sessionCount = (c.monthlyCouncil.sessionCount || 0) + 1;
  c.monthlyCouncil.daysUntilNext = c.monthlyCouncil.intervalDays || 30;
  c.monthlyCouncil.due = false;
  c.monthlyCouncil.activeMandateKey = choiceId;

  if (choiceId === 'kaifeng_battle_mandate') {
    c.monthlyCouncil.activeMandate = '汴京北郊迎战金骑前锋';
    c.jinPressure = Math.max(15, (c.jinPressure || 45) - 15);
    gameState.merit = (gameState.merit || 0) + 75;
    return {
      ok: true,
      launchBattleTemplate: 'frozen_yellow_river',
      narrative: '已立下月度军令状，即刻点兵赴汴京北郊迎击金骑前锋！'
    };
  }

  if (choiceId === 'grain_fortification_mandate') {
    c.monthlyCouncil.activeMandate = '筹措河防冬粮与步人甲';
    gameState.supplies = gameState.supplies || { grain: 0, warhorses: 0, heavyGear: 0 };
    gameState.supplies.grain += 600;
    gameState.supplies.heavyGear += 15;
    gameState.merit = (gameState.merit || 0) + 65;
    if (player) gainCultivation(player, 'governance', 2, '月度大帐统筹河防粮械');
    return {
      ok: true,
      narrative: '月度大帐领命统筹河防粮械！军粮 +600 石、重械 +15、功勋 +65。'
    };
  }

  c.monthlyCouncil.activeMandate = '风陵渡与河朔斥候巡防';
  c.jinPressure = Math.max(15, (c.jinPressure || 45) - 18);
  gameState.merit = (gameState.merit || 0) + 70;
  if (gameState.ledger) {
    gameState.ledger.publicTreasury = roundSongGuan((gameState.ledger.publicTreasury || 0) + 300);
  }
  if (player) gainCultivation(player, 'strategy', 2, '月度大帐领命巡防黄河津渡');
  try {
    if (gameState?.world?.playerLocation?.nodeId === 'kaifeng' && !gameState.activeCases?.case_kaifeng_yellow_river_scout) {
      commissionCaseAtNode(gameState, 'case_kaifeng_yellow_river_scout');
    }
  } catch {
    // ignore if already done
  }
  return {
    ok: true,
    narrative: '月度大帐领命驰援黄河前线！拨公库军资 +300 贯、功勋 +70，金军逼近压力骤降。'
  };
}
