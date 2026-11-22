import { useState, useEffect, useRef, useCallback } from 'react';

export function useVoice(language = 'en', onTranscript?: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [supported, setSupported] = useState(true);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;

      // Map language code
      let langCode = 'en-US';
      if (language === 'uz_latn' || language === 'uz_cyrl') {
        langCode = 'uz-UZ';
      } else if (language === 'ru') {
        langCode = 'ru-RU';
      }
      recognition.lang = langCode;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);

      recognition.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);
        if (event.results[0].isFinal && onTranscript) {
          onTranscript(currentTranscript);
        }
      };

      recognition.onerror = (e: any) => {
        console.warn('Speech recognition warning:', e);
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } catch (e) {
      setSupported(false);
    }
  }, [language, onTranscript]);

  const startListening = useCallback(() => {
    if (recognitionRef.current && !isListening) {
      try {
        setTranscript('');
        recognitionRef.current.start();
      } catch (e) {
        console.warn('Error starting speech recognition:', e);
      }
    }
  }, [isListening]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.warn('Error stopping speech recognition:', e);
      }
    }
  }, [isListening]);

  const speak = useCallback(
    (text: string, rate = 1.0, pitch = 1.0) => {
      if (!('speechSynthesis' in window)) return;

      window.speechSynthesis.cancel();
      // Clean markdown tags for clear speech
      const cleanText = text.replace(/[*_#`~\[\]]/g, '').replace(/https?:\/\/\S+/g, '');

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = rate;
      utterance.pitch = pitch;

      // Select matching voice
      const voices = window.speechSynthesis.getVoices();
      if (language.startsWith('uz')) {
        const uzVoice = voices.find((v) => v.lang.includes('uz') || v.lang.includes('tr'));
        if (uzVoice) utterance.voice = uzVoice;
      } else if (language === 'ru') {
        const ruVoice = voices.find((v) => v.lang.includes('ru'));
        if (ruVoice) utterance.voice = ruVoice;
      } else {
        const enVoice = voices.find((v) => v.lang.includes('en') && v.name.includes('Google') || v.lang.includes('en-US'));
        if (enVoice) utterance.voice = enVoice;
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [language]
  );

  const stopSpeaking = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  return {
    isListening,
    isSpeaking,
    transcript,
    supported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
