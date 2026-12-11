#!/usr/bin/env node
/**
 * Complete 121-Card Song-Dynasty Gongbi Celestial Spirit Card Batch Generator
 * for 時猫觀象 (TOKINEKO).
 *
 * Uses GEMINI_API_KEY from `.env` (or environment) to generate any remaining
 * missing spirit card illustrations into `src/assets/images/celestial_<id>.png`.
 *
 * Because `src/lib/spiritPersonas.ts` auto-resolves `celestial_<id>[_<ts>].{jpg,jpeg,png,webp}`
 * via `import.meta.glob`, newly generated files are automatically picked up by the app!
 *
 * Usage:
 *   node scripts/generate-spirit-cards.mjs --list              # Show exact 121-card coverage report
 *   node scripts/generate-spirit-cards.mjs --limit=10          # Generate next 10 missing cards
 *   node scripts/generate-spirit-cards.mjs --only=tianfu,anlu  # Generate specific card IDs
 *   node scripts/generate-spirit-cards.mjs                     # Generate all remaining missing cards
 */
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'src', 'assets', 'images');

// Load .env if GEMINI_API_KEY isn't already exported in process.env
const envPath = path.join(ROOT, '.env');
if (!process.env.GEMINI_API_KEY && fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

const HOUSE_STYLE =
  'Vertical 3:4 traditional Chinese Song-dynasty Gongbi (工筆畫) mineral watercolor illustration on a clean, uniform warm cream Xuan-paper background (#FAF8F2). No text, no Chinese characters, no borders, no frames. Fine brown-ink outlines, delicate mineral watercolor washes, centered composition with generous warm paper margin, luminous circular moon halo with faint delicate constellation star-lines behind the subject, swirling auspicious clouds at the base, and a cute fluffy Song-painted cat resting peacefully on a lower cloud.';

/**
 * Bespoke Song-Gongbi prompts for all 77 expanded & remaining signature cards
 * (the other 44 cards already have finished paintings in src/assets/images/).
 */
const CARD_PROMPTS = [
  // =========================================================================
  // A. Remaining 18 Signature Core Cards (from src/lib/spiritPersonas.ts)
  // =========================================================================
  {
    id: 'tianyi_fuxing',
    label: '天乙福星 (LEGENDARY)',
    subject:
      'A supreme serene celestial immortal noblewoman in luminous pearl-ivory and warm antique gold silk robes embroidered with cranes and clouds, holding a carved mutton-fat jade Ruyi scepter and a glowing golden peach-blossom lantern, cinnabar and twilight-wisteria silk ribbons floating around her, and a fluffy ginger-and-white cat curled on a lower cloud.',
  },
  {
    id: 'jiangxing',
    label: '將星統帥 (CORE)',
    subject:
      'A dignified Song-dynasty celestial marshall general standing composed in slate-indigo and burnished antique-gold lamellar ceremonial armor beneath a flowing ivory-and-cinnabar cloak, holding a jeweled jade-hilted command sword upright, with a fluffy tuxedo cat poised on a lower cloud.',
  },
  {
    id: 'tianguan',
    label: '天官貴人 (CORE)',
    subject:
      'A refined Song-dynasty celestial court scholar-official wearing a soft sage-celadon and warm cream court robe with gold crane embroidery and a classical Song winged cap, gently holding a luminous white-jade Hu tablet, twilight-purple tassels, and a cream-and-grey cat resting on a lower cloud.',
  },
  {
    id: 'tongzi',
    label: '童子星 (CORE)',
    subject:
      'An ethereal pure-hearted Song-dynasty celestial youth with twin hair buns tied with jade ribbons, dressed in pale celadon-jade and ivory silk robes, cradling a glowing bronze star-mirror and blossoming lotus stem, with a cute fluffy white kitten curled on a lower cloud.',
  },
  {
    id: 'guchen',
    label: '孤辰星 (CORE)',
    subject:
      'A poised solitary Song-dynasty hermit scholar standing calmly in mist-blue, ash-lavender, and pale ivory Daoist robes, holding a glowing warm amber lantern and a sprig of winter plum blossom, cool silver-gold moon halo, with a quiet silver-tabby cat on a lower cloud.',
  },
  {
    id: 'jinyu',
    label: '金輿華車',
    subject:
      'An exquisite imperial Song-dynasty gilded wooden celestial canopy carriage resting atop billowing auspicious clouds, carved vermilion-and-gold wheels, translucent cream and muted wisteria silk curtains, hanging jade chimes and glowing lanterns, with a calico cat nestled on a foreground cloud.',
  },
  {
    id: 'tianfu',
    label: '天福貴人',
    subject:
      'A warm benevolent Song-dynasty celestial noble lady in apricot-gold and cream silk robes embroidered with longevity peaches, cradling an antique porcelain bowl overflowing with golden persimmons and auspicious jade Ruyi knots, with a plump ginger cat dozing on a lower cloud.',
  },
  {
    id: 'longde',
    label: '龍德貴人',
    subject:
      'A gentle coiled Song-dynasty pale celadon-jade and burnished-gold auspicious cloud dragon hovering serenely before a warm golden moon halo, clutching a luminous pearl of harmony among soft twilight clouds, with a calm cream cat gazing upward from a lower cloud.',
  },
  {
    id: 'tianluo_jie',
    label: '解神瑞靈',
    subject:
      'A serene celestial sage in soft pearl-grey and celadon silk robes untying a glowing golden silk knot beside a warm guiding hexagonal Song palace lantern, soft mist clearing around him, with a gentle white-and-grey cat resting on a lower cloud.',
  },
  {
    id: 'ciguan',
    label: '詞館文靈',
    subject:
      'A graceful Song-dynasty poet-scholar in pale bamboo-green and ivory silk robes holding an unfurled poetry scroll and a jade-tipped bamboo flute, delicate floating ink-plum petals around him, with a fluffy tortoiseshell cat resting beside an inkstone on a lower cloud.',
  },
  {
    id: 'mochi',
    label: '墨池書靈',
    subject:
      'A poetic Song-dynasty scholar desk floating atop clouds featuring a carved Duan-stone ink pond reflecting the crescent moon and stars, fine wolf-hair calligraphy brushes on a celadon rest, stacked rice-paper scrolls, and a curious ink-black-and-white cat curled on a lower cloud.',
  },
  {
    id: 'longchi',
    label: '龍池清靈',
    subject:
      'A tranquil Song-dynasty imperial jade lotus pavilion pool floating atop misty clouds, clear celadon water with two graceful koi swimming in a circle, delicate carved stone balustrade and weeping willow branch, with a fluffy cream cat watching peacefully from a lower cloud.',
  },
  {
    id: 'yangren',
    label: '羊刃劍靈',
    subject:
      'A heroic composed Song-dynasty celestial sword-maiden in crisp ivory, deep slate, and cinnabar silk martial attire, holding a gleaming slender silver-jade Jian sword diagonally with flowing vermilion ribbons, sharp focused serenity, and a sleek dark-tabby cat on a lower cloud.',
  },
  {
    id: 'jinshen_ji',
    label: '進神星靈',
    subject:
      'An ascending celestial white-and-gold crane spreading its wings upward along graceful stone cloud-steps leading toward a luminous constellation moon halo, silk ribbons streaming in upward breeze, with a spirited ginger-tabby kitten perched on a lower cloud.',
  },
  {
    id: 'anlu',
    label: '暗祿星君',
    subject:
      'A calm refined Song-dynasty merchant-scholar in muted plum-purple and warm ochre silk robes holding a discreetly glowing carved amber treasure lantern and a miniature jade abacus tucked in his sleeve, with a clever calico cat resting beside a silk pouch on a lower cloud.',
  },
  {
    id: 'jiedu',
    label: '節度貴人',
    subject:
      'A composed Song-dynasty celestial envoy in deep teal-blue and antique-gold robes holding a tall ceremonial bronze-and-jade tallies staff (符節) adorned with three layered silk yak-tail tassels, calm measured posture, with a dignified grey cat on a lower cloud.',
  },
  {
    id: 'santai',
    label: '三台星君',
    subject:
      'Three tiered Song-dynasty white-jade astronomical terrace pavilions rising harmoniously atop swirling clouds beneath three luminous aligned golden stars inside the moon halo, hanging silk banners, and a fluffy cream cat seated gracefully on the lowest cloud.',
  },
  {
    id: 'jin_feng',
    label: '金匱藏寶',
    subject:
      'An ornate Song-dynasty vermilion-and-gold lacquer octagonal treasure coffer resting atop clouds, slightly ajar to reveal luminous jade bi discs, antique gold ingots, and silk scrolls radiating gentle warmth, with a contented calico cat curled beside it on a lower cloud.',
  },
  {
    id: 'qiangwai_taohua',
    label: '牆外桃花',
    subject:
      'A lush blossoming pink peach tree leaning gracefully over a whitewashed Song courtyard garden wall with celadon-glazed roof tiles, delicate falling petals carried by twilight-rose silk ribbons, two songbirds in flight, and a fluffy white cat perched peacefully on a lower cloud.',
  },
  {
    id: 'liuxia',
    label: '流霞赤靈',
    subject:
      'A radiant Song-dynasty celestial maiden in layered coral-rose, sunset-apricot, and ivory gossamer silk robes dancing gently among luminous sunset clouds, holding a silk fan painted with rosy twilight mist, with a warm cream-ginger cat resting on a lower cloud.',
  },
  {
    id: 'liuxiu',
    label: '六秀雅星',
    subject:
      'An elegant Song-dynasty noblewoman in pale wisteria-lavender and celadon silk robes holding a blooming white magnolia branch and a carved ivory folding fan, serene refined beauty, with a graceful pearl-white cat resting on a lower cloud.',
  },

  // =========================================================================
  // B. Remaining 56 Expanded ShenSha Cards (from src/lib/spiritPersonasExpanded.ts)
  // =========================================================================
  {
    id: 'tiancai',
    label: '天財星',
    subject:
      'A refined Song-dynasty gilded bronze treasure basin floating on clouds filled with glowing antique square-hole coins, jade ruyi sprigs, and coral branches, wrapped in soft ochre silk ribbons, with a plump golden-tabby cat sitting contentedly on a lower cloud.',
  },
  {
    id: 'tianen',
    label: '天恩星',
    subject:
      'A kind elder celestial court immortal in warm cream and soft cinnabar-ochre brocade robes offering an imperial golden-silk scroll tied with jade cords, gentle rays of warm lantern light, with a sleeping cream cat on a lower cloud.',
  },
  {
    id: 'tianguan_he',
    label: '天官合 (RARE)',
    subject:
      'A classical Song-dynasty academy pavilion gate with twin carved jade tablets and floating calligraphy scrolls bound with violet-gold ribbons, luminous twin constellations inside the moon halo, and a scholarly tuxedo cat resting on a lower cloud.',
  },
  {
    id: 'yuekong',
    label: '月空星',
    subject:
      'A tranquil crescent silver moon reflected inside a floating Song celadon porcelain mirror basin surrounded by clearing pearlescent clouds and delicate bamboo leaves, serene uncluttered mood, with a silver-grey cat dozing on a lower cloud.',
  },
  {
    id: 'tiancai_gui',
    label: '天財貴 / 天喜合貴 (RARE)',
    subject:
      'A pair of graceful Song-dynasty blue-and-gold magpies flying around a glowing crimson-and-gold silk wedding lantern and jade pendant suspended from flowering plum branches, with a happy calico cat resting on a lower cloud.',
  },
  {
    id: 'kejia',
    label: '科甲星 (RARE)',
    subject:
      'A triumphant Song-dynasty top scholar (狀元) in elegant pale vermilion and ivory silk robes with a delicate golden osmanthus branch tucked in his winged cap, holding a rolled imperial examination scroll, with a proud white-and-ginger cat on a lower cloud.',
  },
  {
    id: 'tianyin',
    label: '天印星 (RARE)',
    subject:
      'A majestic carved white-jade imperial square seal topped with a coiled auspicious beast knob, resting on a brocade cushion atop clouds with flowing cinnabar-and-gold silk cords, with a poised cream cat sitting beside a lower cloud.',
  },
  {
    id: 'suide',
    label: '歲德星',
    subject:
      'A serene Song-dynasty seasonal guardian immortal in celadon-green and warm gold silk robes holding a blossoming four-season branch (plum, orchid, bamboo, chrysanthemum) in a jade vase, with a peaceful tabby cat curled on a lower cloud.',
  },
  {
    id: 'bazuo',
    label: '八座星 (RARE)',
    subject:
      'A dignified Song-dynasty octagonal carved rosewood and gilded celestial throne chair draped in muted indigo-purple and gold brocade silk resting atop auspicious clouds, with a regal fluffy white cat perched nearby on a lower cloud.',
  },
  {
    id: 'shigan_dalu',
    label: '十干大祿 (RARE)',
    subject:
      'A bountiful Song-dynasty gilded granary pavilion and carved jade cornucopia overflowing with golden rice stalks, jade beads, and antique gold ingots atop clouds, with a plump calico cat resting on a lower cloud.',
  },
  {
    id: 'feiren',
    label: '飛刃星',
    subject:
      'A swift winged bronze-and-jade celestial dagger gliding through wind-swept clouds accompanied by silver-blue silk ribbons and crisp starlight arcs, dynamic yet refined Song Gongbi aesthetic, with an alert sleek grey cat on a lower cloud.',
  },
  {
    id: 'muyu_taohua',
    label: '沐浴桃花',
    subject:
      'A serene Song-dynasty celadon lotus hot-spring basin steaming softly amidst blooming pink peach blossoms and translucent rose-ivory silk curtains drifting in warm mist, with a pampered fluffy white cat lounging on a lower cloud.',
  },
  {
    id: 'gunlang_taohua',
    label: '滾浪桃花',
    subject:
      'Stylized Song-dynasty mineral-blue and ivory ocean waves curling gracefully beneath floating pink peach-blossom petals and a pair of dancing coral-red silk ribbons, luminous warm moon halo, with a playful ginger-and-white cat on a lower cloud.',
  },
  {
    id: 'yinyang_chacuo',
    label: '陰陽差錯 (CORE)',
    subject:
      'Two antique Song bronze mirrors—one warm sun-gold, one cool moon-silver—tilted slightly apart on carved clouds with delicately intertwined indigo and cinnabar silk threads, poetic contemplative mood, with a bi-color tuxedo cat resting on a lower cloud.',
  },
  {
    id: 'guluan',
    label: '孤鸞星 (CORE)',
    subject:
      'A solitary proud Song-dynasty azure-and-gold mythical Luan phoenix perched gracefully upon a high pine branch beneath a serene pale silver-gold moon halo, dignified independent beauty, with a poised cream cat resting on a lower cloud.',
  },
  {
    id: 'guasu',
    label: '寡宿星 (CORE)',
    subject:
      'A tranquil Song-dynasty female hermit scholar in pale mist-lavender and cream linen-silk robes sitting beside a small glowing celadon incense burner and ancient bound book, peaceful self-sufficiency, with a quiet white cat curled on a lower cloud.',
  },
  {
    id: 'taohua_ren',
    label: '桃花刃',
    subject:
      'A slender jade-hilted Song ceremonial sword wrapped gracefully with a blooming pink peach-blossom branch and fluttering crimson silk ribbon, balancing elegance and decisive sharpness, with a sleek calico cat on a lower cloud.',
  },
  {
    id: 'luoxing_taohua',
    label: '落星桃花',
    subject:
      'Delicate golden shooting-star sparks drifting down onto a blooming spring peach bough and an antique Song lacquer hair ornament floating over twilight-pink clouds, with a curious white kitten watching from a lower cloud.',
  },
  {
    id: 'shie_dabai',
    label: '十惡大敗 (CORE)',
    subject:
      'A bold unconventional Song-dynasty wandering knight-errant in windswept indigo-grey and ochre cloak tossing aside an empty bronze coin pouch while stepping freely onto open mountain clouds toward a bright new sunrise moon, with a spirited tabby cat on a lower cloud.',
  },
  {
    id: 'bazhuan',
    label: '八專星',
    subject:
      'A focused Song-dynasty master artisan concentrating deeply over a glowing octagonal jade compass and fine bronze engraving tools resting on a floating cloud table, steady luminous aura, with a calm grey cat resting beside it.',
  },
  {
    id: 'jiuchou',
    label: '九醜星',
    subject:
      'An enigmatic charismatic Song-dynasty theatrical mask and ornate antique bronze mirror draped with twilight-plum and gold silk sleeves and camellia blossoms, magnetic artistic charm, with an expressive black-and-white cat on a lower cloud.',
  },
  {
    id: 'sifei',
    label: '四廢星',
    subject:
      'A poetic quiet Song-dynasty winter courtyard with a single dormant bonsai pine in a celadon pot quietly sprouting one tender golden-green bud beneath a pale winter sun-moon halo, peaceful rest and renewal, with a curled sleeping cream cat on a lower cloud.',
  },
  {
    id: 'diwang',
    label: '地網星 (CORE)',
    subject:
      'An intricate antique Song-dynasty octagonal bronze earth-compass and woven golden silk lattice floating over layered misty hills, a glowing jade key resting at the center to unlock boundaries, with a vigilant silver-tabby cat on a lower cloud.',
  },
  {
    id: 'tiesaozhou',
    label: '鐵掃帚',
    subject:
      'A refined poetic Song-dynasty bamboo-and-bronze celestial broom sweeping away faded autumn leaves to reveal shining golden stars and fresh spring moss on a cloud terrace, symbol of clean renewal, with a playful calico cat on a lower cloud.',
  },
  {
    id: 'yuanchen',
    label: '元辰星 (CORE)',
    subject:
      'A classical Song-dynasty rotating bronze armillary astrolabe with delicately counter-turning ivory and indigo rings floating amidst shifting clouds, representing adaptability and turning tides, with an observant ginger-white cat on a lower cloud.',
  },
  {
    id: 'xuanzhen',
    label: '懸針星',
    subject:
      'A luminous fine silver-and-gold celestial plumb-line needle suspended vertically above a delicate Song embroidery frame and carved jade ruler, representing extreme precision and craft, with a neat cream-grey cat watching from a lower cloud.',
  },
  {
    id: 'pingtou',
    label: '平頭星',
    subject:
      'A balanced Song-dynasty antique bronze beam balance scale with matching white-jade weights resting serenely on a flat carved stone altar atop clouds, emblem of fairness and order, with a calm symmetrical tuxedo cat on a lower cloud.',
  },
  {
    id: 'qujiao',
    label: '曲腳星',
    subject:
      'A graceful Song-dynasty winding stone garden bridge arching over misty lotus water with flexible green bamboo bending smoothly in the breeze, symbolizing resilience and diplomacy, with a curled tortoiseshell cat on a lower cloud.',
  },
  {
    id: 'jiaosha',
    label: '絞煞星',
    subject:
      'Two contrasting silk cords—slate-blue and warm ochre—being patiently braided into a neat auspicious Chinese panchang knot over a carved wooden loom shuttle on clouds, with a calm grey cat resting beside a lower cloud.',
  },
  {
    id: 'gousha',
    label: '勾煞星',
    subject:
      'An ornate Song-dynasty gilded bronze belt hook (帶鉤) carved like a miniature cloud-dragon holding a crisp white jade ring, representing clear discernment and decisive boundaries, with an alert tabby cat on a lower cloud.',
  },
  {
    id: 'sangmen',
    label: '喪門星',
    subject:
      'A solemn gentle Song-dynasty white-porcelain memorial lantern glowing softly beside a spray of white chrysanthemums and pale celadon incense smoke drifting upward into calm clouds, honoring remembrance and family warmth, with a tender white cat on a lower cloud.',
  },
  {
    id: 'diaoke',
    label: '弔客星',
    subject:
      'A quiet serene Song-dynasty sage standing at a misty arched moon-gate holding a pale bamboo umbrella and warm tea lantern, calm compassionate empathy, with a gentle silver-grey cat seated quietly on a lower cloud.',
  },
  {
    id: 'pima',
    label: '披麻星',
    subject:
      'A woven natural-linen Song scholar satchel, warm clay tea pot, and protective jade amulet resting peacefully on a stone bench under pine boughs amidst soothing clouds, symbolizing quiet endurance and self-care, with a warm brown-tabby cat on a lower cloud.',
  },
  {
    id: 'xueren',
    label: '血刃星',
    subject:
      'A refined Song-dynasty protective vermilion-lacquer scabbard sheathing a gleaming silver acupuncture/guardian blade beside soothing herbal mugwort leaves, symbolizing sharp alertness and protection, with a watchful calico cat on a lower cloud.',
  },
  {
    id: 'xuezhi',
    label: '血支星',
    subject:
      'An elegant Song-dynasty celadon herbal medicine gourd and ceramic tea cup steeped with red jujubes and goji berries surrounded by warm gentle steam clouds, symbolizing vitality and body nourishment, with a cozy ginger cat curled on a lower cloud.',
  },
  {
    id: 'feilian',
    label: '飛廉星',
    subject:
      'A mythical Song-dynasty winged wind-deer / celestial swift wind-bird soaring lightly across swirling ivory and pale-teal wind ribbons, crisp agile energy, with a fluffy cream-tabby cat watching the breeze from a lower cloud.',
  },
  {
    id: 'jiesha',
    label: '劫煞星 (CORE)',
    subject:
      'A resolute Song-dynasty strategist scholar standing calm atop a craggy cloud-peak beside a Go board (圍棋) mid-comeback with glowing black-and-white jade stones, turning crisis into victory, with a sharp-eyed tuxedo cat on a lower cloud.',
  },
  {
    id: 'wangshen',
    label: '亡神星 (CORE)',
    subject:
      'A deep-thinking Song-dynasty night astronomer in twilight-indigo and muted plum robes holding an antique bronze star-mirror that reflects hidden constellations, quiet strategic depth, with a mysterious dark-grey cat on a lower cloud.',
  },
  {
    id: 'zaisha',
    label: '災煞星 (CORE)',
    subject:
      'A sturdy Song-dynasty carved bronze guardian shield embossed with auspicious cloud-patterns and a jade boss, deflecting drifting misty arrows while standing steady atop clouds, with a brave ginger-tabby cat on a lower cloud.',
  },
  {
    id: 'suisha',
    label: '歲煞星',
    subject:
      'An antique Song-dynasty bronze sundial and carved twelve-branch stone calendar wheel resting steadily atop quiet clouds, encouraging patience and rhythmic timing, with a peaceful cream cat napping on a lower cloud.',
  },
  {
    id: 'suipo',
    label: '歲破星',
    subject:
      'A poetic Song-dynasty celadon vessel repaired with luminous golden Kintsugi seams (金繕) sprouting a fresh plum blossom twig atop swirling clouds, symbolizing breakthrough renewal after change, with a bright-eyed calico cat on a lower cloud.',
  },
  {
    id: 'guanfu',
    label: '官符星',
    subject:
      'A neat stack of Song-dynasty tied bamboo-and-silk contract scrolls sealed with a crisp cinnabar stamp beside an antique bronze gavel and jade paperweight on a scholar table, symbolizing clarity and compliance, with a dignified grey cat on a lower cloud.',
  },
  {
    id: 'bingfu',
    label: '病符星',
    subject:
      'A tranquil Song-dynasty apothecary scene with a carved celadon mortar, fragrant dried lotus seeds, warm herbal decoction pot, and glowing amber night-lamp atop soothing clouds, symbolizing mindful wellness, with a restful cream cat on a lower cloud.',
  },
  {
    id: 'sifu',
    label: '死符星',
    subject:
      'A serene Song-dynasty Zen sand-and-stone garden tray with falling autumn ginkgo leaves gently giving way to a luminous white lotus bud beneath a quiet silver moon halo, symbolizing graceful letting go, with a calm white cat on a lower cloud.',
  },
  {
    id: 'wugui',
    label: '五鬼星',
    subject:
      'Five tiny floating Song-dynasty colored paper spirit-lanterns (jade, gold, coral, indigo, cream) orbiting a central calm bronze clarity-mirror that dispels misty shadows, symbolizing keen intuition, with an alert black-and-white cat on a lower cloud.',
  },
  {
    id: 'xiaohao',
    label: '小耗星',
    subject:
      'An antique Song-dynasty glazed ceramic coin-jar being steadily topped up by golden bamboo water-spouts amidst calm clouds, reminding mindful stewardship and small steady savings, with a cute tabby cat sitting beside it on a lower cloud.',
  },
  {
    id: 'pitou',
    label: '披頭星',
    subject:
      'A soothing Song-dynasty carved sandalwood hair comb, celadon incense burner emitting calm wisps of smoke, and folded ivory silk scarf resting on a cloud-table, symbolizing unwinding stress and clarity, with a relaxed cream cat on a lower cloud.',
  },
  {
    id: 'liue',
    label: '六厄星',
    subject:
      'A quiet Song-dynasty mountain retreat pavilion nestled in soft mist with a single warm glowing window lantern and a whetstone beside a sheathed sword, symbolizing patient preparation during quiet seasons, with a cozy grey cat curled on a lower cloud.',
  },
  {
    id: 'jielu_kongwang',
    label: '截路空亡',
    subject:
      'A poetic Song-dynasty misty mountain river ferry landing with an empty wooden sampan boat, a glowing shore lantern, and an alternative arched stone bridge emerging through the clouds, symbolizing smart detours and backup plans, with a calm calico cat on a lower cloud.',
  },
  {
    id: 'gejiao',
    label: '隔角星',
    subject:
      'An architectural Song-dynasty carved wooden lattice window screen framing a peaceful distant pagoda and crescent moon across clean courtyard space, symbolizing healthy personal boundaries, with an independent silver-tabby cat on a lower cloud.',
  },
  {
    id: 'posui',
    label: '破碎星',
    subject:
      'Luminous faceted Song-dynasty celadon mosaic tiles and carved jade fragments arranging themselves harmoniously into an eight-pointed star mandala atop clouds, symbolizing turning scattered pieces into craft, with a curious ginger kitten on a lower cloud.',
  },
  {
    id: 'tiangou',
    label: '天狗星',
    subject:
      'A noble mythical Song-dynasty celestial white cloud-hound sitting calmly beside a glowing traveler brass lantern and rolled map beneath a golden crescent moon halo, guarding safe journeys, with a friendly cream cat resting calmly beside it on a lower cloud.',
  },
  {
    id: 'fuchen',
    label: '浮沉星',
    subject:
      'A serene Song-dynasty small wooden scholar boat with a warm glowing lantern gliding smoothly over rhythmic teal-and-ivory mineral waves beneath a steady North Star halo, symbolizing buoyant resilience, with a poised white-and-grey cat on a lower cloud.',
  },
  {
    id: 'tunxian',
    label: '吞陷星',
    subject:
      'A finely wrought Song-dynasty jade boundary stone and gilded bronze seal-box set firmly on solid terraced clouds above swirling mist, symbolizing clear ownership and grounded responsibility, with a steady brown-tabby cat on a lower cloud.',
  },
  {
    id: 'taohuajie',
    label: '桃花劫',
    subject:
      'A clear Song-dynasty bronze clarity mirror beside a delicate vase holding a single pruned pink peach-blossom twig and a neatly tied golden coin-pouch on separate sides of a cloud-desk, symbolizing clear boundaries between love and finance, with a clever calico cat on a lower cloud.',
  },
  {
    id: 'bangzhang',
    label: '棒杖星',
    subject:
      'A straight carved Song-dynasty bamboo-and-jade scholar walking staff wrapped with a soft warm ochre silk ribbon and hanging longevity gourd resting atop clouds, symbolizing upright candor tempered with warmth, with an earnest ginger-white cat on a lower cloud.',
  },
  // =========================================================================
  // C. Ultra-Rare Classical Ancient Formations (稀世古格典藏 8 張)
  // =========================================================================
  {
    id: 'hudie_shuangfei',
    label: '蝴蝶雙飛格 (LEGENDARY 0.03%)',
    subject:
      'Twin mirror-symmetric celestial jade-and-gold phoenix butterflies soaring in graceful unison around an ethereal Song noblewoman in pale twilight-wisteria and ivory silk robes with symmetrical twin fluttering celestial ribbons, soft antique-gold dust trails, and a fluffy calico kitten curled gently on a lower cloud gazing up at the twin butterflies.',
  },
  {
    id: 'tiandi_dehe',
    label: '天地德合 (LEGENDARY 0.12%)',
    subject:
      'A pair of exquisite Song-painted celestial mandarin ducks swimming across a floating cloud-mist lotus pond beneath twin interlocking celadon-jade and warm-gold Bi rings tied with a cinnabar silk love-knot ribbon, soft rose-petal and gold-leaf mist, with a fluffy ginger-and-white cat resting peacefully beside a lotus leaf on a lower cloud.',
  },
  {
    id: 'lianzhu_lianru',
    label: '天干連珠・地支連茹 (LEGENDARY 0.08%)',
    subject:
      'A serene Song-dynasty celestial astronomer immortal in deep slate-indigo and burnished-gold flowing silk robes holding an ascending strand of four luminous celestial jade-and-gold star pearls connected in an unbroken glowing constellation arc like pearls on a golden thread, delicate armillary astrolabe rings rotating softly behind, with a silver-tabby cat perched calmly on a lower cloud.',
  },
  {
    id: 'zhuanwang_wuge',
    label: '專旺五格 (LEGENDARY 0.15%)',
    subject:
      'A majestic Song-dynasty sovereign immortal standing poised in layered imperial mineral-gold, vermilion, and antique-ivory ceremonial robes embroidered with mountain peaks and clouds, holding an ornate jade imperial scepter radiating a single pure golden aura, flanked by five subtle harmonious mineral-toned silk banners floating serenely in the breeze, with a regal fluffy white cat resting on a lower cloud.',
  },
  {
    id: 'wuqi_chaoyuan',
    label: '五氣朝元 (LEGENDARY 0.22%)',
    subject:
      'Five graceful translucent Song-dynasty mineral-watercolor silk ribbons in muted celadon-green, cinnabar-red, warm-ochre, pearl-white, and slate-indigo flowing in a continuous circular infinity stream converging toward a central floating lotus-shaped bronze censer crowned by a glowing golden Daoist pearl of harmony, with a calm cream-and-grey cat meditating peacefully on a lower cloud.',
  },
  {
    id: 'feitian_luma',
    label: '飛天祿馬 (LEGENDARY 0.25%)',
    subject:
      'A graceful winged Song-dynasty white-jade celestial steed leaping upward through layered golden clouds carrying a luminous imperial jade seal and golden scroll on a brocade saddle, delicate cinnabar silk ribbons streaming behind, with a playful calico kitten watching from a lower cloud.',
  },
  {
    id: 'ziwei_sanqi',
    label: '紫微三奇嘉會 (LEGENDARY 0.35%)',
    subject:
      'A radiant Song-dynasty North Star Empress immortal seated serenely on a cloud-lotus dais in muted twilight-purple, antique-gold, and ivory imperial silk robes, surrounded by three distinct luminous celestial star-orbs hovering in a golden triangle representing Wealth, Authority, and Honor (golden lotus lantern, carved jade seal, and white crane scroll), with a fluffy tuxedo cat resting gracefully on a lower cloud.',
  },
  {
    id: 'junchen_qinghui',
    label: '極向離明・君臣慶會 (LEGENDARY 0.40%)',
    subject:
      'A dignified Song-dynasty celestial emperor seated gracefully upon a carved sandalwood and white-jade lotus terrace beneath a radiant midday-sun moon halo, flanked by floating ceremonial jade Hu tablets, twin gilded palace fans, and plum-gold cloud banners symbolizing loyal court sages gathering in harmony, with a dignified silver-white cat resting peacefully on a lower cloud.',
  },
];

function getExistingIds() {
  if (!fs.existsSync(OUT_DIR)) return new Set();
  const ids = new Set();
  for (const f of fs.readdirSync(OUT_DIR)) {
    const m = f.match(/^celestial_([a-z0-9_]+?)(?:_\d{10,})?\.(jpg|jpeg|png|webp)$/i);
    if (m) ids.add(m[1]);
  }
  return ids;
}

function parseArgs() {
  const args = process.argv.slice(2);
  const opts = { list: false, limit: Infinity, only: null, delay: 1800, model: 'gemini-2.5-flash-image' };
  for (const a of args) {
    if (a === '--list') opts.list = true;
    else if (a.startsWith('--limit=')) opts.limit = Number(a.slice(8)) || Infinity;
    else if (a.startsWith('--only=')) opts.only = new Set(a.slice(7).split(',').map((s) => s.trim()).filter(Boolean));
    else if (a.startsWith('--delay=')) opts.delay = Number(a.slice(8)) || 1800;
    else if (a.startsWith('--model=')) opts.model = a.slice(8).trim();
  }
  return opts;
}

async function generateCardImage(ai, model, card, retries = 2) {
  const prompt = `${HOUSE_STYLE}\n\nSubject: ${card.subject}`;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseModalities: ['IMAGE'],
          imageConfig: { aspectRatio: '3:4' },
        },
      });
      const parts = response.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType || 'image/png';
          const ext = mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : mime.includes('webp') ? 'webp' : 'png';
          const outFile = path.join(OUT_DIR, `celestial_${card.id}.${ext}`);
          fs.writeFileSync(outFile, Buffer.from(part.inlineData.data, 'base64'));
          return path.basename(outFile);
        }
      }
      throw new Error('No inlineData returned from Gemini');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isRateLimit = /429|quota|rate|resource_exhausted/i.test(msg);
      if (isRateLimit && attempt < retries) {
        const waitMs = 4000 * (attempt + 1);
        console.warn(`  [RETRY ${attempt + 1}] Rate limited on ${card.id}, waiting ${waitMs}ms...`);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      throw err;
    }
  }
}

