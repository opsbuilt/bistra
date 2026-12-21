// Read-aloud with a voice installed on the device. Online voices are never used: they would send
// the text to another company. No suitable voice = no button.

const synth = typeof window === 'undefined' ? null : window.speechSynthesis;

const findVoice = (lang) => synth?.getVoices().find((voice) => voice.localService && voice.lang.toLowerCase().startsWith(lang)) ?? null;

/** Calls `ready` once when a device voice for the language exists. Some browsers load voices late. */
export function whenVoice(lang, ready) {
  if (!synth) return;
  if (findVoice(lang)) return void ready();
  const check = () => {
    if (!findVoice(lang)) return;
    synth.removeEventListener?.('voiceschanged', check);
    ready();
  };
  synth.addEventListener?.('voiceschanged', check);
}

export function speak(text, lang) {
  const voice = findVoice(lang);
  if (!voice) return;
  synth.cancel();
  const speech = new SpeechSynthesisUtterance(text);
  speech.voice = voice;
  speech.lang = voice.lang;
  speech.rate = 0.9;
  synth.speak(speech);
}

export const stopSpeaking = () => synth?.cancel();
