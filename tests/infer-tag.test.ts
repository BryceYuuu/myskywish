import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inferTag } from '../src/lib/infer-tag';
import { TAGS } from '../src/lib/types';

test('正文关键词建议一个领域，内容类型不会混入领域', () => {
  const cases = [
    ['每个月整理报销票据，希望简单一点。', '工作'],
    ['想让学校的学生都能读到喜欢的书。', '教育'],
    ['想写一个开源软件，帮助大家编程。', '科技'],
    ['想把家乡的方言录下来。', '艺术'],
    ['希望以后能背包旅行，沿途露营。', '旅行'],
    ['让独居老人找到附近的社区活动。', '公益'],
    ['希望和家人一起做饭、在花园里种菜。', '生活'],
  ] as const;
  for (const [body, expected] of cases) { assert.equal(inferTag(body), expected); assert.ok(TAGS.includes(inferTag(body))); }
});

test('英文关键词不区分大小写，并使用词边界避免子串误判', () => {
  assert.equal(inferTag('A SCHOOL project for STUDENTS.'), '教育');
  assert.equal(inferTag('I want to build an open source APP.'), '科技');
  assert.equal(inferTag('More community service for elderly neighbors.'), '公益');
  assert.equal(inferTag('I feel happy about this opportunity.'), '其他');
});

test('空白默认生活、未知正文归其他，相同输入结果稳定', () => {
  assert.equal(inferTag('  \n '), '生活');
  assert.equal(inferTag('希望未来能有一点不一样。'), '其他');
  const body = '用软件帮助学校里的学生。';
  assert.equal(inferTag(body), '教育');
  assert.equal(inferTag(body), inferTag(body));
});
