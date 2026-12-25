# V18 高频词发音记录

基线为 shadowMe03/cet6-word-loot 的 536b9a01e849a55531f097eac48aec291f5d14fd。选词和许可明细见 [voice-100.json](voice-100.json)，学生可在[发音来源](../dist/audio-credits.html)查看每条真人录音的原作与许可。

## 选择范围

从 referenceIds 的 2,078 个 CET6_2 词头中筛选 isFrequent 为真的词头，即出现至少 5 次且覆盖至少 3 个考月。按 hits 降序、months 降序、词卡 ID 升序取前 100。最高为 question，443 次。第 100 个为 count，10 次、7 个考月。V18 使用 2020 至 2025 年 35 套六级真题的第三方样本。次数包含题干等文本，并按词头统计，不能推断特定词性考查次数。来源见[分级说明](../dist/grading.html)。

| 指标 | 基线 | 本批 |
| --- | ---: | ---: |
| 100 词美式真人 | 7 | 87 |
| 100 词英式真人 | 4 | 45 |
| 100 词至少一种真人 | 11 | 99 |
| 100 词双口音真人 | 0 | 33 |
| 全站美式真人 | 115 | 195 |
| 全站英式真人 | 12 | 53 |

## 声音与署名

- 每个词的 us 和 gb 各有一个状态。new 代表新增的 121 条录音，existing 代表保留的 11 条原录音。hold 表示 11 条候选暂不采用，tts 表示本轮未匹配到合适候选的 57 个位置。两者仍播放原合成音。radical 只有澳式候选，两个位置均保留合成音。
- 按卡片词性、例句及异画词性匹配发音。subject、perfect 取动词读音，number 排除 numb 的比较级，detail 取名词读法。implement 的美式候选列于名词读音下，只补英式动词。video 的美式候选被标为 ESL。英式 bank、ear 在自动听写中出现歧义。另七条英式候选仅能核实说话人的其他样本，未用说话人身份直接推断口音。
- 录音来自 Wikimedia Commons。用文件说明、分类或英语维基词典逐词音频标注判断地区。保留 US、California、Southern England 等原始地区标签，GA 指通用美音，RP 指英式标准发音，SSB 指标准南部英音。来源包含地区变体。自动听写不验证口音，本批未逐条人工听审。
- 作者取原作作者栏或说明中明确标注的录音者。question、choice 说明均署名 Dvortygirl。英式 answer 的原作者栏推定为 Chris Melville，上传者同名，页面标为公有领域。原有 program、mirror 保留原页的推定署名。涉及多重许可时按逐条列出的许可使用。来源页和许可链接均保留。原作授权只适用于对应录音。
- sourceSha1 为 Commons 的原始文件指纹。新增文件先比对原件，再用 FFmpeg 调整增益、转 24 kHz 单声道 MP3（64 kbps），尾部补 40 毫秒静音。sha256 对应发布的新增 MP3。增益取目标峰值 −2 dBFS、目标全段 RMS −20 dBFS 所需增益及 +15 dB 三者中最小值。未改变语速或音高。

## 播放与回退

新增音频位于 dist/assets/audio/{us,gb}/ID-human.mp3。只在普通单词播放时优先尝试，加载或解码失败后回到同一口音的 ID-word.mp3，最多一次。重新点击会再试真人录音。切换口音、切换卡片或停止后，旧请求不会重启。浏览器阻止播放时保留重试提示。例句、扩展例句、特殊异读和既有录音沿用 V18 路径。原有的 127 条真人录音已占用 ID-word.mp3，没有独立的 V18 合成备份。

## 本地检查

在仓库根目录运行 `node build.mjs --check` 和 `node --test tests/*.mjs`。测试覆盖排序、候选状态与索引、发布文件哈希、署名、回退、停止、重复错误、异读与例句。按词条复查可打开 `?word=subject#album`、`?word=perfect#album` 和 `?word=implement#album`。
