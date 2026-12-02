import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesPath = new URL('../docs/FRONT_MATTER_RULES.md', import.meta.url);
const rules = fs.readFileSync(rulesPath, 'utf8');

test('front matter order replaces the standalone welcome image without renumbering journal pages', () => {
  assert.match(rules, /封面 → 扉页（作者署名）→ 前言（软软人设漫画与称呼设置）→ 简介 → 目录 → 01/);
  assert.match(rules, /删除原本作为封面后第一页的整页软软欢迎图/);
  assert.match(rules, /第一次实际启封的日期仍是正文第 `01` 页/);
  assert.match(rules, /不因姓名或昵称未填写而被拦住/);
});

test('author page keeps one editable formal text field and removes handwriting', () => {
  assert.match(rules, /运行图片与页面内容均不重复显示`扉页`或英文标题/);
  assert.match(rules, /姓名输入层按百分比坐标覆盖在底图横线上方/);
  assert.match(rules, /横线永久保留/);
  assert.match(rules, /取消手写签名功能/);
  assert.match(rules, /取消手写轨迹、签名画布、识别、描摹/);
});

test('author name and Ruanruan nickname remain independently editable', () => {
  assert.match(rules, /`authorName`/);
  assert.match(rules, /`ruanruanNickname`/);
  assert.match(rules, /两者可以完全不同/);
  assert.match(rules, /两项互不覆盖/);
  assert.match(rules, /昵称可以随时修改/);
});

test('the saved nickname closes the comic relationship instead of inventing an earlier form of address', () => {
  assert.match(rules, /宇宙辣么大，本云捡到的这个人，原来叫`?昵称`?/);
  assert.match(rules, /以后想换个叫法，再翻回来告诉本云/);
  assert.doesNotMatch(rules, /总算不是.*喂/s);
});

test('the app supplies the current nickname to DeepSeek on every reply request', () => {
  assert.match(rules, /不能依赖模型自己跨次记忆/);
  assert.match(rules, /每次请求软软生成回应时/);
  assert.match(rules, /`臭＋昵称`/);
  assert.match(rules, /昵称为`芽鸭`时/);
  assert.match(rules, /`臭芽鸭`/);
  assert.match(rules, /每次生成请求会临时携带当前昵称/);
});

test('the approved illustrated flyleaf keeps its first-person copy and fixed no-scroll ratio', () => {
  assert.match(rules, /`flyleaf-ownership-page-v1\.png`/);
  assert.match(rules, /固定约`0\.66:1`宽高比/);
  assert.match(rules, /陪我走过岁月，一天一天/);
  assert.match(rules, /待我写进书页，一页一页/);
  assert.match(rules, /也在好好生活づ♡ど，/);
  assert.match(rules, /不是余华。哈哈/);
  assert.match(rules, /是我最熟悉的老己，名字叫/);
  assert.match(rules, /不自动聚焦/);
  assert.match(rules, /本名或笔名都可以/);
  assert.match(rules, /软件介绍／使用漫画页：`简介`/);
  assert.match(rules, /软软人设漫画与称呼设置页：`前言`/);
  assert.match(rules, /`认领`是这一页发生的剧情动作/);
  assert.match(rules, /同一朵软软跨出画框/);
});

test('the first-meeting comic preserves reveal order, knowledge boundaries, and bubble ownership', () => {
  assert.match(rules, /第一格只出现比例正常、尚未翻开的《云边手账本》封面/);
  assert.match(rules, /软软在书真正翻开以前绝不出现/);
  assert.match(rules, /人类始终是画外音/);
  assert.match(rules, /尾巴绝不能指向软软/);
  assert.match(rules, /最后一格即使没有画出人类/);
  assert.match(rules, /漫画按八个连续镜头组织/);
  assert.match(rules, /这么小一朵，应该挺好养吧/);
  assert.match(rules, /本云也是第一次捡人，你别催/);
  assert.match(rules, /在宇宙辣么大的空间和辣么长的时间/);
  assert.match(rules, /主……主人/);
  assert.match(rules, /你怎么连括号里的话都看得见/);
  assert.match(rules, /本云以后叫你什么/);
  assert.match(rules, /只负责.*喜欢上软软/s);
  assert.match(rules, /不得恢复`你还会回我`、`今天学得有点卡`、用户主动请求反馈/);
});
