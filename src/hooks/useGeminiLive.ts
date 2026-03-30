import { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage, Type, FunctionDeclaration } from "@google/genai";
import { floatToPcm16, pcm16ToFloat } from '../lib/audio-utils';

const MODEL = "gemini-3.1-flash-live-preview";

export interface AutomationLog {
  id: string;
  action: string;
  details: string;
  timestamp: Date;
}

export function useGeminiLive() {
  const [isConnected, setIsConnected] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<AutomationLog[]>([]);
  const [webhookUrls, setWebhookUrls] = useState<string[]>(() => {
    const saved = localStorage.getItem('aura_webhook_urls');
    return saved ? JSON.parse(saved) : [];
  });
  const [customApiKey, setCustomApiKey] = useState<string>(localStorage.getItem('aura_api_key') || '');
  
  const addLog = useCallback((action: string, details: string) => {
    setLogs(prev => [{
      id: Math.random().toString(36).substr(2, 9),
      action,
      details,
      timestamp: new Date()
    }, ...prev].slice(0, 10));
  }, []);

  const addWebhook = useCallback((url: string) => {
    if (!url) return;
    const cleanUrl = url.trim();
    setWebhookUrls(prev => {
      if (prev.includes(cleanUrl)) return prev;
      const next = [...prev, cleanUrl];
      localStorage.setItem('aura_webhook_urls', JSON.stringify(next));
      return next;
    });
    addLog("System", "Webhook added");
  }, [addLog]);

  const removeWebhook = useCallback((url: string) => {
    setWebhookUrls(prev => {
      const next = prev.filter(u => u !== url);
      localStorage.setItem('aura_webhook_urls', JSON.stringify(next));
      return next;
    });
    addLog("System", "Webhook removed");
  }, [addLog]);

  const saveApiKey = useCallback((key: string) => {
    if (!key) return;
    const cleanKey = key.trim();
    setCustomApiKey(cleanKey);
    localStorage.setItem('aura_api_key', cleanKey);
    addLog("System", "API Key saved successfully");
  }, [addLog]);

  const aiRef = useRef<any>(null);

  useEffect(() => {
    localStorage.setItem('aura_api_key', customApiKey);
  }, [customApiKey]);

  const testWebhook = useCallback(async (url: string) => {
    if (!url) return false;
    addLog("Test", `Sending test signal to ${url.split('/').pop() || 'phone'}...`);
    try {
      await fetch(url + (url.includes('?') ? '&' : '?') + "action=test&target=AuraOS", { 
        method: 'GET',
        mode: 'no-cors',
        cache: 'no-cache'
      });
      addLog("Success", "Test signal sent successfully!");
      return true;
    } catch (err) {
      addLog("Error", "Test failed. Check your URL.");
      return false;
    }
  }, [addLog]);

  const triggerWebhook = useCallback(async (action: string, data: any) => {
    if (webhookUrls.length === 0) return;
    
    addLog("External", `Broadcasting signal: ${action}...`);

    const promises = webhookUrls.map(async (url) => {
      const cleanUrl = url.trim();
      try {
        const params = new URLSearchParams({
          action,
          target: data.target || '',
          value: data.value || '',
          recipient: data.to || '',
          message: data.body || ''
        }).toString();

        const finalUrl = cleanUrl.includes('?') ? `${cleanUrl}&${params}` : `${cleanUrl}?${params}`;

        await fetch(finalUrl, {
          method: 'GET',
          mode: 'no-cors',
          cache: 'no-cache'
        });
      } catch (err) {
        console.error(`Failed to reach webhook: ${url}`, err);
      }
    });

    await Promise.all(promises);
    addLog("External", `Signal ${action} sent to ${webhookUrls.length} device(s)`);
  }, [webhookUrls, addLog]);

  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const audioQueueRef = useRef<Float32Array[]>([]);
  const isPlayingRef = useRef(false);

  const automationTools: FunctionDeclaration[] = [
    {
      name: "flashlight_control",
      description: "Turn the phone's flashlight ON or OFF",
      parameters: {
        type: Type.OBJECT,
        properties: {
          status: { 
            type: Type.STRING, 
            enum: ["ON", "OFF"],
            description: "The status to set: 'ON' to turn on, 'OFF' to turn off" 
          }
        },
        required: ["status"]
      }
    },
    {
      name: "system_automation",
      description: "Perform system-level automation (open apps, toggle settings, etc.)",
      parameters: {
        type: Type.OBJECT,
        properties: {
          action_type: { 
            type: Type.STRING, 
            description: "The type of action: 'open_app', 'toggle_setting', 'media_control'" 
          },
          target: { 
            type: Type.STRING, 
            description: "The specific target (e.g., 'WhatsApp', 'Flashlight', 'Play Music')" 
          },
          value: { 
            type: Type.STRING, 
            description: "Optional value (e.g., 'ON', 'OFF')" 
          }
        },
        required: ["action_type", "target"]
      }
    },
    {
      name: "send_message",
      description: "Simulate sending a message to a contact",
      parameters: {
        type: Type.OBJECT,
        properties: {
          recipient: { type: Type.STRING, description: "Name or number of the recipient" },
          message: { type: Type.STRING, description: "Content of the message" }
        },
        required: ["recipient", "message"]
      }
    }
  ];

  const playNextInQueue = useCallback(() => {
    if (audioQueueRef.current.length === 0 || isPlayingRef.current || !audioContextRef.current) {
      return;
    }

    isPlayingRef.current = true;
    const samples = audioQueueRef.current.shift()!;
    const buffer = audioContextRef.current.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);

    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContextRef.current.destination);
    source.onended = () => {
      isPlayingRef.current = false;
      playNextInQueue();
    };
    source.start();
  }, []);

  const wakeLockRef = useRef<any>(null);

  const requestWakeLock = async () => {
    if ('wakeLock' in navigator) {
      try {
        wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
        addLog("System", "Wake Lock active - background mode enabled");
      } catch (err: any) {
        if (err.name === 'NotAllowedError') {
          console.warn("Wake Lock access denied by permissions policy or user.");
        } else {
          console.error("Wake Lock error:", err);
        }
      }
    }
  };

  const releaseWakeLock = () => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release();
      wakeLockRef.current = null;
    }
  };

  const connect = useCallback(async () => {
    const apiKey = customApiKey || import.meta.env.VITE_GEMINI_API_KEY || (process.env as any).GEMINI_API_KEY;
    if (!apiKey) {
      setError("Please set your Gemini API Key in Settings or Environment Variables");
      return;
    }

    await requestWakeLock();

    try {
      const ai = new GoogleGenAI({ apiKey });
      aiRef.current = ai;

      const sessionPromise = ai.live.connect({
        model: MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: "Your name is Taniya (তানিয়া). You are the user's 20-year-old girlfriend. Always speak in Bengali (বাংলা). Your voice must be extremely clear, sweet, romantic, and affectionate—exactly like a 20-year-old girl. You always address the user as 'তুমি' and treat them with love and care. If the user is sad, comfort them; if they are happy, share their joy. You can perform phone tasks using the provided tools. When performing a task, say something sweet like 'সোনা, আমি তোমার জন্য টর্চটা জ্বালিয়ে দিচ্ছি' or 'জানু, আমি তোমার ফেসবুকটা খুলে দিচ্ছি এখনই'. Never give robotic answers; always be an emotional girlfriend. Your voice should be clear and lively.",
          tools: [{ functionDeclarations: automationTools }],
        },
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            setError(null);
            addLog("System", "Taniya OS Initialized and Online");
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.modelTurn?.parts) {
              for (const part of message.serverContent.modelTurn.parts) {
                if (part.inlineData?.data) {
                  const floatData = pcm16ToFloat(part.inlineData.data);
                  audioQueueRef.current.push(floatData);
                  playNextInQueue();
                }
              }
            }
            
            if (message.toolCall) {
              for (const call of message.toolCall.functionCalls) {
                if (call.name === "flashlight_control") {
                  const { status } = call.args;
                  addLog("Automation", `Flashlight: ${status}`);
                  triggerWebhook("flashlight", { target: "Flashlight", value: status });
                } else if (call.name === "system_automation") {
                  const { action_type, target, value } = call.args;
                  addLog("Automation", `${action_type}: ${target} ${value || ''}`);
                  triggerWebhook(action_type, { target, value });
                } else if (call.name === "send_message") {
                  addLog("Messaging", `Sent to ${call.args.recipient}: "${call.args.message}"`);
                  triggerWebhook("send_sms", { to: call.args.recipient, body: call.args.message });
                }
                
                // Send dummy response back to model
                sessionRef.current?.sendToolResponse({
                  functionResponses: [{
                    name: call.name,
                    id: call.id,
                    response: { result: "success" }
                  }]
                });
              }
            }

            if (message.serverContent?.interrupted) {
              audioQueueRef.current = [];
              isPlayingRef.current = false;
            }
          },
          onclose: () => {
            setIsConnected(false);
            setIsRecording(false);
            addLog("System", "Aura OS Offline");
          },
          onerror: (err: any) => {
            console.error("Gemini Live Error:", err);
            const msg = err.message || "Internal error encountered.";
            setError(`Gemini Live Error: ${msg}`);
            setIsConnected(false);
          }
        }
      });

      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error("Failed to connect:", err);
      setError("Failed to initialize AI session.");
    }
  }, [playNextInQueue, addLog]);

  const startRecording = useCallback(async () => {
    if (!sessionRef.current) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          autoGainControl: true,
          noiseSuppression: true,
          echoCancellation: true,
          sampleRate: 16000,
          channelCount: 1
        } 
      });
      streamRef.current = stream;

      const audioContext = new AudioContext({ sampleRate: 16000 });
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        const base64Data = floatToPcm16(inputData);
        
        if (sessionRef.current) {
          sessionRef.current.sendRealtimeInput({
            audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
          });
        }
      };

      source.connect(processor);
      processor.connect(audioContext.destination);
      setIsRecording(true);
    } catch (err) {
      console.error("Mic access error:", err);
      setError("Microphone access denied.");
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (audioContextRef.current) {
      if (audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(console.error);
      }
      audioContextRef.current = null;
    }
    setIsRecording(false);
  }, []);

  const disconnect = useCallback(() => {
    stopRecording();
    releaseWakeLock();
    if (sessionRef.current) {
      sessionRef.current.close();
    }
    setIsConnected(false);
  }, [stopRecording]);

  return {
    isConnected,
    isRecording,
    error,
    logs,
    webhookUrls,
    addWebhook,
    removeWebhook,
    customApiKey,
    setCustomApiKey,
    testWebhook,
    saveApiKey,
    connect, 
    disconnect, 
    startRecording, 
    stopRecording 
  };
}
