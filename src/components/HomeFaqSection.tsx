import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Lang } from '../lib/i18n';

interface HomeFaqSectionProps {
  lang: Lang;
}

interface FaqItem {
  q: string;
  a: string;
}

const FAQ_DATA: Record<Lang, { eyebrow: string; title: string; subtitle: string; items: FaqItem[] }> = {
  'zh-CN': {
    eyebrow: '04 · 观象解惑',
    title: '排盘与合参常见问题',
    subtitle: '关于真太阳时校准、八字 × 紫微合参方法与不确定时辰的常见说明。',
    items: [
      {
        q: '什么是真太阳时排盘？为什么需要填写出生城市？',
        a: '北京时间（东经 120 度）与各地实际太阳高度存在经度时差，再叠加地球公转引起的均时差（Equation of Time），出生地越靠西或越靠东，偏差可达数十分钟甚至跨时辰。时猫观象内置中国大陆、港澳台、日本及海外主要城市经纬度，自动换算真太阳时；若接近时辰交界，校正前后的时辰可能不同。',
      },
      {
        q: '八字排盘和紫微斗数有什么区别？为什么推荐合参？',
        a: '子平八字擅长看五行旺衰、寒暖燥湿与十年大运的宏观节奏；紫微斗数通过十二宫与十四主星、四化飞星细腻呈现性格动机、人际关系与具体事件象意。两者合参可以互相印证，既看大势也看细节。',
      },
      {
        q: '如果不确定准确的出生时辰，还可以排盘吗？',
        a: '可以先输入大致时间生成基础八字年月日三柱与性格底色；若需要精准紫微十二宫与流年四化，可在排盘后点击「带盘预约详批」选择「反推定盘」，结合过往重要人生节点核对真实时辰。',
      },
      {
        q: '双人合盘可以测哪些关系？',
        a: '时猫观象的双人合盘支持情侣恋爱、暧昧观察、婚姻伴侣、朋友、家人以及商业合伙六种关系维度，从双方五行互补、日主生克、紫微夫妻宫与沟通节奏四个角度给出客观温柔的相处建议。',
      },
    ],
  },
  'zh-TW': {
    eyebrow: '04 · 觀象解惑',
    title: '排盤與合參常見問題',
    subtitle: '關於真太陽時校準、八字 × 紫微合參方法與不確定時辰的常見說明。',
    items: [
      {
        q: '什麼是真太陽時排盤？為什麼需要填寫出生城市？',
        a: '中原標準時間（東經 120 度）與各地實際太陽高度存在經度時差，再疊加地球公轉引起的均時差，出生地越偏西或偏東，偏差可達數十分鐘甚至跨越時辰。時猫觀象內建台灣、港澳、大陸、日本與海外主要城市經緯度，自動換算真太陽時；若接近時辰交界，校正前後的時辰可能不同。',
      },
      {
        q: '八字排盤和紫微斗數有什麼區別？為什麼推薦合參？',
        a: '子平八字擅長觀五行旺衰、寒暖燥濕與十年大運的宏觀節奏；紫微斗數則透過十二宮、十四主星與四化飛星細膩呈現性格動機、人際關係與具體事件象意。兩者合參可相互印證，既觀大勢也察細節。',
      },
      {
        q: '如果不確定準確的出生時辰，還可以排盤嗎？',
        a: '可以先輸入大致時間查看八字年月日三柱與性格底色；若需要精準紫微十二宮與流年四化，可在排盤後點擊「帶盤預約詳批」選擇「反推定盤」，透過過往重要經歷核對真實出生時辰。',
      },
      {
        q: '雙人合盤可以測哪些關係？',
        a: '時猫觀象的雙人合盤支援情侶戀愛、曖昧觀察、婚姻伴侶、朋友、家人及事業合夥六種關係維度，從雙方五行互補、日主生剋、紫微夫妻宮與溝通節奏四個角度提供客觀溫柔的相處建議。',
      },
    ],
  },
  'ja-JP': {
    eyebrow: '04 · よくある質問',
    title: '真太陽時・命盤作成のQ&A',
    subtitle: '真太陽時補正、四柱推命×紫微斗数の合参、出生時刻が不明な場合のご案内。',
    items: [
      {
        q: '真太陽時（しんたいようじ）とは何ですか？なぜ出生地が必要なのですか？',
        a: '標準時（日本標準時は東経135度）と実際の出生地の経度差および均時差を補正した時刻が真太陽時です。地域によっては数十分の差が生まれ、時柱や紫微斗数の命宮が切り替わることがあるため、都市経度から自動補正しています。',
      },
      {
        q: '四柱推命（八字）と紫微斗数の違いは何ですか？',
        a: '四柱推命は五行バランスや大運・流年といった大きな運気の流れを捉えるのに優れ、紫微斗数は十二宮と主星・四化を通じて性格傾向や人間関係、出来事の具体的な象意を細やかに読み解けます。両方を合参することで立体的な理解が深まります。',
      },
      {
        q: '正確な出生時刻がわからない場合でも占えますか？',
        a: 'おおよその時刻でも年月日三柱と基本気質は確認できます。より精密な紫微斗数十二宮や三年流年鑑定をご希望の場合は、排盤後に「命盤付き個別予約」から出生時刻の反推定盤をご相談いただけます。',
      },
      {
        q: '双人合盤（相性鑑定）ではどのような関係が観られますか？',
        a: '恋人・片思い（曖昧期）・夫婦・友人・家族・ビジネスパートナーの6つの関係に対応し、五行の補完関係・日主の相性・夫妻宮の響き合いを穏やかに読み解きます。',
      },
    ],
  },
};

export function HomeFaqSection({ lang }: HomeFaqSectionProps) {
  const data = FAQ_DATA[lang];
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section aria-labelledby="home-faq-heading" className="space-y-5 pt-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#A78BFA]/22 pb-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3 text-xs text-[#E5C17B] font-medium">
            <span className="font-mono tracking-widest text-[#F5C96B] font-semibold">04</span>
            <span className="w-8 h-px bg-[#E5C17B]/45" aria-hidden="true" />
            <span>{data.eyebrow.replace(/^04\s*·\s*/, '')}</span>
          </div>
          <h2 id="home-faq-heading" className="text-2xl sm:text-3xl font-serif font-semibold text-[#FAF7F2]">
            {data.title}
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#CFC5EC] max-w-md leading-relaxed">
          {data.subtitle}
        </p>
      </div>

      <div className="velvet-card divide-y divide-[#A78BFA]/20 rounded-2xl overflow-hidden">
        {data.items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx} className={`px-5 sm:px-6 py-4 transition-colors ${isOpen ? 'bg-[#24114E]/60' : 'bg-transparent'}`}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <h3 className={`text-sm sm:text-base font-serif font-semibold transition-colors ${isOpen ? 'text-[#F5C96B]' : 'text-[#FAF7F2]'}`}>
                  {item.q}
                </h3>
                <ChevronDown
                  className={`w-4 h-4 text-[#B8ACD8] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[#F5C96B]' : ''
                  }`}
                />
              </button>
              <div
                className={`overflow-hidden transition-all duration-200 ${
                  isOpen ? 'max-h-96 pt-3 opacity-100' : 'max-h-0 opacity-0'
                }`}
              >
                <p className="text-xs sm:text-sm text-[#DDD4F6] leading-[1.85]">{item.a}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
