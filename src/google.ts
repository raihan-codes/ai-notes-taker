import { MeetMediaApiClientImpl } from 'meet-media-api-reference';
import { MeetConnectionState } from 'meet-media-api-enums';
type GoogleParticipant = any; type MeetStreamTrack = any;

const scopes = 'https://www.googleapis.com/auth/meetings.conference.media.audio.readonly https://www.googleapis.com/auth/meetings.space.read';
declare global { interface Window { google?: any } }
export async function requestGoogleToken(): Promise<string> {
  const clientId = import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID;
  if (!clientId || clientId.startsWith('replace-with')) throw new Error('Missing VITE_GOOGLE_OAUTH_CLIENT_ID. Configure a production OAuth web client first.');
  await new Promise<void>((resolve, reject) => {
    if (window.google?.accounts?.oauth2) return resolve(); const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => resolve(); s.onerror = () => reject(new Error('Could not load Google Identity Services.')); document.head.append(s);
  });
  return new Promise((resolve, reject) => { const client = window.google.accounts.oauth2.initTokenClient({ client_id: clientId, scope: scopes, callback: (r: any) => r.error ? reject(new Error(r.error_description || r.error)) : resolve(r.access_token) }); client.requestAccessToken({ prompt: 'consent' }); });
}
export function participantFromGoogle(p: GoogleParticipant) {
  const base = p.participant; const person = base.signedInUser ?? base.anonymousUser ?? base.phoneUser;
  return { id: base.participantKey ?? base.name ?? crypto.randomUUID(), displayName: person?.displayName ?? 'Unknown participant' };
}
export class OfficialMeetCapture {
  private client?: any;
  private stops: Array<() => void> = [];
  constructor(private options: { meetingCode: string; token: string; onState: (state: 'connecting'|'waiting-for-consent'|'active'|'stopped', reason?: string) => void; onParticipant: (p: ReturnType<typeof participantFromGoogle>) => void; onAudioTrack: (track: MediaStreamTrack, speaker: () => ReturnType<typeof participantFromGoogle> | undefined) => void; }) {}
  async connect() {
    const client = this.client = new MeetMediaApiClientImpl({ meetingSpaceId: this.options.meetingCode, numberOfVideoStreams: 0, enableAudioStreams: true, accessToken: this.options.token });
    this.stops.push(client.sessionStatus.subscribe((status: any) => {
      if (status.connectionState === MeetConnectionState.WAITING) this.options.onState('waiting-for-consent');
      if (status.connectionState === MeetConnectionState.JOINED) this.options.onState('active');
      if (status.connectionState === MeetConnectionState.DISCONNECTED) this.options.onState('stopped', String(status.disconnectReason ?? 'Disconnected by Google Meet'));
    }));
    this.stops.push(client.participants.subscribe((list: GoogleParticipant[]) => list.forEach((p: GoogleParticipant) => this.options.onParticipant(participantFromGoogle(p)))));
    const delivered = new Set<string>();
    this.stops.push(client.meetStreamTracks.subscribe((tracks: MeetStreamTrack[]) => tracks.filter(t => t.mediaStreamTrack.kind === 'audio').forEach(track => {
      if (delivered.has(track.mediaStreamTrack.id)) return; delivered.add(track.mediaStreamTrack.id);
      this.options.onAudioTrack(track.mediaStreamTrack, () => { const entry = track.mediaEntry.get(); const p = entry?.participant.get(); return p ? participantFromGoogle(p) : undefined; });
    })));
    this.options.onState('connecting'); await client.joinMeeting();
  }
  async stop() { this.stops.forEach(stop => stop()); this.stops = []; if (this.client) await this.client.leaveMeeting(); this.options.onState('stopped'); }
}
