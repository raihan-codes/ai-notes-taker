export type CaptureState = 'idle' | 'authorizing' | 'connecting' | 'waiting-for-consent' | 'active' | 'stopped' | 'error';
export type NoteKind = 'summary' | 'keyPoint' | 'decision' | 'actionItem' | 'question' | 'topic' | 'deadline';
export interface Participant { id: string; displayName: string; csrc?: number; updatedAt: number }
export interface TranscriptSegment { id: string; meetingId: string; speakerId?: string; speakerName: string; text: string; startedAt: number; endedAt: number }
export interface NoteEntity { id: string; meetingId: string; kind: NoteKind; text: string; status: 'active' | 'superseded' | 'done'; sourceSegmentIds: string[]; updatedAt: number; revisionOf?: string }
export interface Meeting { id: string; meetingCode: string; startedAt: number; endedAt?: number; state: CaptureState; title: string }
export type LocalEvent =
 | { type: 'meetingStatus'; meeting: Meeting }
 | { type: 'participantUpsert'; participant: Participant }
 | { type: 'transcriptSegment'; segment: TranscriptSegment }
 | { type: 'notesRevision'; notes: NoteEntity[] }
 | { type: 'captureError'; message: string; cause?: string };
export const eventId = () => crypto.randomUUID();
