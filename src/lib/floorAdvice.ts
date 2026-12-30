import type { Kind, Mark } from './floorMarkers';
import { compassOrder, trigrams } from './floorStars';
import type { Lang } from './i18n';

export function floorAdvice(lang: Lang, coverage: number[], dirs: string[], names: string[],
  marks: Mark[], indices: number[], label: (kind: Kind) => string) {
  const t = (cn: string, tw: string, ja: string) => lang === 'zh-CN' ? cn : lang === 'zh-TW' ? tw : ja;
  const position = (cell: number) => {
    const i = compassOrder.indexOf(dirs[cell]);
    if (i < 0) return names[cell];
    const symbol = lang === 'zh-CN' ? '坎艮震巽离坤兑乾'[i] : trigrams[i];
    return names[cell] + ' · ' + symbol + '（' + '水土木木火土金金'[i] + '）';
  };
  const cards: {title: string; body: string}[] = [];
  const min = Math.min(...coverage.filter((_, i) => i !== 4));
  if (min < 100) {
    const locations = coverage.flatMap((v, i) => i !== 4 && v === min ? [position(i)] : []);
    cards.push({
      title: locations.join('、') + ' · ' + t('覆盖', '覆蓋', '占有率') + ' ' + min + '%',
      body: t(
        '按单格计算，约有 ' + (100-min) + '% 在外墙之外。传统上常说的“缺角”，先看是不是阳台退进或斜墙造成的。沿外墙核对描边，确认无误后，看看转角旁有没有家具挡路。通行顺畅就不必添摆件。',
        '按單格計算，約有 ' + (100-min) + '% 在外牆之外。傳統上常說的「缺角」，先看是不是陽台退縮或斜牆造成的。沿外牆核對描邊，確認無誤後，看看轉角旁有沒有家具擋路。通行順暢就不必添擺件。',
        '各区画の約 ' + (100-min) + '% が外壁の外です。「欠け」に見えても、バルコニーや斜めの壁が原因の場合があります。輪郭を確認し、角で家具が通路を狭めていなければ、そのままで構いません。'),
    });
  }
  const tips: Record<Kind, string> = {
    door: t(
      '玄关讲究“开阔”。提着购物袋进门，换鞋时要侧身让门吗？如果要，先把门后的杂物移开，再走一遍。',
      '玄關講究「開闊」。提著購物袋進門，換鞋時要側身讓門嗎？如果要，先把門後的雜物移開，再走一遍。',
      '玄関はゆとりが大切です。買い物袋を持って靴を脱ぐ時に窮屈なら、扉の後ろを片付けてもう一度試しましょう。'),
    living: t(
      '沙发讲究“有靠”。坐下时若常有人从背后穿过，试把单椅转向家人，让通道从座位侧面经过。看看聊天时还会不会频频回头。',
      '沙發講究「有靠」。坐下時若常有人從背後穿過，試把單椅轉向家人，讓走道從座位側面經過。看看聊天時還會不會頻頻回頭。',
      '背後を人が通って落ち着かない時は、椅子を家族の方に向けて通路が横に来るようにし、会話に集中できるか試しましょう。'),
    bedroom: t(
      '卧室重在藏静。晚上从走廊开灯，光会直照枕头吗？如果会，先调一下灯的角度，再躺下看看。',
      '臥室重在藏靜。晚上從走廊開燈，光會直照枕頭嗎？如果會，先調一下燈的角度，再躺下看看。',
      '夜に廊下の明かりが枕元に届くなら、照明の向きを変え、横になってまぶしさを確かめましょう。'),
    bed: t(
      '躺下看看镜子里是否映出门口。若夜里人影晃动让你分心，先转动可移动的镜子，试一晚再决定要不要挪床。',
      '躺下看看鏡子裡是否映出門口。若夜裡人影晃動讓你分心，先轉動可移動的鏡子，試一晚再決定要不要挪床。',
      '枕元から鏡に出入口が映りますか。夜に人影が気になるなら、動かせる鏡の向きを変えて一晩試しましょう。'),
    kitchen: t(
      '两个人同时进厨房时，拿饮料的人会挤过做饭的人吗？若会，把常用杯子换到靠入口的柜子，再试着一起备餐。',
      '兩個人同時進廚房時，拿飲料的人會擠過做飯的人嗎？若會，把常用杯子換到靠入口的櫃子，再試著一起備餐。',
      '飲み物を取る人と料理する人がぶつかりそうなら、よく使うカップを入口側の棚に移して、二人で試しましょう。'),
    stove: t(
      '说到“水火相邻”，先看洗菜时水会不会溅到灶边。若会，把沥水篮移到水槽另一侧，看看台面能否保持干爽。',
      '說到「水火相鄰」，先看洗菜時水會不會濺到爐邊。若會，把瀝水籃移到水槽另一側，看看檯面能否保持乾爽。',
      '野菜を洗う時にコンロの近くまで水が飛ぶなら、水切りかごを流しの反対側に移し、水はねが減るか確認しましょう。'),
    bathroom: t(
      '浴室先看干湿分区。洗完澡，门外会留下湿脚印吗？若会，把浴巾挂到伸手可及的干区，试试擦干后再出门。',
      '浴室先看乾濕分區。洗完澡，門外會留下濕腳印嗎？若會，把浴巾掛到伸手可及的乾區，試試擦乾後再出門。',
      '入浴後に廊下に濡れた足跡が残るなら、手の届く乾いた場所にタオルを置き、足を拭いてから出てみましょう。'),
  };
  for (const kind of Object.keys(tips) as Kind[]) {
    const cells = new Set(marks.flatMap((m, i) => m.kind === kind && indices[i] >= 0 ? [indices[i]] : []));
    if (cells.size) cards.push({ title: label(kind) + ' · ' + [...cells].map(position).join('、'), body: tips[kind] });
  }
  return cards;
}
