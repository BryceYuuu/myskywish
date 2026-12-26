import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DistrictModel} from '../src/components/city3d/landmarks/district-kit';
import {loadStudy} from '../src/components/city3d/landmarks/study-loader';
import {prepareDistrict} from '../src/components/city3d/landmarks/districts';

test('Jinan can load without Edinburgh, unrelated districts or the offline catalogue', async () => {
  const [district, sculpt] = await prepareDistrict('cn-jinan');
  assert.equal(typeof district?.default, 'function');
  assert.equal(typeof sculpt?.default, 'function');
  const loaded = Object.keys(require.cache).map(path => path.replaceAll('\\', '/'));
  assert.ok(loaded.some(path => path.endsWith('/landmarks/waterfront.ts')));
  for (const file of ['balmoral', 'princes-street', 'new-streets', 'studies', 'world-centres']) {
    assert.ok(!loaded.some(path => path.endsWith('/landmarks/' + file + '.ts')), file);
  }
});

test('lazy models keep every audited street, refinement and secondary landmark', async () => {
  const {studies, secondaryStudies} = await import('../src/components/city3d/landmarks/studies');
  const {princesStreet, balmoralFinish} = await import('../src/components/city3d/landmarks/edinburgh');
  for (const [id, build] of Object.entries(studies)) {
    const study = await loadStudy(id);
    assert.equal(study.second, secondaryStudies[id], id);
    assert.equal(study.surrounds, id === 'gb-edinburgh' ? princesStreet : undefined, id);
    assert.equal(study.finish, id === 'gb-edinburgh' ? balmoralFinish : undefined, id);
    // A refinement wraps the base model in a new function. Compare the
    // resulting buffers in that case, not the identity of the wrapper.
    if (build !== study.build) {
      const actual = new DistrictModel(), expected = new DistrictModel();
      build(expected);
      study.build(actual);
      assert.deepEqual(actual, expected, id);
    }
  }
});
