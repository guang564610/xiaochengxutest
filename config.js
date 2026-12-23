// 云开发环境 ID：在微信开发者工具「云开发」控制台查看，例如 cloud1-xxxxxxxx
// 留空则使用小程序默认的云开发环境
const ENV_ID = 'wxopen-d1g7q0fc3bf3cfe74'

// 小程序成长计划赠送 Token 可抵扣的文本模型
const TEXT_MODELS = [
  { value: 'deepseek-v4.1-flash', label: 'DeepSeek V4.1 Flash' },
  { value: 'hy4-flash', label: '混元 HY4 Flash' },
  { value: 'hy4', label: '混元 HY4' },
  { value: 'deepseek-v4.1-flash-1017', label: 'DeepSeek V4.1 Flash 1017' },
]

// 生图模型配置（hy-image-v3.5-preview，消耗成长计划生图额度）
const IMAGE_MODEL = {
  name: 'hy-image-v3.5-preview',
  path: 'cloudbase/wand/hunyuan-image/v35-generation',
  extractPath: 'choices.0.delta.image',
}

// 常用生成尺寸（宽高均需在 256~8192 之间，面积不超过 4096x4096）
const IMAGE_SIZES = [
  { label: '1:1 方图', value: '1024x1024' },
  { label: '3:4 竖图', value: '1024x1365' },
  { label: '4:3 横图', value: '1365x1024' },
  { label: '2K 方图', value: '2048x2048' },
]

const TEXT_QUICK_PROMPTS = [
  { label: '小红书文案', prompt: '帮我写一段介绍云开发的小红书文案，语气活泼，分点清晰' },
  { label: '解释概念', prompt: '用三句话向小学生解释什么是人工智能' },
  { label: '写一首诗', prompt: '写一首关于星空和远方的现代诗' },
  { label: '写周报', prompt: '帮我写一份本周工作周报，内容围绕小程序开发' },
]

const IMAGE_QUICK_PROMPTS = [
  { label: '窗台橘猫', prompt: '一只胖胖的橘猫，坐在阳光下的木质窗台上打盹，水彩插画风格，柔和暖色调' },
  { label: '赛博夜景', prompt: '未来感城市夜景，霓虹灯光倒映在湿润的街道上，赛博朋克风格，电影感构图' },
  { label: '咖啡时光', prompt: '一杯冒着热气的拿铁咖啡放在木桌上，旁边有一本翻开的书，写实摄影风格，温暖阳光' },
  { label: '水墨山水', prompt: '中国风山水画，云雾缭绕的高山与瀑布，水墨风格，留白构图' },
]

module.exports = {
  ENV_ID,
  TEXT_MODELS,
  IMAGE_MODEL,
  IMAGE_SIZES,
  TEXT_QUICK_PROMPTS,
  IMAGE_QUICK_PROMPTS,
}
