import { TAGS } from './types';

export type IdeaTag = (typeof TAGS)[number];

// A small, inspectable keyword classifier. No network call or model is involved.
// More specific domains precede everyday life when scores tie.
const rules: { tag: IdeaTag; patterns: RegExp[] }[] = [
  { tag: '公益', patterns: [/公益|志愿|慈善|捐赠|互助|无障碍|独居老人|流浪动物|社区活动|环保/iu, /\b(volunteer\w*|charity|nonprofit|accessibility|elderly|donat\w*|community service)\b/iu] },
  { tag: '教育', patterns: [/教育|学校|学生|老师|教师|课堂|课程|教学|学习|读书|阅读|识字/iu, /\b(educat\w*|school\w*|student\w*|teach\w*|classroom\w*|learn\w*|literacy)\b/iu] },
  { tag: '科技', patterns: [/科技|编程|代码|软件|机器人|人工智能|开源|算法|传感器|数据库/iu, /\b(tech\w*|app|apps|software|coding|code|robot\w*|AI|open source|database\w*)\b/iu] },
  { tag: '艺术', patterns: [/艺术|绘画|画画|音乐|摄影|舞蹈|戏剧|电影|手工艺|创作|方言|文化/iu, /\b(art|arts|paint\w*|music\w*|photograph\w*|dance|dancing|cinema|craft\w*|dialect\w*)\b/iu] },
  { tag: '旅行', patterns: [/旅行|旅游|徒步|露营|远行|背包|旅途|景点|自驾/iu, /\b(travel\w*|trip|trips|hiking|hike|camping|backpack\w*|tourism)\b/iu] },
  { tag: '工作', patterns: [/工作|职场|报销|票据|发票|求职|招聘|面试|办公|会议|加班|职业/iu, /\b(work|workplace|career\w*|invoice\w*|expense\w*|office|meeting\w*|job|jobs|recruit\w*)\b/iu] },
  { tag: '生活', patterns: [/生活|家人|家庭|朋友|邻居|做饭|吃饭|睡眠|睡觉|宠物|花园|种菜|家务|健康|运动/iu, /\b(life|family|friend\w*|neighbor\w*|cook\w*|sleep\w*|pet|pets|garden\w*|health\w*)\b/iu] },
];

export function inferTag(body: string): IdeaTag {
  const text = body.trim();
  if (!text) return '生活';
  let best: IdeaTag = '其他'; let bestScore = 0;
  for (const rule of rules) {
    const score = rule.patterns.reduce((total, pattern) => total + Number(pattern.test(text)), 0);
    if (score > bestScore) { best = rule.tag; bestScore = score; }
  }
  return best;
}
