import { cropCodesOf, parseClassMapping } from './class-mapping';

describe('parseClassMapping', () => {
  it('reads source and classes', () => {
    const mapping = parseClassMapping(JSON.stringify({
      source: 'plantvillage', classes: { Corn_healthy: { diagnosisCode: 'healthy_plant', cropCode: 'maize' } },
    }), 'm.json');

    expect(mapping.classes.Corn_healthy).toEqual({ diagnosisCode: 'healthy_plant', cropCode: 'maize' });
  });

  it('rejects a mapping without source', () => {
    expect(() => parseClassMapping('{"classes":{}}', 'm.json')).toThrow('"source"');
  });

  it('rejects a class without a crop code', () => {
    expect(() => parseClassMapping('{"source":"x","classes":{"A":{"diagnosisCode":"rust"}}}', 'm.json')).toThrow('class "A"');
  });

  it('accepts a class shared by several crops', () => {
    const mapping = parseClassMapping(JSON.stringify({
      source: 'gbif', classes: { Helicoverpa: { diagnosisCode: 'cotton_bollworm', cropCode: ['maize', 'soybean'] } },
    }), 'm.json');

    expect(cropCodesOf(mapping.classes.Helicoverpa)).toEqual(['maize', 'soybean']);
  });

  it('rejects an empty crop list', () => {
    expect(() => parseClassMapping('{"source":"x","classes":{"A":{"diagnosisCode":"rust","cropCode":[]}}}', 'm.json')).toThrow('class "A"');
  });
});
