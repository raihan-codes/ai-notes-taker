/// <reference lib="webworker" />
import { pipeline, env } from '@huggingface/transformers';
import type { ProposedNote } from '../notes';
env.allowLocalModels = false;
let transcriber: any; let writer: any;
type In = { type:'transcribe'; id:string; audio:Float32Array } | { type:'notes'; id:string; context:string };
self.onmessage = async ({data}: MessageEvent<In>) => {
  try {
    if (data.type === 'transcribe') {
      transcriber ??= await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en');
      const result = await transcriber(data.audio, { language: 'english', task: 'transcribe', chunk_length_s: 12, stride_length_s: 2 });
      self.postMessage({ type:'transcribed', id:data.id, text:String(result.text ?? '').trim() });
    } else {
      writer ??= await pipeline('text2text-generation', 'Xenova/flan-t5-small');
      const prompt = `Extract meeting notes from this JSON. Return only JSON array. Each object needs kind (summary|keyPoint|decision|actionItem|question|topic|deadline), text, sourceSegmentIds, optional supersedes (existing ID only). When a new decision replaces an old decision, use supersedes. Do not invent facts. INPUT: ${data.context}`;
      const result = await writer(prompt, { max_new_tokens: 384 }); const raw = String(result?.[0]?.generated_text ?? result?.generated_text ?? '');
      const block = raw.match(/\[[\s\S]*\]/)?.[0]; if (!block) throw new Error('Local notes model returned no structured output.');
      self.postMessage({ type:'noted', id:data.id, proposals: JSON.parse(block) as ProposedNote[] });
    }
  } catch (error) { self.postMessage({ type:'error', id:data.id, message: error instanceof Error ? error.message : String(error) }); }
};
