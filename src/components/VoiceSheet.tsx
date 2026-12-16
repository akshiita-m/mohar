"use client";

import { FileAudio, Mic, Play, Send, Square, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/types";
import { Badge, Button, Disclaimer, inputCls, Modal } from "./ui";

const DEMO_NOTES: { lang: Lang; seconds: number; text: string; label: string }[] = [
  { lang: "hi", seconds: 5, label: "Selling another product", text: "Main nimbu ka achaar bhi banati hoon, woh bhi bech sakti hoon?" },
  { lang: "hi", seconds: 4, label: "Asking about profit", text: "Mera ek jar pe kitna munafa hota hai?" },
  { lang: "mr", seconds: 5, label: "Marathi: FSSAI question", text: "FSSAI नोंदणी म्हणजे काय? मला लागेल का?" },
  { lang: "en", seconds: 4, label: "English: where to start", text: "Which path should I start with?" },
];

const SPEECH_LANG: Record<Lang, string> = { hi: "hi-IN", en: "en-IN", mr: "mr-IN" };

/* minimal typing for the Web Speech API */
type SR = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function getSR(): (new () => SR) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function VoiceSheet({ open, onClose, lang, onSend }: { open: boolean; onClose: () => void; lang: Lang; onSend: (text: string, seconds: number, simulated: boolean) => void }) {
  const [supported, setSupported] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [simulated, setSimulated] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [playing, setPlaying] = useState<number | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<SR | null>(null);
  const started = useRef(0);

  useEffect(() => setSupported(!!getSR()), []);
  useEffect(() => {
    if (!open) {
      rec.current?.stop();
      setRecording(false);
      setTranscript("");
      setPlaying(null);
      setError(null);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const startRec = () => {
    const C = getSR();
    if (!C) return;
    setError(null);
    setTranscript("");
    const r = new C();
    r.lang = SPEECH_LANG[lang];
    r.interimResults = true;
    r.continuous = true;
    r.onresult = (e) => {
      let t = "";
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      setTranscript(t);
    };
    r.onerror = (e) => {
      setError(e.error === "not-allowed" ? "Microphone permission was denied. You can use a demo voice note instead." : `Speech recognition stopped (${e.error}).`);
      setRecording(false);
    };
    r.onend = () => {
      setRecording(false);
      setSeconds(Math.max(1, Math.round((Date.now() - started.current) / 1000)));
    };
    rec.current = r;
    started.current = Date.now();
    setSimulated(false);
    setRecording(true);
    try {
      r.start();
    } catch {
      setRecording(false);
      setError("Could not start the microphone in this browser.");
    }
  };

  const playDemo = (i: number) => {
    setPlaying(i);
    setTranscript("");
    setSimulated(true);
    setSeconds(DEMO_NOTES[i].seconds);
    const words = DEMO_NOTES[i].text.split(" ");
    words.forEach((_, k) => setTimeout(() => setTranscript(words.slice(0, k + 1).join(" ")), 180 * (k + 1)));
    setTimeout(() => setPlaying(null), 180 * (words.length + 1));
  };

  const onUpload = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("audio/")) {
      setError("Please choose an audio file.");
      return;
    }
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(URL.createObjectURL(f));
    setSimulated(true);
    setSeconds(5);
    setError(null);
  };

  return (
    <Modal open={open} onClose={onClose} title="Voice note">
      <div className="space-y-5">
        {/* live mic */}
        <div className="rounded-2xl bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="font-semibold">Record with your microphone</div>
            {supported ? <Badge tone="green">Browser speech-to-text</Badge> : <Badge>Not supported here</Badge>}
          </div>
          {supported ? (
            <div className="flex items-center gap-4">
              <button
                onClick={recording ? () => rec.current?.stop() : startRec}
                aria-label={recording ? "Stop recording" : "Start recording"}
                className={`grid h-16 w-16 shrink-0 place-items-center rounded-full text-white shadow-lg transition ${recording ? "bg-red" : "bg-green"}`}
              >
                {recording ? <Square size={22} fill="white" /> : <Mic size={26} />}
              </button>
              <div className="flex h-10 flex-1 items-center gap-[3px]">
                {Array.from({ length: 28 }).map((_, i) => (
                  <span key={i} className={`w-[3px] rounded-full ${recording ? "wave-bar bg-red/70" : "bg-sand"}`} style={{ height: 8 + ((i * 7) % 26), animationDelay: `${(i % 7) * 0.08}s` }} />
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-brown-soft">This browser has no built-in speech recognition (try Chrome). Use a demo voice note or upload audio below.</p>
          )}
          <p className="mt-3 text-xs text-brown-soft">Uses your browser&apos;s speech recognition ({SPEECH_LANG[lang]}). In production Mohar would use Sarvam AI or Bhashini for 22 Indian languages.</p>
        </div>

        {/* demo notes */}
        <div>
          <div className="mb-2 flex items-center gap-2">
            <div className="font-semibold">Demo voice notes</div>
            <Badge tone="gold">Simulated</Badge>
          </div>
          <div className="grid gap-2">
            {DEMO_NOTES.map((n, i) => (
              <button key={i} onClick={() => playDemo(i)} className="flex items-center gap-3 rounded-2xl border border-sand bg-white p-3 text-left hover:border-green">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-green-soft text-green">
                  {playing === i ? <span className="flex h-4 items-center gap-[2px]">{[0, 1, 2].map((k) => <span key={k} className="wave-bar h-4 w-[3px] rounded bg-green" style={{ animationDelay: `${k * 0.15}s` }} />)}</span> : <Play size={16} fill="currentColor" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{n.label}</span>
                  <span className="block truncate text-xs text-brown-soft">0:0{n.seconds} · {n.lang === "hi" ? "Hinglish" : n.lang === "mr" ? "Marathi" : "English"}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* upload */}
        <div className="rounded-2xl bg-white p-4">
          <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
            <Upload size={18} className="text-red" /> Upload an audio file
            <input type="file" accept="audio/*" className="hidden" onChange={(e) => onUpload(e.target.files?.[0])} />
          </label>
          {audioUrl && (
            <div className="mt-3 space-y-2">
              <audio controls src={audioUrl} className="w-full" />
              <Disclaimer>
                <FileAudio size={14} className="mr-1 inline" /> Transcription of uploaded audio is not connected in this prototype. Type what the note says below, then send.
              </Disclaimer>
            </div>
          )}
        </div>

        {error && <Disclaimer tone="red">{error}</Disclaimer>}

        {/* transcript */}
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
            Transcript {transcript && <Badge tone={simulated ? "gold" : "green"}>{simulated ? "simulated" : "from your voice"}</Badge>}
          </div>
          <textarea
            className={`${inputCls} min-h-[80px]`}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="The transcription appears here. You can correct it before sending."
          />
        </div>
        <Button
          variant="green"
          className="w-full"
          disabled={!transcript.trim() || recording}
          onClick={() => {
            onSend(transcript.trim(), seconds || 3, simulated);
            onClose();
          }}
        >
          <Send size={18} /> Send voice note
        </Button>
      </div>
    </Modal>
  );
}
