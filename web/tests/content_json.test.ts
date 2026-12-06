import { describe, expect, it } from 'vitest';
import { loadContentJson } from '../src/hub/content_json.ts';

describe('repository-relative content JSON loader', () => {
  it('loads JSON from the content/ root', () => {
    const quests = loadContentJson('content/quests.json');
    expect(quests).toBeTruthy();
    expect(typeof quests).toBe('object');
  });

  it('loads JSON from the fixtures/ root', () => {
    const fixture = loadContentJson('fixtures/slice3/s3_dri_buffer_scenario_seed11_120.json');
    expect(fixture.fixture_id).toBe('s3_dri_buffer_scenario_seed11_120');
    expect(fixture.scenario.seed).toBe(11);
    expect(fixture.scenario.ticks).toBe(120);
  });

  it.each([
    '../content/quests.json',
    'content/../fixtures/slice3/s3_dri_buffer_scenario_seed11_120.json',
    '/content/quests.json',
    'C:\\AI_LAB\\SteelX\\content\\quests.json',
    'docs/quests.json',
    'content\\quests.json',
  ])('rejects invalid repository path %s', (path) => {
    expect(() => loadContentJson(path)).toThrow();
  });
});
