"use strict";

// Select by meaning rather than incidental keywords in an example sentence.
const moodWords = new Set(`
  hesitate flatter cautious reserve suspicious prejudice indignant perfection indignation
  persistence devotion depression melancholy panic cherish hurt impulse indulge
  thrill grief sensation fury concern dignity perception personality resent
  fascinate shame optimism stubborn ambitious consciousness romantic appreciation embarrass
  frustrate furious grin modesty fright disgrace spite awkward grumble
  bewilder yearn bore uncertain fuss longing uneasy rapture grateful
  sentiment admiration fearless woe blush amusement perseverance persevere conceit
  torment sincerity wrath fret inspiration witty greed triumph resolute
  frightful nightmare shameful goodness energetic triumphant overwhelm sorrowful misfortune
  dissatisfaction dismay malice meditate astonishment adore tranquil tiresome awful
  romance terrify enchant insistent wretched idleness courageous obstinate disillusion
  misery sullen jealousy coward pathetic merciful mental cognitive emotion
  emotional anxiety irrational frustration obsession motivation passion desire belief
  judgement expectation preference struggle stress fear failure aggressive identity
  compassion sympathetic hostility optimistic sensitive regret loyal conscious individualism
  wisdom attachment cheerful incredible enthusiasm
  subconscious sentimental attentive exhaustion trust calm thoughtful bias
  desperate temptation rejection disapproval happiness dedication compassionate
  annoyance pleasurable obsessive aspiration tension discomfort courage sadness
  patience vanity outrageous uncertainty eager relaxation disappoint miserable
  cynical distraction curiosity arrogant instinct desperation sarcastic irritation
  anticipation tactful mood affection loneliness detachment kindness excitement
  appreciative solitude confident
  suspicion crush modest anger guilt loyalty
  disappointment wary gratitude sarcasm diligent
  alertness betrayal daydream humiliation fascination
  agony weary helpless impatient weep mutter
  skeptical anxious affectionate sympathy skeptic perfectionism delight pride distress
  curious morale resentment temperament aversion pessimistic esteem vulnerability
`.trim().split(/\s+/));
const futureWords = new Set(`
  digital technology technological robot artificial intelligent innovation electronic automate
  automatic software electricity communication automation signal monitor network sensor
  satellite program microprocessor electronics radar internet wireless solar aerospace
  battery module computer processor efficiency analog simulate transmit apparatus
  lens spectrum magnetic optical beam silicon mechanics charge compatible
  integrate interconnect interact reactor compression filter storage scan orbit
  laser astronomy engineering printer hydraulic supersonic portable calibration tensile
  subscript hydrocarbon atom data datum cosmos cosmic capacitor microwave
  dynamo modulate photoelectric ambient interface propulsion windmill kilowatt aviation
  ion video capacitance detector switch cable pneumatic barometer innovative
  equipment particle experiment research lunar studio piston terminal magnetism
  microscope kinetic
  laptop device infrastructure gadget nuclear electrical mechanical radiation
  navigation genetic gene universe vibration atomic appliance precision
  space screen recording animation
  algorithm broadband smartphone upload modem microphone
  database rocket hardware fiber antenna ultrasonic hybrid
  browser firewall cyborg hologram emitter laser hotspot dopamine
  genetics theoretical telecommunication molecule immersive robotic galaxy physicist biochemical
  computational amplifier hydroelectric spacecraft astronaut dataset planetary microchip
  turbine neuroscience simulation telemedicine biometric visualization
`.trim().split(/\s+/));

const packGroups = {
  spotlight: { title:"本期精选", keys:["mail","rail","voyage","meme","focus","mood","future"] },
  basic: { title:"基础系列", keys:["all","verb","noun","wild"] },
  subject: { title:"主题系列", keys:["campus","port","works","culture"] }
};
function isFrequent(card) {
  return card.rating.hits >= 5 && card.rating.months >= 3;
}
function inVoyage(card) {
  return card.id > 4000 && card.id <= 5000;
}
function inRail(card) {
  return card.id > 5000 && card.id <= 6000;
}
function inMail(card) {return card.id > 6000 && card.id <= 6800;}
const spotlightPacks = {
  mail: {name:"灯塔邮局",short:"新词",cover:"pack-mail",byCount:true,
    description:"第 6001 至 6800 词，含参考词表补录和阅读常用词。每个词起始机会相同。",
    preview:[6042,6093,6476],includes:inMail},
  rail: { name:"星轨列车", short:"新词", cover:"pack-rail",
    description:"收录第 5001 至 6000 词。每个词的初始机会相同，练习页可单独选择本包。",
    byCount:true, preview:[5291,5455,5083], includes:inRail },
  voyage: { name:"阅读远航", short:"阅读", cover:"pack-voyage",
    description:"第 4001 至 5000 词。每个词起始机会相同，可在练习页选择同名范围。",
    byCount:true, preview:[4036,4553,4775], includes:inVoyage },
  meme: { name:"热梗放映厅", short:"趣味", cover:"pack-meme",
    description:"每抽必中梗图。遇到有梗图异画的词，直接获得异画。",
    includes: card => Boolean(card.meme || alternatePrints[card.id]?.meme),
    allows: (card, alt) => Boolean(alt ? alternatePrints[card.id]?.meme : card.meme) },
  focus: { name:"真题冲刺", short:"高频", cover:"pack-focus",
    description:"出现至少 5 次且覆盖至少 3 个考月。按各档词数分配概率，每个词起始机会相同。", byCount:true, includes:isFrequent },
  mood: { name:"情绪星球", short:"心理", cover:"pack-mood",
    description:"从尴尬到欣喜，用英语描述心情、性格和态度。",
    includes: card => moodWords.has(card.word.toLowerCase()) },
  future: { name:"未来信号", short:"科技", cover:"pack-future",
    description:"从电子元件到太空探索，积累科技类阅读词汇。",
    includes: card => futureWords.has(card.word.toLowerCase()) }
};
