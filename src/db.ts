import { openDB, type DBSchema } from 'idb';
import type { Meeting, NoteEntity, Participant, TranscriptSegment } from './types';

interface NotesDB extends DBSchema {
  meetings: { key: string; value: Meeting; indexes: { 'by-start': number } };
  participants: { key: string; value: Participant & { meetingId: string }; indexes: { 'by-meeting': string } };
  segments: { key: string; value: TranscriptSegment; indexes: { 'by-meeting': string } };
  notes: { key: string; value: NoteEntity; indexes: { 'by-meeting': string } };
}
const db = openDB<NotesDB>('local-meet-notes-v1', 1, { upgrade(database) {
  const meetings = database.createObjectStore('meetings', { keyPath: 'id' }); meetings.createIndex('by-start', 'startedAt');
  const participants = database.createObjectStore('participants', { keyPath: 'id' }); participants.createIndex('by-meeting', 'meetingId');
  const segments = database.createObjectStore('segments', { keyPath: 'id' }); segments.createIndex('by-meeting', 'meetingId');
  const notes = database.createObjectStore('notes', { keyPath: 'id' }); notes.createIndex('by-meeting', 'meetingId');
}});
export async function saveMeeting(meeting: Meeting) { await (await db).put('meetings', meeting); }
export async function saveParticipant(meetingId: string, participant: Participant) { await (await db).put('participants', { ...participant, id: `${meetingId}:${participant.id}`, meetingId }); }
export async function saveSegment(segment: TranscriptSegment) { await (await db).put('segments', segment); }
export async function replaceNotes(meetingId: string, notes: NoteEntity[]) { const d = await db; const tx = d.transaction('notes', 'readwrite'); const old = await tx.store.index('by-meeting').getAllKeys(meetingId); await Promise.all([...old.map(id => tx.store.delete(id)), ...notes.map(note => tx.store.put(note))]); await tx.done; }
export async function history() { return (await db).getAllFromIndex('meetings', 'by-start'); }
export async function loadMeeting(id: string) { const d = await db; return { meeting: await d.get('meetings', id), segments: await d.getAllFromIndex('segments', 'by-meeting', id), notes: await d.getAllFromIndex('notes', 'by-meeting', id) }; }
export async function deleteMeeting(id: string) { const d = await db; const tx = d.transaction(['meetings', 'participants', 'segments', 'notes'], 'readwrite'); await tx.objectStore('meetings').delete(id); for (const store of ['participants', 'segments', 'notes'] as const) { const objectStore = tx.objectStore(store); const keys = await objectStore.index('by-meeting').getAllKeys(id); await Promise.all(keys.map(key => objectStore.delete(key))); } await tx.done; }
export async function eraseAll() { await (await db).clear('meetings'); await (await db).clear('participants'); await (await db).clear('segments'); await (await db).clear('notes'); }
