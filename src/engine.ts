import { consumeAudioTrack } from './audio';
import { OfficialMeetCapture, requestGoogleToken } from './google';
import { mergeNotes, noteContext, type ProposedNote } from './notes';
import { replaceNotes, saveMeeting, saveParticipant, saveSegment } from './db';
import { eventId, type CaptureState, type LocalEvent, type Meeting, type NoteEntity, type Participant, type TranscriptSegment } from './types';

export class MeetingEngine extends EventTarget {
  private meeting?: Meeting; private capture?: OfficialMeetCapture; private worker = new Worker(new URL('./workers/ai.worker.ts', import.meta.url), { type: 'module' }); private notes: NoteEntity[] = []; private recent: TranscriptSegment[] = []; private pendingSpeakers = new Map<string, () => Participant | undefined>();
  constructor() { super(); this.worker.onmessage = ({data}) => this.handleWorker(data); }
  private emit(event: LocalEvent) { this.dispatchEvent(new CustomEvent<LocalEvent>('local-event', { detail: event })); }
  async start(meetingCode: string) {
    if (!window.isSecureContext) throw new Error('Live Meet capture requires a deployed HTTPS origin.');
    if (!(window as any).MediaStreamTrackProcessor) throw new Error('Use current Chrome: this browser cannot safely read official Media API audio tracks.');
    const token = await requestGoogleToken(); const meeting: Meeting = { id:eventId(), meetingCode, title:`Meet ${meetingCode}`, startedAt:Date.now(), state:'authorizing' }; this.meeting = meeting; await saveMeeting(meeting); this.emit({type:'meetingStatus', meeting});
    this.capture = new OfficialMeetCapture({ meetingCode, token,
      onState: (state, reason) => void this.setState(state, reason),
      onParticipant: raw => { if (!this.meeting) return; const p: Participant = {...raw, updatedAt:Date.now()}; void saveParticipant(this.meeting.id,p); this.emit({type:'participantUpsert',participant:p}); },
      onAudioTrack: (track, speaker) => { this.pendingSpeakers.set(track.id, () => { const p = speaker(); return p ? { ...p, updatedAt: Date.now() } : undefined; }); void consumeAudioTrack(track, chunk => this.worker.postMessage({type:'transcribe',id:track.id,audio:chunk}, [chunk.buffer]), () => this.meeting?.state === 'active').catch(error => this.emit({type:'captureError',message:'Audio processing stopped.',cause:String(error)})); }
    });
    try { await this.capture.connect(); } catch (error) { await this.setState('error', error instanceof Error ? error.message : String(error)); throw error; }
  }
  async stop() { await this.capture?.stop(); if (this.meeting) { this.meeting.endedAt = Date.now(); await saveMeeting(this.meeting); } }
  private async setState(state: CaptureState, reason?: string) { if (!this.meeting) return; this.meeting = {...this.meeting,state}; await saveMeeting(this.meeting); this.emit({type:'meetingStatus',meeting:this.meeting}); if (reason) this.emit({type:'captureError',message:state === 'stopped' ? 'Meet capture ended.' : 'Google Meet did not grant capture access.',cause:reason}); }
  private async handleWorker(data: any) { if (!this.meeting) return; if (data.type === 'error') return this.emit({type:'captureError',message:'Local AI processing failed; no content was generated.',cause:data.message}); if (data.type === 'transcribed' && data.text) { const who = this.pendingSpeakers.get(data.id)?.(); const segment: TranscriptSegment = {id:eventId(),meetingId:this.meeting.id,speakerId:who?.id,speakerName:who?.displayName ?? 'Unidentified speaker',text:data.text,startedAt:Date.now()-12000,endedAt:Date.now()}; this.recent.push(segment); await saveSegment(segment); this.emit({type:'transcriptSegment',segment}); if (this.recent.length >= 2) { this.worker.postMessage({type:'notes',id:eventId(),context:noteContext(this.notes,this.recent.splice(0))}); } }
    if (data.type === 'noted') { this.notes = mergeNotes(this.meeting.id,this.notes,data.proposals as ProposedNote[]); await replaceNotes(this.meeting.id,this.notes); this.emit({type:'notesRevision',notes:this.notes}); }
  }
}
