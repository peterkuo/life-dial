'use strict';

// Life Dial: 88 timeless, inflation-proof real-world specification trivia items.
// No volatile market prices — only physical constants, official dimensions, net weights, and geography.
const PLAYER_COLORS = [
  '#1D4E89', // Navy ink
  '#2D6A4F', // Forest green
  '#A45D1D', // Ochre
  '#5B4B8A', // Slate violet
  '#0E6B74', // Deep teal
  '#7A2E4D', // Plum
  '#6B6B1E', // Olive brass
  '#3D4043'  // Graphite
];

const PACK_ORDER = ['all', 'taiwan', 'food', 'sports', 'science', 'world'];

const QUESTIONS = [
  // === Taiwan Daily & Geography (20) ===
  {
    id: 'tw-101', pack: 'taiwan', min: 200, max: 900, step: 1, answer: 508,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '台北 101（含塔尖）的總高度', en: 'Total height of Taipei 101 (to spire tip)' },
    note: { 'zh-TW': '含尖塔 508 公尺；屋頂高度則為 449.2 公尺。', en: '508 m to the spire tip; roof height is 449.2 m.' }
  },
  {
    id: 'tw-fwy1', pack: 'taiwan', min: 200, max: 600, step: 1, answer: 374,
    unit: { 'zh-TW': '公里', en: 'km' },
    q: { 'zh-TW': '台灣國道一號（中山高）主線全長', en: 'Mainline length of Taiwan Freeway No. 1' },
    note: { 'zh-TW': '基隆至高雄端主線約 374.3 公里。', en: 'Runs from Keelung to Kaohsiung (~374.3 km).' }
  },
  {
    id: 'tw-yushan', pack: 'taiwan', min: 2500, max: 5000, step: 2, answer: 3952,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '玉山主峰的海拔高度', en: 'Elevation of Yushan (Jade Mountain) main peak' },
    note: { 'zh-TW': '東北亞最高峰之一，官方海拔 3,952 公尺。', en: 'Official surveyed elevation is 3,952 m.' }
  },
  {
    id: 'tw-len', pack: 'taiwan', min: 200, max: 600, step: 1, answer: 394,
    unit: { 'zh-TW': '公里', en: 'km' },
    q: { 'zh-TW': '台灣本島最北端到最南端的直線距離', en: 'North-to-south length of Taiwan main island' },
    note: { 'zh-TW': '富貴角到鵝鑾鼻南北長約 394 公里，東西最寬約 144 公里。', en: 'Roughly 394 km north-south and 144 km east-west.' }
  },
  {
    id: 'tw-hsuehshan', pack: 'taiwan', min: 5, max: 25, step: 0.1, answer: 12.9,
    unit: { 'zh-TW': '公里', en: 'km' },
    q: { 'zh-TW': '國道五號雪山隧道的總長度', en: 'Length of Taiwan’s Hsuehshan Tunnel' },
    note: { 'zh-TW': '全長 12.9 公里，為台灣最長的公路隧道。', en: 'At 12.9 km, it is Taiwan’s longest road tunnel.' }
  },
  {
    id: 'tw-sml', pack: 'taiwan', min: 2, max: 20, step: 0.1, answer: 7.9,
    unit: { 'zh-TW': '平方公里', en: 'km²' },
    q: { 'zh-TW': '日月潭滿水位時的湖面面積', en: 'Surface area of Sun Moon Lake at full level' },
    note: { 'zh-TW': '滿水位面積約 7.93 平方公里。', en: 'Covers about 7.93 km² at full water level.' }
  },
  {
    id: 'tw-penghu', pack: 'taiwan', min: 1000, max: 4500, step: 2, answer: 2494,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '澎湖跨海大橋的總長度', en: 'Total length of the Penghu Great Bridge' },
    note: { 'zh-TW': '改建後跨白沙與西嶼，全長 2,494 公尺。', en: 'Connects Baisha and Xiyu over 2,494 m.' }
  },
  {
    id: 'tw-thsr', pack: 'taiwan', min: 200, max: 500, step: 1, answer: 350,
    unit: { 'zh-TW': '公里', en: 'km' },
    q: { 'zh-TW': '台灣高鐵（南港至左營）營運路線全長', en: 'Route length of Taiwan High Speed Rail (Nangang–Zuoying)' },
    note: { 'zh-TW': '路線總長約 349.5 公里，通稱 350 公里。', en: 'Approximately 349.5 km from Nangang to Zuoying.' }
  },
  {
    id: 'tw-area', pack: 'taiwan', min: 20000, max: 60000, step: 100, answer: 35900,
    unit: { 'zh-TW': '平方公里', en: 'km²' },
    q: { 'zh-TW': '台灣本島面積（不含離島，約略整百）', en: 'Land area of Taiwan main island (approx.)' },
    note: { 'zh-TW': '台灣本島約 35,880 平方公里（含離島總面積約 36,197 km²）。', en: 'Main island is ~35,880 km² (~36,197 km² with outlying islands).' }
  },
  {
    id: 'tw-volt', pack: 'taiwan', min: 80, max: 240, step: 1, answer: 110,
    unit: { 'zh-TW': '伏特', en: 'V' },
    q: { 'zh-TW': '台灣一般家用雙孔插座的標準電壓', en: 'Standard household wall outlet voltage in Taiwan' },
    note: { 'zh-TW': '台灣採 110 V / 60 Hz（大型冷氣常見 220 V）。', en: 'Standard outlets use 110 V at 60 Hz.' }
  },
  {
    id: 'tw-coin10', pack: 'taiwan', min: 2, max: 15, step: 0.1, answer: 7.5,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一枚新台幣 10 元硬幣的標準重量', en: 'Standard weight of a Taiwan NT$10 coin' },
    note: { 'zh-TW': '中央銀行公告：直徑 26 mm，重 7.5 公克。', en: 'Central Bank spec: 26 mm diameter, 7.5 g weight.' }
  },
  {
    id: 'tw-coin50d', pack: 'taiwan', min: 18, max: 38, step: 0.5, answer: 28,
    unit: { 'zh-TW': '毫米', en: 'mm' },
    q: { 'zh-TW': '一枚新台幣 50 元硬幣的直徑', en: 'Diameter of a Taiwan NT$50 coin' },
    note: { 'zh-TW': '50 元硬幣直徑 28 毫米，重量 10 公克。', en: 'Measures 28 mm across and weighs 10 g.' }
  },
  {
    id: 'tw-coin1', pack: 'taiwan', min: 1, max: 10, step: 0.1, answer: 3.8,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一枚新台幣 1 元硬幣的標準重量', en: 'Standard weight of a Taiwan NT$1 coin' },
    note: { 'zh-TW': '直徑 20 毫米，銅合金鑄造，重 3.8 公克。', en: '20 mm diameter, weighing 3.8 g.' }
  },
  {
    id: 'tw-coin5', pack: 'taiwan', min: 1, max: 10, step: 0.1, answer: 4.4,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一枚新台幣 5 元硬幣的標準重量', en: 'Standard weight of a Taiwan NT$5 coin' },
    note: { 'zh-TW': '直徑 22 毫米，重量 4.4 公克。', en: '22 mm diameter, weighing 4.4 g.' }
  },
  {
    id: 'tw-bill1000', pack: 'taiwan', min: 110, max: 200, step: 1, answer: 160,
    unit: { 'zh-TW': '毫米', en: 'mm' },
    q: { 'zh-TW': '一張新台幣 1,000 元紙鈔的長邊寬度', en: 'Length (long side) of a Taiwan NT$1,000 bill' },
    note: { 'zh-TW': '尺寸為 160 × 70 毫米（百元鈔較短為 145 毫米）。', en: '160 × 70 mm (NT$100 bill is 145 × 70 mm).' }
  },
  {
    id: 'tw-bill100', pack: 'taiwan', min: 110, max: 185, step: 1, answer: 145,
    unit: { 'zh-TW': '毫米', en: 'mm' },
    q: { 'zh-TW': '一張新台幣 100 元紙鈔的長邊寬度', en: 'Length (long side) of a Taiwan NT$100 bill' },
    note: { 'zh-TW': '每升一級面額加長 5 mm：100元145、500元155、1000元160 mm。', en: 'NT$100 is 145 × 70 mm; NT$500 is 155 mm; NT$1,000 is 160 mm.' }
  },
  {
    id: 'tw-receipt', pack: 'taiwan', min: 35, max: 90, step: 1, answer: 57,
    unit: { 'zh-TW': '毫米', en: 'mm' },
    q: { 'zh-TW': '台灣電子發票證明聯的標準寬度', en: 'Standard paper width of a Taiwan e-invoice receipt' },
    note: { 'zh-TW': '財政部規定熱感應電子發票證明聯固定寬 57 mm。', en: 'Standard thermal roll width is fixed at 57 mm.' }
  },
  {
    id: 'tw-zip', pack: 'taiwan', min: 3, max: 10, step: 1, answer: 6,
    unit: { 'zh-TW': '碼', en: 'digits' },
    q: { 'zh-TW': '台灣郵遞區號（3+3 新制）的完整位數', en: 'Digits in Taiwan’s full 3+3 postal code' },
    note: { 'zh-TW': '中華郵政自 2020 年起全面推行 6 碼（3+3）郵遞區號。', en: 'Chunghwa Post upgraded from 5 to 6 digits (3+3) in 2020.' }
  },
  {
    id: 'tw-mrt-bl', pack: 'taiwan', min: 10, max: 40, step: 1, answer: 23,
    unit: { 'zh-TW': '站', en: 'stations' },
    q: { 'zh-TW': '台北捷運板南線（藍線）的營運車站總數', en: 'Number of stations on Taipei MRT Bannan (Blue) Line' },
    note: { 'zh-TW': '自頂埔站至南港展覽館站，共 23 座車站。', en: '23 stations running from Dingpu to Taipei Nangang Exhibition Center.' }
  },
  {
    id: 'tw-eluanbi', pack: 'taiwan', min: 10, max: 45, step: 0.2, answer: 21.4,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '墾丁鵝鑾鼻燈塔的塔身高度', en: 'Tower height of Eluanbi Lighthouse in Kenting' },
    note: { 'zh-TW': '塔高 21.4 公尺，燈高則距高潮面 56.4 公尺。', en: 'Tower height is 21.4 m (focal plane 56.4 m above sea level).' }
  },

  // === Food, Net Weight & Volume (18) ===
  {
    id: 'fd-science', pack: 'food', min: 15, max: 90, step: 1, answer: 40,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一包原味「科學麵」（單包袋裝）的淨重', en: 'Net weight of a classic pack of Taiwan Science Noodles' },
    note: { 'zh-TW': '台灣共同童年回憶，經典單包淨重 40 公克。', en: 'The iconic crunchy dry ramen snack weighs 40 g per pack.' }
  },
  {
    id: 'fd-can', pack: 'food', min: 200, max: 500, step: 5, answer: 330,
    unit: { 'zh-TW': '毫升', en: 'ml' },
    q: { 'zh-TW': '一罐標準細高易開罐鋁罐飲料的容量', en: 'Volume of a standard sleek aluminum soda can' },
    note: { 'zh-TW': '亞洲與歐洲標準鋁罐為 330 ml（美規多為 355 ml）。', en: 'Standard metric aluminum cans hold 330 ml.' }
  },
  {
    id: 'fd-ricecup', pack: 'food', min: 100, max: 300, step: 5, answer: 180,
    unit: { 'zh-TW': '毫升', en: 'ml' },
    q: { 'zh-TW': '台灣傳統電鍋附贈量米杯（1 合）的平口容量', en: 'Volume of a traditional 1-go rice cooker measuring cup' },
    note: { 'zh-TW': '阿嬤煮飯神準的秘密：1 量米杯 = 180 ml（國際量杯為 240 ml）。', en: 'A classic East Asian rice cup holds 180 ml (vs 240 ml US cup).' }
  },
  {
    id: 'fd-rice-wt', pack: 'food', min: 80, max: 220, step: 1, answer: 145,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '平平一量米杯（180 ml）生白米的大約重量', en: 'Weight of 1 level rice cup (180 ml) of uncooked white rice' },
    note: { 'zh-TW': '因米粒間有空隙，生米約重 140～150 公克（中值 145 g）。', en: 'Uncooked rice weighs ~145 g per 180 ml cup due to air gaps.' }
  },
  {
    id: 'fd-tbsp', pack: 'food', min: 5, max: 30, step: 1, answer: 15,
    unit: { 'zh-TW': '毫升', en: 'ml' },
    q: { 'zh-TW': '料理用一標準大湯匙（1 tbsp）的容量', en: 'Volume of one standard tablespoon (1 tbsp)' },
    note: { 'zh-TW': '標準 1 大匙 = 15 ml，等於 3 小茶匙。', en: '1 metric tablespoon equals 15 ml (3 teaspoons).' }
  },
  {
    id: 'fd-tsp', pack: 'food', min: 2, max: 15, step: 0.5, answer: 5,
    unit: { 'zh-TW': '毫升', en: 'ml' },
    q: { 'zh-TW': '料理用一標準小茶匙（1 tsp）的容量', en: 'Volume of one standard teaspoon (1 tsp)' },
    note: { 'zh-TW': '標準 1 小茶匙 = 5 ml。', en: '1 metric teaspoon holds exactly 5 ml.' }
  },
  {
    id: 'fd-catty', pack: 'food', min: 300, max: 1000, step: 5, answer: 600,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '傳統市場「1 台斤」等於幾公克', en: 'Weight of 1 Taiwanese catty (taicin) in grams' },
    note: { 'zh-TW': '1 台斤 = 16 台兩 = 600 公克（香港市斤約 604.8 g）。', en: '1 Taiwanese catty equals 600 g (16 taels).' }
  },
  {
    id: 'fd-tael', pack: 'food', min: 15, max: 70, step: 0.5, answer: 37.5,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '傳統市場「1 台兩」等於幾公克', en: 'Weight of 1 Taiwanese tael in grams' },
    note: { 'zh-TW': '600 公克 ÷ 16 = 37.5 公克。', en: '600 g divided by 16 equals 37.5 g.' }
  },
  {
    id: 'fd-oolong', pack: 'food', min: 65, max: 100, step: 1, answer: 95,
    unit: { 'zh-TW': '°C', en: '°C' },
    q: { 'zh-TW': '沖泡台灣高山烏龍茶的常見建議熱水溫度', en: 'Recommended water temperature for brewing oolong tea' },
    note: { 'zh-TW': '烏龍茶多建議 90～100 °C（常見 95 °C），能完整釋放茶香。', en: 'Oolong is typically brewed around 95 °C to open the leaves.' }
  },
  {
    id: 'fd-egg', pack: 'food', min: 35, max: 90, step: 1, answer: 60,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一顆台灣標準 M 號洗選雞蛋（含殼）大約重量', en: 'Average weight of one standard medium hen egg (with shell)' },
    note: { 'zh-TW': 'CNS 分級 M 級約 54～60 公克，料理換算常取 60 g（去殼約 50 g）。', en: 'Standard cooking egg weighs ~60 g with shell (~50 g edible).' }
  },
  {
    id: 'fd-wine', pack: 'food', min: 500, max: 1200, step: 10, answer: 750,
    unit: { 'zh-TW': '毫升', en: 'ml' },
    q: { 'zh-TW': '一瓶標準葡萄酒玻璃瓶的容量', en: 'Volume of a standard glass wine bottle' },
    note: { 'zh-TW': '全球通用標準瓶為 750 ml（約可倒 5 杯）。', en: 'Standard wine bottle holds 750 ml (about five glasses).' }
  },
  {
    id: 'fd-yakult', pack: 'food', min: 50, max: 200, step: 5, answer: 100,
    unit: { 'zh-TW': '毫升', en: 'ml' },
    q: { 'zh-TW': '一瓶經典小瓶養樂多的標準容量', en: 'Volume of one classic small bottle of Yakult' },
    note: { 'zh-TW': '台灣經典原味小瓶為 100 毫升（部分海外版為 65 ml）。', en: 'Taiwan’s classic Yakult bottle contains 100 ml.' }
  },
  {
    id: 'fd-uni-noodle', pack: 'food', min: 50, max: 140, step: 1, answer: 85,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一包經典袋裝「統一肉燥麵」的總淨重', en: 'Net weight of a classic pack of Uni-President Minced Pork Noodles' },
    note: { 'zh-TW': '經典單包袋裝含調味油包總重 85 公克。', en: 'Standard single bag including seasoning packets weighs 85 g.' }
  },
  {
    id: 'fd-weilih', pack: 'food', min: 55, max: 145, step: 1, answer: 90,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一包經典袋裝「維力炸醬麵」的總淨重', en: 'Net weight of a classic pack of Wei Lih Jah Jan Mein' },
    note: { 'zh-TW': '乾吃加湯兩吃經典袋裝淨重 90 公克。', en: 'Classic single dry-and-soup noodle packet weighs 90 g.' }
  },
  {
    id: 'fd-boba', pack: 'food', min: 400, max: 1000, step: 10, answer: 700,
    unit: { 'zh-TW': '毫升', en: 'ml' },
    q: { 'zh-TW': '台灣手搖飲「大杯（L）」最常見的標準容量', en: 'Standard cup volume for a Large (L) Taiwanese bubble tea' },
    note: { 'zh-TW': '大杯多為 700 ml，中杯則多為 500 ml。', en: 'Most shops use 700 ml for Large and 500 ml for Medium.' }
  },
  {
    id: 'fd-kuai', pack: 'food', min: 25, max: 100, step: 1, answer: 52,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一包經典綠色乖乖（奶油椰子標準袋裝）的淨重', en: 'Net weight of a classic green pack of Taiwan Kuai Kuai' },
    note: { 'zh-TW': '機房鎮煞必備經典包裝為 52 公克。', en: 'The lucky server-room snack standard bag weighs 52 g.' }
  },
  {
    id: 'fd-microwave', pack: 'food', min: 900, max: 3500, step: 10, answer: 2450,
    unit: { 'zh-TW': 'MHz', en: 'MHz' },
    q: { 'zh-TW': '家用微波爐加熱食物時最常見的標準微波頻率', en: 'Operating frequency of a typical household microwave oven' },
    note: { 'zh-TW': '2,450 MHz（2.45 GHz）恰好在工業科學醫療 ISM 頻段。', en: '2,450 MHz (2.45 GHz) sits in the unlicensed ISM band.' }
  },
  {
    id: 'fd-milk', pack: 'food', min: 900, max: 1150, step: 2, answer: 1030,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '1 公升鮮奶（不含瓶重）的實際重量', en: 'Weight of 1 liter of fresh cow’s milk (excluding bottle)' },
    note: { 'zh-TW': '鮮奶密度約 1.03 g/ml，比純水略重約 30 公克。', en: 'Milk has a density of ~1.03 g/ml, heavier than water.' }
  },

  // === Sports & Standard Specs (16) ===
  {
    id: 'sp-bball', pack: 'sports', min: 350, max: 950, step: 5, answer: 625,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一顆標準 7 號男子籃球的比賽重量', en: 'Weight of a regulation size 7 men’s basketball' },
    note: { 'zh-TW': 'FIBA 標準範圍 600～650 公克（中值 625 g）。', en: 'FIBA regulation weight is 600–650 g (midpoint 625 g).' }
  },
  {
    id: 'sp-hoop', pack: 'sports', min: 240, max: 380, step: 1, answer: 305,
    unit: { 'zh-TW': '公分', en: 'cm' },
    q: { 'zh-TW': '標準籃球比賽的籃框離地高度', en: 'Regulation basketball rim height above the floor' },
    note: { 'zh-TW': '10 英尺換算為 304.8 公分（通稱 305 cm）。', en: 'Exactly 10 feet, or 304.8 cm (305 cm).' }
  },
  {
    id: 'sp-soccer', pack: 'sports', min: 250, max: 650, step: 5, answer: 430,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一顆標準 5 號比賽用足球的重量', en: 'Weight of a regulation size 5 soccer ball' },
    note: { 'zh-TW': 'FIFA 規定開賽前球重 410～450 公克（中值 430 g）。', en: 'FIFA specifies 410–450 g (midpoint 430 g).' }
  },
  {
    id: 'sp-shuttle', pack: 'sports', min: 2, max: 12, step: 0.1, answer: 5.1,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一顆標準比賽用羽毛球的重量', en: 'Weight of a regulation badminton shuttlecock' },
    note: { 'zh-TW': 'BWF 標準為 4.74～5.50 公克（中值約 5.1 g）。', en: 'BWF regulation is 4.74–5.50 g (midpoint ~5.1 g).' }
  },
  {
    id: 'sp-pingpong', pack: 'sports', min: 28, max: 54, step: 0.5, answer: 40,
    unit: { 'zh-TW': '毫米', en: 'mm' },
    q: { 'zh-TW': '一顆標準比賽用桌球（乒乓球）的直徑', en: 'Diameter of a regulation table tennis ball' },
    note: { 'zh-TW': '2000 年起自 38 mm 擴大為 40 mm，以增加回合觀賞性。', en: 'Increased from 38 mm to 40 mm in 2000.' }
  },
  {
    id: 'sp-golf', pack: 'sports', min: 25, max: 75, step: 0.1, answer: 45.9,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一顆標準高爾夫球的重量上限', en: 'Maximum legal weight of a golf ball' },
    note: { 'zh-TW': '規則上限為 1.62 盎司（約 45.93 公克）。', en: 'Limited to 1.62 oz, or 45.93 g.' }
  },
  {
    id: 'sp-pitch', pack: 'sports', min: 12, max: 26, step: 0.02, answer: 18.44,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '標準棒球場投手板前緣到本壘板尖端的距離', en: 'Distance from pitching rubber to home plate in baseball' },
    note: { 'zh-TW': '60 英尺 6 英寸，精確等於 18.44 公尺。', en: 'Exactly 60 ft 6 in, or 18.44 m.' }
  },
  {
    id: 'sp-tennis', pack: 'sports', min: 35, max: 90, step: 0.5, answer: 58,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一顆標準比賽用網球的重量', en: 'Weight of a regulation tennis ball' },
    note: { 'zh-TW': 'ITF 標準為 56.0～59.4 公克（中值約 58 g）。', en: 'ITF specification is 56.0–59.4 g.' }
  },
  {
    id: 'sp-pool', pack: 'sports', min: 25, max: 100, step: 1, answer: 50,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '標準奧運長池游泳池的水道長度', en: 'Length of an Olympic long-course swimming pool' },
    note: { 'zh-TW': '長 50 公尺、寬 25 公尺，水深至少 2 公尺。', en: '50 m long by 25 m wide, minimum 2 m deep.' }
  },
  {
    id: 'sp-marathon', pack: 'sports', min: 30, max: 55, step: 0.05, answer: 42.2,
    unit: { 'zh-TW': '公里', en: 'km' },
    q: { 'zh-TW': '全程馬拉松（Full Marathon）官方標準距離', en: 'Official distance of a full marathon' },
    note: { 'zh-TW': '精確長度為 42.195 公里（26 英里 385 碼）。', en: 'Precisely 42.195 km (26 miles 385 yards).' }
  },
  {
    id: 'sp-straight', pack: 'sports', min: 50, max: 130, step: 0.2, answer: 84.4,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '標準 400 公尺田徑跑道的單側直道長度', en: 'Length of one straightaway on a 400 m track' },
    note: { 'zh-TW': '兩側直道各 84.39 m，其餘為兩段半圓彎道。', en: 'Each straightaway measures 84.39 m.' }
  },
  {
    id: 'sp-volley-m', pack: 'sports', min: 200, max: 280, step: 1, answer: 243,
    unit: { 'zh-TW': '公分', en: 'cm' },
    q: { 'zh-TW': '標準男子排球比賽的球網高度', en: 'Men’s regulation volleyball net height' },
    note: { 'zh-TW': '男子組 243 公分；女子組則為 224 公分。', en: 'Men’s net is 243 cm; women’s net is 224 cm.' }
  },
  {
    id: 'sp-volley-w', pack: 'sports', min: 190, max: 260, step: 1, answer: 224,
    unit: { 'zh-TW': '公分', en: 'cm' },
    q: { 'zh-TW': '標準女子排球比賽的球網高度', en: 'Women’s regulation volleyball net height' },
    note: { 'zh-TW': '比男子組低 19 公分，官方標準 224 公分。', en: 'Official height is 224 cm (19 cm lower than men’s).' }
  },
  {
    id: 'sp-badminton-w', pack: 'sports', min: 4, max: 10, step: 0.1, answer: 6.1,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '標準羽毛球「雙打」場地的寬度', en: 'Width of a doubles badminton court' },
    note: { 'zh-TW': '雙打寬 6.1 公尺（單打為 5.18 公尺）；全長皆為 13.4 公尺。', en: '6.1 m wide for doubles (5.18 m for singles); 13.4 m long.' }
  },
  {
    id: 'sp-goal-w', pack: 'sports', min: 4, max: 12, step: 0.02, answer: 7.32,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '標準足球場球門（兩門柱內緣）的寬度', en: 'Inside width of a regulation soccer goal' },
    note: { 'zh-TW': '即 8 碼 = 7.32 公尺；橫樑下緣高 2.44 公尺（8 英尺）。', en: '8 yards (7.32 m) wide by 8 feet (2.44 m) tall.' }
  },
  {
    id: 'sp-baseball', pack: 'sports', min: 90, max: 220, step: 1, answer: 145,
    unit: { 'zh-TW': '公克', en: 'g' },
    q: { 'zh-TW': '一顆標準比賽用硬式棒球的重量', en: 'Weight of a regulation hardball baseball' },
    note: { 'zh-TW': 'MLB 規定 141.7～148.8 公克（5～5.25 盎司，中值 145 g）。', en: '5 to 5.25 oz (141.7–148.8 g; midpoint 145 g).' }
  },

  // === Science & Cross-Generation Trivia (18) ===
  {
    id: 'sc-sound', pack: 'science', min: 200, max: 500, step: 1, answer: 343,
    unit: { 'zh-TW': '公尺/秒', en: 'm/s' },
    q: { 'zh-TW': '聲音在 20 °C 乾燥空氣中的傳播速度', en: 'Speed of sound in dry air at 20 °C' },
    note: { 'zh-TW': '約 343 公尺/秒（每 3 秒大約走 1 公里，可拿來估閃電距離）。', en: '~343 m/s, roughly 1 km every 3 seconds.' }
  },
  {
    id: 'sc-earth-r', pack: 'science', min: 3000, max: 12000, step: 10, answer: 6370,
    unit: { 'zh-TW': '公里', en: 'km' },
    q: { 'zh-TW': '地球的平均半徑（約略整十）', en: 'Mean radius of Earth (nearest 10 km)' },
    note: { 'zh-TW': '官方平均半徑為 6,371 公里。', en: 'Official mean radius is 6,371 km.' }
  },
  {
    id: 'sc-moon', pack: 'science', min: 150000, max: 600000, step: 500, answer: 384500,
    unit: { 'zh-TW': '公里', en: 'km' },
    q: { 'zh-TW': '地球到月球的平均軌道距離', en: 'Average distance from Earth to the Moon' },
    note: { 'zh-TW': '精確平均距離約 384,400 公里（大約繞地球 9.6 圈）。', en: '384,400 km — nearly 30 Earth diameters away.' }
  },
  {
    id: 'sc-temp', pack: 'science', min: 34, max: 40, step: 0.1, answer: 37.0,
    unit: { 'zh-TW': '°C', en: '°C' },
    q: { 'zh-TW': '醫學教科書定義的人體標準核心體溫', en: 'Classic textbook normal human core body temperature' },
    note: { 'zh-TW': '傳統基準為 37.0 °C（實際個人日常常落於 36.1～37.2 °C）。', en: 'Traditional benchmark is 37.0 °C (98.6 °F).' }
  },
  {
    id: 'sc-a4-l', pack: 'science', min: 220, max: 380, step: 1, answer: 297,
    unit: { 'zh-TW': '毫米', en: 'mm' },
    q: { 'zh-TW': '一張標準 A4 影印紙的長邊長度', en: 'Long side of a standard A4 sheet of paper' },
    note: { 'zh-TW': 'ISO 216 規定 A4 為 210 × 297 毫米（長寬比恰好 √2）。', en: 'ISO 216 defines A4 as 210 × 297 mm (ratio ≈ √2).' }
  },
  {
    id: 'sc-a4-w', pack: 'science', min: 150, max: 280, step: 1, answer: 210,
    unit: { 'zh-TW': '毫米', en: 'mm' },
    q: { 'zh-TW': '一張標準 A4 影印紙的短邊寬度', en: 'Short side of a standard A4 sheet of paper' },
    note: { 'zh-TW': '對折一次剛好成為 A5（148 × 210 mm）。', en: 'Folded in half, it forms an A5 sheet (148 × 210 mm).' }
  },
  {
    id: 'sc-rubik', pack: 'science', min: 12, max: 42, step: 1, answer: 26,
    unit: { 'zh-TW': '塊', en: 'pieces' },
    q: { 'zh-TW': '一顆 3×3 魔術方塊總共有幾塊外層可見小方塊', en: 'Visible outer cubies in a 3×3 Rubik’s Cube' },
    note: { 'zh-TW': '3³ − 1 = 26 塊（8 個角塊＋12 個邊塊＋6 個中心塊）。', en: '26 pieces (8 corners + 12 edges + 6 centers).' }
  },
  {
    id: 'sc-piano', pack: 'science', min: 60, max: 112, step: 1, answer: 88,
    unit: { 'zh-TW': '鍵', en: 'keys' },
    q: { 'zh-TW': '一架標準現代鋼琴的琴鍵總數', en: 'Total number of keys on a standard modern piano' },
    note: { 'zh-TW': '52 顆白鍵加上 36 顆黑鍵，共 88 鍵。', en: '52 white keys plus 36 black keys.' }
  },
  {
    id: 'sc-violin', pack: 'science', min: 40, max: 80, step: 0.5, answer: 59,
    unit: { 'zh-TW': '公分', en: 'cm' },
    q: { 'zh-TW': '一把標準 4/4 成人小提琴的總長度', en: 'Overall length of a full-size (4/4) violin' },
    note: { 'zh-TW': '全琴長約 59 公分，琴身箱體約 35.6 公分。', en: 'About 59 cm overall (body length ~35.6 cm).' }
  },
  {
    id: 'sc-bones', pack: 'science', min: 150, max: 280, step: 1, answer: 206,
    unit: { 'zh-TW': '塊', en: 'bones' },
    q: { 'zh-TW': '成年人全身的標準骨骼總數', en: 'Total number of bones in an adult human body' },
    note: { 'zh-TW': '嬰兒出生時約 300 塊，長大融合後成為 206 塊。', en: 'Babies are born with ~300 bones, fusing into 206.' }
  },
  {
    id: 'sc-35mm', pack: 'science', min: 20, max: 52, step: 0.5, answer: 36,
    unit: { 'zh-TW': '毫米', en: 'mm' },
    q: { 'zh-TW': '相機「全片幅（35 mm）」感光元件的寬度', en: 'Width of a full-frame (35 mm) camera sensor' },
    note: { 'zh-TW': '片幅尺寸為 36 × 24 毫米（對角線約 43.3 mm）。', en: 'Full-frame format measures 36 × 24 mm.' }
  },
  {
    id: 'sc-ping', pack: 'science', min: 1.5, max: 6, step: 0.01, answer: 3.31,
    unit: { 'zh-TW': '平方公尺', en: 'm²' },
    q: { 'zh-TW': '買房裝潢常說的「1 坪」等於幾平方公尺', en: 'Square meters in 1 Taiwanese ping' },
    note: { 'zh-TW': '精確值約 3.3058 平方公尺（1 m² ≈ 0.3025 坪）。', en: 'Exactly 400/121 ≈ 3.3058 m².' }
  },
  {
    id: 'sc-mile', pack: 'science', min: 1.0, max: 2.5, step: 0.01, answer: 1.61,
    unit: { 'zh-TW': '公里', en: 'km' },
    q: { 'zh-TW': '英美常見的「1 英里（mile）」等於幾公里', en: 'Kilometers in 1 statute mile' },
    note: { 'zh-TW': '精確等於 1.609344 公里。', en: 'Defined as 1.609344 km.' }
  },
  {
    id: 'sc-abszero', pack: 'science', min: -350, max: -150, step: 1, answer: -273,
    unit: { 'zh-TW': '°C', en: '°C' },
    q: { 'zh-TW': '物理學「絕對零度」大約是攝氏幾度', en: 'Absolute zero temperature in degrees Celsius' },
    note: { 'zh-TW': '0 K 精確等於 −273.15 °C。', en: '0 Kelvin is exactly −273.15 °C.' }
  },
  {
    id: 'sc-sunlight', pack: 'science', min: 2, max: 20, step: 0.1, answer: 8.3,
    unit: { 'zh-TW': '分鐘', en: 'min' },
    q: { 'zh-TW': '太陽光從太陽表面抵達地球大約需要幾分鐘', en: 'Time for sunlight to travel from the Sun to Earth' },
    note: { 'zh-TW': '約 499 秒（8 分 19 秒 ≈ 8.3 分鐘）。', en: 'About 499 seconds (8 minutes 19 seconds).' }
  },
  {
    id: 'sc-taichih', pack: 'science', min: 1.5, max: 5, step: 0.05, answer: 3.3,
    unit: { 'zh-TW': '台尺', en: 'ft (TW)' },
    q: { 'zh-TW': '裝潢師傅說的「1 公尺」大約等於幾台尺', en: 'Taiwanese feet (tai-chi) in 1 meter' },
    note: { 'zh-TW': '1 台尺 = 10/33 公尺 ≈ 30.3 公分，所以 1 公尺 = 3.3 台尺。', en: '1 Taiwanese foot ≈ 30.3 cm, so 1 m = 3.3 tai-chi.' }
  },
  {
    id: 'sc-aa', pack: 'science', min: 30, max: 70, step: 0.5, answer: 50.5,
    unit: { 'zh-TW': '毫米', en: 'mm' },
    q: { 'zh-TW': '一顆標準 3 號（AA）圓筒電池的總長度', en: 'Length of a standard AA cylindrical battery' },
    note: { 'zh-TW': 'IEC 國際標準：長 50.5 mm、直徑 14.5 mm。', en: 'IEC spec: 50.5 mm long by 14.5 mm diameter.' }
  },
  {
    id: 'sc-card', pack: 'science', min: 60, max: 115, step: 0.2, answer: 85.6,
    unit: { 'zh-TW': '毫米', en: 'mm' },
    q: { 'zh-TW': '一張標準信用卡／悠遊卡（ID-1）的長邊寬度', en: 'Width of a standard credit card (ISO ID-1)' },
    note: { 'zh-TW': 'ISO/IEC 7810 標準尺寸為 85.60 × 53.98 毫米。', en: 'ISO/IEC 7810 standard is 85.60 × 53.98 mm.' }
  },

  // === World Geography & Engineering (16) ===
  {
    id: 'wd-everest', pack: 'world', min: 7000, max: 10500, step: 1, answer: 8849,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '聖母峰（珠穆朗瑪峰）官方公告海拔高度', en: 'Official elevation of Mount Everest' },
    note: { 'zh-TW': '2020 年聯合測繪公布雪蓋高程 8,848.86 公尺（約 8,849 m）。', en: 'Joint 2020 survey set snow height at 8,848.86 m.' }
  },
  {
    id: 'wd-mariana', pack: 'world', min: 8000, max: 14000, step: 20, answer: 10980,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '馬里亞納海溝挑戰者深淵的最大水深', en: 'Maximum depth of Challenger Deep (Mariana Trench)' },
    note: { 'zh-TW': '公認深度約 10,984 公尺，比聖母峰還深兩公里多。', en: 'Roughly 10,984 m — deeper than Everest is tall.' }
  },
  {
    id: 'wd-skytree', pack: 'world', min: 400, max: 900, step: 1, answer: 634,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '日本東京晴空塔（Tokyo Skytree）含天線高度', en: 'Total height of Tokyo Skytree' },
    note: { 'zh-TW': '634 在日語諧音讀作「武藏（Mu-sa-shi）」。', en: '634 m — a pun on old province name Musashi.' }
  },
  {
    id: 'wd-eiffel', pack: 'world', min: 200, max: 450, step: 1, answer: 330,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '巴黎艾菲爾鐵塔（含現行廣播天線）總高度', en: 'Total height of the Eiffel Tower (with antenna)' },
    note: { 'zh-TW': '2022 年換裝新天線後達 330 公尺（夏天熱脹還會再高約 15 cm）。', en: '330 m after the 2022 radio antenna upgrade.' }
  },
  {
    id: 'wd-burj', pack: 'world', min: 600, max: 1100, step: 1, answer: 828,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '杜拜哈里發塔（Burj Khalifa）的總高度', en: 'Total height of the Burj Khalifa in Dubai' },
    note: { 'zh-TW': '共 163 層樓、總高 828 公尺。', en: 'Stands 828 m tall with 163 floors.' }
  },
  {
    id: 'wd-liberty', pack: 'world', min: 20, max: 95, step: 1, answer: 46,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '美國自由女神雕像本體（不含基座）的高度', en: 'Height of the Statue of Liberty (statue only, no pedestal)' },
    note: { 'zh-TW': '腳底到火炬頂為 46 公尺；連基座總高 93 公尺。', en: '46 m from heel to torch (93 m including pedestal).' }
  },
  {
    id: 'wd-pisa', pack: 'world', min: 30, max: 90, step: 0.1, answer: 56.7,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '義大利比薩斜塔較高一側的塔身高度', en: 'Height of the Leaning Tower of Pisa (high side)' },
    note: { 'zh-TW': '高邊 56.67 公尺，低邊 55.86 公尺。', en: '56.67 m on the high side, 55.86 m on the low side.' }
  },
  {
    id: 'wd-panama', pack: 'world', min: 40, max: 150, step: 1, answer: 82,
    unit: { 'zh-TW': '公里', en: 'km' },
    q: { 'zh-TW': '連接太平洋與大西洋的巴拿馬運河全長', en: 'Total length of the Panama Canal' },
    note: { 'zh-TW': '全長約 82 公里（船隻通過通常需 8～10 小時）。', en: 'Approximately 82 km long.' }
  },
  {
    id: 'wd-suez', pack: 'world', min: 100, max: 300, step: 1, answer: 193,
    unit: { 'zh-TW': '公里', en: 'km' },
    q: { 'zh-TW': '埃及蘇伊士運河的總長度', en: 'Total length of the Suez Canal' },
    note: { 'zh-TW': '連接地中海與紅海，全長約 193.3 公里。', en: 'Runs roughly 193.3 km between the Mediterranean and Red Sea.' }
  },
  {
    id: 'wd-chunnel', pack: 'world', min: 25, max: 80, step: 0.5, answer: 50.5,
    unit: { 'zh-TW': '公里', en: 'km' },
    q: { 'zh-TW': '英法海底隧道（Channel Tunnel）的總長度', en: 'Total length of the Channel Tunnel (Chunnel)' },
    note: { 'zh-TW': '總長 50.45 公里，其中 37.9 公里位於海床下方。', en: '50.45 km total, with 37.9 km under the English Channel.' }
  },
  {
    id: 'wd-fuji', pack: 'world', min: 2500, max: 4800, step: 2, answer: 3776,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '日本最高峰富士山的海拔高度', en: 'Elevation of Mount Fuji in Japan' },
    note: { 'zh-TW': '官方標高 3,776 公尺，比玉山略矮 176 公尺。', en: '3,776 m tall — 176 m lower than Taiwan’s Yushan.' }
  },
  {
    id: 'wd-equator', pack: 'world', min: 25000, max: 55000, step: 50, answer: 40075,
    unit: { 'zh-TW': '公里', en: 'km' },
    q: { 'zh-TW': '地球赤道的圓周總長度', en: 'Circumference of Earth at the equator' },
    note: { 'zh-TW': '赤道周長約 40,075 公里（經線周長略短為 40,008 km）。', en: '40,075 km at the equator (meridional is 40,008 km).' }
  },
  {
    id: 'wd-goldengate', pack: 'world', min: 600, max: 2000, step: 5, answer: 1280,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '舊金山金門大橋的中央主跨距長度', en: 'Main span length of the Golden Gate Bridge' },
    note: { 'zh-TW': '兩座橋塔之間主跨距為 1,280 公尺（全橋長 2,737 m）。', en: '1,280 m between the two towers (2,737 m total).' }
  },
  {
    id: 'wd-sydney', pack: 'world', min: 35, max: 110, step: 1, answer: 65,
    unit: { 'zh-TW': '公尺', en: 'm' },
    q: { 'zh-TW': '澳洲雪梨歌劇院最高貝殼帆頂的高度', en: 'Height of the tallest roof shell of Sydney Opera House' },
    note: { 'zh-TW': '最高帆頂達 65 公尺（大約 22 層樓高）。', en: 'Reaches 65 m above sea level.' }
  },
  {
    id: 'wd-berlin', pack: 'world', min: 1960, max: 2010, step: 1, answer: 1989, isYear: true,
    unit: { 'zh-TW': '年', en: 'year' },
    q: { 'zh-TW': '德國柏林圍牆倒塌的西元年分', en: 'Year the Berlin Wall fell' },
    note: { 'zh-TW': '發生於 1989 年 11 月 9 日。', en: 'Opened on November 9, 1989.' }
  },
  {
    id: 'wd-apollo11', pack: 'world', min: 1950, max: 1995, step: 1, answer: 1969, isYear: true,
    unit: { 'zh-TW': '年', en: 'year' },
    q: { 'zh-TW': '美國阿波羅 11 號完成人類首次登月的年分', en: 'Year Apollo 11 landed the first humans on the Moon' },
    note: { 'zh-TW': '阿姆斯壯於 1969 年 7 月 20 日踏上月球。', en: 'Neil Armstrong stepped onto the Moon on July 20, 1969.' }
  }
];

