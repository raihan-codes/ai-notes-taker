import type { NoteEntity, NoteKind, TranscriptSegment } from './types';
export type ProposedNote = Pick<NoteEntity, 'kind' | 'text' | 'sourceSegmentIds'> & { supersedes?: string };
const kinds: NoteKind[] = ['summary','keyPoint','decision','actionItem','question','topic','deadline'];
export function mergeNotes(meetingId: string, current: NoteEntity[], proposals: ProposedNote[]): NoteEntity[] {
  const now = Date.now(); const output = current.map(n => ({ ...n }));
  for (const p of proposals) {
    if (!kinds.includes(p.kind) || !p.text.trim()) continue;
    const old = p.supersedes ? output.find(n => n.id === p.supersedes && n.kind === p.kind) : undefined;
    if (old) { old.status = 'superseded'; old.updatedAt = now; output.push({ id: crypto.randomUUID(), meetingId, kind: p.kind, text: p.text.trim(), status: 'active', sourceSegmentIds: p.sourceSegmentIds, updatedAt: now, revisionOf: old.id }); continue; }
    const duplicate = output.find(n => n.kind === p.kind && n.status === 'active' && n.text.toLowerCase() === p.text.trim().toLowerCase());
    if (duplicate) { duplicate.sourceSegmentIds = [...new Set([...duplicate.sourceSegmentIds, ...p.sourceSegmentIds])]; duplicate.updatedAt = now; }
    else output.push({ id: crypto.randomUUID(), meetingId, kind: p.kind, text: p.text.trim(), status: 'active', sourceSegmentIds: p.sourceSegmentIds, updatedAt: now });
  }
  return output;
}
export function noteContext(notes: NoteEntity[], segments: TranscriptSegment[]) { return JSON.stringify({ activeNotes: notes.filter(n => n.status === 'active').map(n => ({ id:n.id, kind:n.kind, text:n.text })), newTranscript: segments.map(s => ({ id:s.id, speaker:s.speakerName, text:s.text })) }); }
