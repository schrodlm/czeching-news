import { expect, test } from 'vitest';
import { ART } from './art';
// The drawings as the draft's art.py printed them (`python3 art.py json`), the approved look.
import draft from './art.fixture.json';

test.each([
  ['signal', 'signal'],
  ['signalFoot', 'signal_foot'],
  ['wave', 'wave'],
  ['map', 'map'],
  ['mast', 'mast'],
] as const)('%s matches the approved draft', (ours, theirs) => {
  expect(ART[ours]).toEqual(draft[theirs]);
});