const GAME_UI = {
  'zh-TW': {
    appName: '生活神算',
    badge: '盲估規格 · 棘輪轉盤對決',
    subtitle: '憑生活經驗轉出答案，掀牌瞬間高低立判',
    cfgPlayers: '玩家／隊伍',
    playerCountHint: '2–8 位 · 點名稱可編輯',
    defaultPlayer: '玩家 {n}',
    choosePack: '選擇題庫',
    packCount: '{n} 題',
    packs: {
      all: ['綜合挑戰', '88 題跨世代規格全收錄'],
      taiwan: ['台灣日常', '101、國道、硬幣與量測'],
      food: ['飲食淨重', '科學麵、量米杯與台斤'],
      sports: ['運動規格', '球重、框高與場地尺寸'],
      science: ['物理常識', '聲速、A4 紙與人體冷知識'],
      world: ['世界工程', '高山、運河、名塔與年份'],
      custom: ['自訂題庫', '貼上的專屬題目清單']
    },
    roundsLabel: '本局題數',
    roundAll: '全部',
    roundN: '{n} 題',
    blindLabel: '隱藏他人估計',
    blindSub: '單機傳看防抄答案，開獎時才一起揭曉',
    startBtn: '開始盲估',
    shareBtn: '分享遊戲',
    questionOf: '第 {i} / {total} 題',
    turnOf: '輪到 {name} 盲估',
    lockedCount: '已鎖定 {done} / {total}',
    rangeLabel: '範圍',
    dialHint: '拖曳轉盤旋轉 · 或用下方按鍵微調',
    quickScrubLabel: '快速粗調刻度條',
    scrubStep: '微調 {step} {unit}',
    lockBtn: '鎖定：{val} {unit}',
    lockNextBtn: '鎖定並交給下一位',
    revealBtn: '全員完成 · 掀牌揭曉！',
    passTitle: '已鎖定，請傳給下一位',
    passSub: '已保密 {prev} 的數值',
    passNext: '輪到 {name}，開始調整',
    reestTitle: '重設 {name} 的盲估？',
    reestSub: '為防止偷看，原數值不會顯示，將重設回中間值重新作答。',
    reestConfirm: '重設並重估',
    reestAria: '{name}（已保密鎖定，點擊可重設重估）',
    undoBtn: '復原',
    customRestored: '已復原 {n} 題自訂題目',
    alreadyLocked: '已鎖定（點可重調）',
    reopenEdit: '重調',
    lockedBadge: '已鎖定',
    othersLockedNote: '已有 {n} 位標記在轉盤外環',
    answerLabel: '正確答案',
    closestBadge: '本題最神準',
    exactBonus: '精準命中 +30',
    errPct: '誤差 {v}%',
    errAbs: '差 {v} {unit}',
    ptsEarned: '+{pts} 分',
    totalPts: '總分 {pts}',
    avgErr: '平均誤差 {v}%',
    nextQBtn: '進入下一題',
    finishBtn: '加冕生活神算王',
    winnerEyebrow: '本局生活神算王',
    winnerTitle: '{name}',
    winnerTie: '並列冠軍：{names}',
    winnerStats: '總分 {pts} · 平均誤差 {err}% · 拿下 {wins} 題最準',
    standingsTitle: '完整戰績榜',
    winsCount: '{n} 勝',
    bestCall: '代表作：{q}（誤差 {err}%）',
    shareResultBtn: '複製／分享戰績',
    playAgainBtn: '再戰一局（換新題）',
    backSetupBtn: '回開局設定',
    restartBtn: '重開',
    restartTitle: '結束目前這一局？',
    restartSub: '目前的作答與分數將會清除，並返回開局設定畫面。',
    restartConfirm: '返回設定',
    renameTitle: '編輯玩家／隊伍名稱',
    cancel: '取消',
    save: '儲存',
    soundOn: '音效開啟',
    soundOff: '靜音',
    copied: '已複製到剪貼簿',
    copyFail: '無法自動複製，請手動選取',
    shareMsg: '我剛玩了「生活神算 Life Dial」盲估轉盤！快來比比誰最懂生活真實規格：\n{url}',
    resultHeader: '生活神算 Life Dial · 戰績榜',
    resultRow: '{rank}. {name} — {pts} 分（平均誤差 {err}%，{wins} 勝）',
    customSummary: '貼上自訂題目清單（尾牙／社團冷知識）',
    customEmpty: '尚未設定',
    customLoaded: '已載入 {n} 題',
    customHint: '每行一題，格式：題目 | 答案 | 單位 | 最小值 | 最大值（第 6 欄可選填註解）。貼上後按「儲存自訂題庫」，即可在開局畫面選用。',
    customPlaceholder: '公司成立幾年了 | 18 | 年 | 1 | 50 | 2008 年創立\n老闆第一台車的年份 | 2001 | 年 | 1990 | 2025',
    customSample: '填入範例',
    customApply: '儲存自訂題庫',
    customClear: '清除',
    customErrLine: '第 {line} 行格式錯誤：{reason}',
    customErrCols: '至少需要 5 欄（以 | 分隔）',
    customErrNum: '答案、最小值、最大值必須是有效數字',
    customErrRange: '需滿足 最小值 < 最大值 且答案介於兩者之間',
    customSaved: '已儲存 {n} 題自訂題目',
    customCleared: '已清除自訂題庫',
    customEmptyErr: '請先輸入至少一題',
    errGeneric: '發生未預期錯誤，可重新載入或重設設定。',
    errReload: '重新載入',
    errReset: '重設設定',
    guide: [
      '怎麼玩：2～8 位玩家或隊伍輪流盲估日常實物規格、重量、距離與經典數據。撥動機械棘輪轉盤（或按 ± 鍵／粗調滑桿）對準自己的估計值並鎖定。',
      '防抄答案：預設開啟「隱藏他人估計」，鎖定後自動遮蔽數值並交棒給下一位。也可關閉以供投影幕公開競猜。',
      '計分方式：全部鎖定後一鍵掀牌，尺規上會降下正確答案紅線與全員落點旗標。每題誤差最小者拿 100 分（其餘依相對比例給分），誤差 ≤ 2% 另獲「精準命中 +30」。',
      '恆定題庫：內建 88 題不易隨通膨過時的真實規格與常識，亦可展開下方「貼上自訂題目清單」匯入公司或家族冷知識。',
      '快捷操作：左右方向鍵微調轉盤、Shift+方向鍵大步調整、Enter 鎖定或進入下一題、? 開啟說明、Esc 關閉視窗。',
      '隱私與離線：本工具 100% 純靜態執行，玩家名稱與自訂題庫只存於本機瀏覽器，絕不上傳。支援下載單檔離線 HTML，斷網一樣暢玩。'
    ]
  },
  en: {
    appName: 'Life Dial',
    badge: 'Blind Spec Estimate · Ratchet Dial',
    subtitle: 'Dial in your instinct on real-world numbers, then reveal who nails it',
    cfgPlayers: 'Players / Teams',
    playerCountHint: '2–8 players · Tap name to edit',
    defaultPlayer: 'Player {n}',
    choosePack: 'Question Pack',
    packCount: '{n} items',
    packs: {
      all: ['All Topics', '88 timeless real-world specs'],
      taiwan: ['Taiwan Everyday', 'Taipei 101, freeways, coins'],
      food: ['Food & Weight', 'Noodles, rice cup, volume'],
      sports: ['Sports Specs', 'Balls, hoops, fields'],
      science: ['Science & Daily', 'Sound, A4 paper, body facts'],
      world: ['World Records', 'Peaks, canals, landmarks'],
      custom: ['Custom Pack', 'Your pasted trivia list']
    },
    roundsLabel: 'Rounds',
    roundAll: 'All',
    roundN: '{n} Qs',
    blindLabel: 'Hide others’ guesses',
    blindSub: 'Pass-and-play privacy until the reveal',
    startBtn: 'Start Dialing',
    shareBtn: 'Share Game',
    questionOf: 'Q {i} / {total}',
    turnOf: '{name}’s turn',
    lockedCount: 'Locked {done} / {total}',
    rangeLabel: 'Range',
    dialHint: 'Drag the dial to turn · Or tap ± controls below',
    quickScrubLabel: 'Quick range scrubber',
    scrubStep: 'Step {step} {unit}',
    lockBtn: 'Lock: {val} {unit}',
    lockNextBtn: 'Lock & Pass to Next',
    revealBtn: 'All Locked · Reveal Answer!',
    passTitle: 'Locked! Pass to the next player',
    passSub: '{prev}’s guess is hidden',
    passNext: 'Ready: {name}',
    reestTitle: 'Reset {name}’s locked guess?',
    reestSub: 'To prevent peeking, the previous value will stay hidden and reset to the midpoint.',
    reestConfirm: 'Reset & Re-dial',
    reestAria: '{name} (locked & hidden — tap to reset and re-dial)',
    undoBtn: 'Undo',
    customRestored: 'Restored {n} custom questions',
    alreadyLocked: 'Locked (tap to edit)',
    reopenEdit: 'Edit',
    lockedBadge: 'Locked',
    othersLockedNote: '{n} marker(s) shown on outer ring',
    answerLabel: 'Correct Answer',
    closestBadge: 'Closest Call',
    exactBonus: 'Bullseye +30',
    errPct: '{v}% off',
    errAbs: 'Off by {v} {unit}',
    ptsEarned: '+{pts} pts',
    totalPts: '{pts} pts',
    avgErr: 'Avg err {v}%',
    nextQBtn: 'Next Question',
    finishBtn: 'Crown the Champion',
    winnerEyebrow: 'Life Dial Champion',
    winnerTitle: '{name}',
    winnerTie: 'Tie: {names}',
    winnerStats: '{pts} pts · Avg err {err}% · {wins} closest',
    standingsTitle: 'Final Standings',
    winsCount: '{n} wins',
    bestCall: 'Best call: {q} ({err}% off)',
    shareResultBtn: 'Copy / Share Standings',
    playAgainBtn: 'Play Again (New Questions)',
    backSetupBtn: 'Back to Setup',
    restartBtn: 'Reset',
    restartTitle: 'End current game?',
    restartSub: 'Current guesses and scores will be cleared and you’ll return to setup.',
    restartConfirm: 'Back to Setup',
    renameTitle: 'Edit Player / Team Name',
    cancel: 'Cancel',
    save: 'Save',
    soundOn: 'Sound on',
    soundOff: 'Muted',
    copied: 'Copied to clipboard',
    copyFail: 'Copy failed — please select manually',
    shareMsg: 'Try Life Dial — the offline ratchet-dial trivia game for real-world specs:\n{url}',
    resultHeader: 'Life Dial · Final Standings',
    resultRow: '{rank}. {name} — {pts} pts (avg {err}% off, {wins} wins)',
    customSummary: 'Paste Custom Question List',
    customEmpty: 'Not set',
    customLoaded: '{n} loaded',
    customHint: 'One question per line: Question | Answer | Unit | Min | Max (optional 6th column: note). Save to unlock the Custom Pack in setup.',
    customPlaceholder: 'Years since founding | 18 | years | 1 | 50 | Founded in 2008\nHeight of office lobby | 6.5 | m | 2 | 15',
    customSample: 'Insert Sample',
    customApply: 'Save Custom Pack',
    customClear: 'Clear',
    customErrLine: 'Line {line}: {reason}',
    customErrCols: 'Need at least 5 fields separated by |',
    customErrNum: 'Answer, min, and max must be valid numbers',
    customErrRange: 'Require min < max and answer between min and max',
    customSaved: 'Saved {n} custom questions',
    customCleared: 'Custom pack cleared',
    customEmptyErr: 'Enter at least one question first',
    errGeneric: 'Something unexpected happened. You can reload or reset saved settings.',
    errReload: 'Reload',
    errReset: 'Reset Settings',
    guide: [
      'How to play: 2–8 players or teams take turns estimating real-world dimensions, weights, distances, and classic specs by turning the mechanical ratchet dial.',
      'Pass-and-play privacy: Keep “Hide others’ guesses” on so players can’t copy answers when sharing one phone, or turn it off for stage projection.',
      'Scoring: After everyone locks in, reveal the red answer line and player flags. Closest guess earns 100 pts (others score proportionally). Within 2% error earns a +30 Bullseye bonus.',
      'Timeless trivia: Built-in 88 inflation-proof facts and specs, plus a custom list importer below for company or family trivia.',
      'Shortcuts: Left/Right arrows nudge the dial, Shift+Arrow jumps 10×, Enter locks or advances, ? opens Help, Esc closes dialogs.',
      'Privacy & offline: 100% client-side static app. Player names and custom lists stay on your device only. Download the standalone offline HTML for zero-network play.'
    ]
  }
};

function getPackQuestions(packKey, customQuestions) {
  if (packKey === 'custom') return Array.isArray(customQuestions) ? customQuestions.slice() : [];
  if (packKey === 'all') return QUESTIONS.slice();
  return QUESTIONS.filter(q => q.pack === packKey);
}

function getGameUi(lang) {
  return GAME_UI[lang] || GAME_UI.en;
}

if (typeof module !== 'undefined') {
  module.exports = { PLAYER_COLORS, PACK_ORDER, QUESTIONS, GAME_UI, getPackQuestions, getGameUi };
}
