import { describe, expect, it } from 'vitest';
import { mergeNotes } from './notes';

describe('mergeNotes', () => {
  it('supersedes an earlier decision instead of retaining two active decisions', () => {
    const first = mergeNotes('m1', [], [{ kind: 'decision', text: 'Ship Friday', sourceSegmentIds: ['s1'] }]);
    const revised = mergeNotes('m1', first, [{ kind: 'decision', text: 'Ship Monday', sourceSegmentIds: ['s2'], supersedes: first[0].id }]);
    expect(revised.filter(note => note.kind === 'decision' && note.status === 'active')).toHaveLength(1);
    expect(revised.find(note => note.status === 'active')?.text).toBe('Ship Monday');
    expect(revised.find(note => note.status === 'superseded')?.text).toBe('Ship Friday');
  });
});