async function main() {
  const opts = parseArgs();
  const existing = getExistingIds();
  const pending = CARD_PROMPTS.filter((c) => {
    if (opts.only && !opts.only.has(c.id)) return false;
    return !existing.has(c.id);
  });

  if (opts.list) {
    console.log(`Total existing celestial illustrations: ${existing.size} / 121`);
    console.log(`Remaining ungenerated in script queue: ${pending.length}`);
    pending.forEach((c, i) => console.log(`  ${String(i + 1).padStart(2, '0')}. ${c.id.padEnd(18)} — ${c.label}`));
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('Error: GEMINI_API_KEY is not set in environment or .env');
    process.exit(1);
  }

  const ai = new GoogleGenAI({ apiKey });
  const batch = pending.slice(0, opts.limit);
  console.log(`Existing: ${existing.size}/121 | Pending: ${pending.length} | Generating now: ${batch.length} (model: ${opts.model})\n`);

  let okCount = 0;
  let failCount = 0;
  for (let i = 0; i < batch.length; i++) {
    const card = batch[i];
    try {
      console.log(`[${i + 1}/${batch.length}] Generating ${card.id} (${card.label})...`);
      const filename = await generateCardImage(ai, opts.model, card);
      console.log(`  -> Saved src/assets/images/${filename}`);
      okCount++;
    } catch (err) {
      console.error(`  [FAIL] ${card.id}:`, err instanceof Error ? err.message : err);
      failCount++;
    }
    if (i < batch.length - 1 && opts.delay > 0) {
      await new Promise((r) => setTimeout(r, opts.delay));
    }
  }

  const finalExisting = getExistingIds();
  console.log(`\nDone! Succeeded: ${okCount}, Failed: ${failCount}, Total gallery artwork: ${finalExisting.size}/121.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
