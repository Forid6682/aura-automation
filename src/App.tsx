import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Power, PowerOff, Smartphone, Settings, MessageSquare, Bell, Zap, Clipboard, Trash2, Check, Copy, History } from 'lucide-react';
import { useGeminiLive } from './hooks/useGeminiLive';
import { cn } from './lib/utils';

export default function App() {
  const { 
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
  } = useGeminiLive();

  const [activeTab, setActiveTab] = useState('assistant');
  const [testStatus, setTestStatus] = useState<Record<string, 'idle' | 'testing' | 'success' | 'error'>>({});
  const [localApiKey, setLocalApiKey] = useState(customApiKey);
  const [newWebhookUrl, setNewWebhookUrl] = useState('');
  const [inputTestStatus, setInputTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');

  useEffect(() => {
    setLocalApiKey(customApiKey);
  }, [customApiKey]);

  const handleCopy = async (text: string) => {
    if (!navigator.clipboard) {
      console.error("Clipboard API not available");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0502] text-white font-sans selection:bg-orange-500/30 overflow-hidden relative">
      {/* Atmospheric Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-orange-900/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-900/10 rounded-full blur-[100px]" />
      </div>

      {/* Main Container */}
      <main className="relative z-10 max-w-lg mx-auto h-screen flex flex-col p-6">
        {/* Header */}
        <header className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-light tracking-tighter flex items-center gap-2">
              <Zap className="w-5 h-5 text-pink-500" />
              TANIYA <span className="text-pink-500/50 italic">OS</span>
              <motion.span 
                animate={{ scale: [1, 1.2, 1] }} 
                transition={{ duration: 2, repeat: Infinity }}
                className="text-pink-500 text-xs"
              >
                ❤️
              </motion.span>
            </h1>
            <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Personal AI Companion</p>
          </div>
          <button 
            onClick={isConnected ? disconnect : connect}
            className={cn(
              "p-3 rounded-full transition-all duration-500 border",
              isConnected 
                ? "bg-orange-500/10 border-orange-500/50 text-orange-500" 
                : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
            )}
          >
            {isConnected ? <Power className="w-5 h-5" /> : <PowerOff className="w-5 h-5" />}
          </button>
        </header>

        {/* Status Indicator */}
        <div className="flex justify-center mb-4">
          <div className={cn(
            "px-3 py-1 rounded-full text-[10px] uppercase tracking-widest border transition-all duration-500",
            isConnected ? "border-green-500/30 text-green-400 bg-green-500/5" : "border-white/10 text-white/20"
          )}>
            {isConnected ? "System Online" : "System Offline"}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col relative overflow-hidden">
          <AnimatePresence mode="wait">
            {activeTab === 'assistant' ? (
              <motion.div 
                key="assistant"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="flex-1 flex flex-col items-center justify-center"
              >
                {isConnected ? (
                  <div className="relative">
                    <motion.div 
                      animate={{ 
                        scale: isRecording ? [1, 1.2, 1] : [1, 1.05, 1],
                        opacity: isRecording ? [0.3, 0.6, 0.3] : [0.2, 0.3, 0.2]
                      }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="absolute inset-0 bg-pink-500 rounded-full blur-[60px]"
                    />
                    <div className="w-40 h-40 rounded-full bg-gradient-to-br from-pink-400 via-pink-600 to-black p-[1px] shadow-2xl shadow-pink-500/20">
                      <div className="w-full h-full rounded-full bg-black flex items-center justify-center overflow-hidden relative">
                        <motion.div 
                          animate={{ rotate: 360 }}
                          transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                          className="absolute w-[150%] h-[150%] bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-pink-500/20 via-transparent to-transparent"
                        />
                        <div className="flex gap-1 items-end h-10">
                          {[...Array(6)].map((_, i) => (
                            <motion.div
                              key={i}
                              animate={{ height: isRecording ? [4, Math.random() * 30 + 10, 4] : 4 }}
                              transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.05 }}
                              className="w-1 bg-pink-500/50 rounded-full"
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="w-40 h-40 rounded-full border border-white/5 flex items-center justify-center mb-6 mx-auto">
                      <Smartphone className="w-10 h-10 text-white/10" />
                    </div>
                    <p className="text-white/40 text-sm font-light">Connect to initialize Aura OS</p>
                  </div>
                )}
              </motion.div>
            ) : activeTab === 'notifications' ? (
              <motion.div 
                key="logs"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1 overflow-y-auto pt-4 space-y-3 custom-scrollbar"
              >
                <h2 className="text-xs uppercase tracking-widest text-white/40 mb-4 px-2">Activity Log</h2>
                {logs.length === 0 ? (
                  <div className="text-center py-20 text-white/20 text-sm italic">No recent activity</div>
                ) : (
                  logs.map((log) => (
                    <motion.div 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      key={log.id}
                      className="bg-white/5 border border-white/10 p-4 rounded-2xl backdrop-blur-md"
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-[10px] font-bold text-orange-500 uppercase tracking-tighter">{log.action}</span>
                        <span className="text-[8px] text-white/30">{log.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="text-xs text-white/70 leading-relaxed">{log.details}</p>
                    </motion.div>
                  ))
                )}
              </motion.div>
            ) : activeTab === 'settings' ? (
              <motion.div 
                key="settings"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex-1 pt-4 space-y-6 overflow-y-auto custom-scrollbar"
              >
                <h2 className="text-xs uppercase tracking-widest text-white/40 mb-4 px-2">Configuration</h2>
                
                <div className="space-y-4">
                  <div className="bg-white/5 border border-white/10 p-6 rounded-3xl backdrop-blur-md">
                    <div className="flex justify-between items-center mb-2 ml-1">
                      <label className="block text-[10px] uppercase tracking-widest text-white/40">Gemini API Key</label>
                      <div className="flex gap-2">
                        <button onClick={() => setCustomApiKey('')} className="p-1 hover:text-red-500 transition-colors" title="Clear">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <input 
                        type="password" 
                        value={localApiKey}
                        onChange={(e) => setLocalApiKey(e.target.value)}
                        placeholder="Enter your Gemini API Key..."
                        className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs text-orange-500 focus:outline-none focus:border-orange-500/50 transition-all"
                      />
                      <button 
                        onClick={() => saveApiKey(localApiKey)}
                        className="px-4 py-2 bg-orange-500/20 border border-orange-500/50 rounded-xl text-[10px] uppercase tracking-widest hover:bg-orange-500/40 transition-all"
                      >
                        Save Key
                      </button>
                    </div>
                    <p className="mt-2 text-[8px] text-white/20 italic">Required for GitHub Pages or static hosting.</p>
                  </div>

                  <div className="bg-white/5 border border-white/10 p-6 rounded-3xl backdrop-blur-md">
                    <div className="flex justify-between items-center mb-4 ml-1">
                      <label className="block text-[10px] uppercase tracking-widest text-white/40">Webhook URLs (MacroDroid/IFTTT)</label>
                    </div>
                    
                    <div className="flex gap-2 mb-6">
                      <input 
                        type="text" 
                        value={newWebhookUrl}
                        onChange={(e) => setNewWebhookUrl(e.target.value)}
                        placeholder="https://trigger.macrodroid.com/..."
                        className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs text-pink-500 focus:outline-none focus:border-pink-500/50 transition-all"
                      />
                      <button 
                        onClick={async () => {
                          if (!newWebhookUrl) return;
                          setInputTestStatus('testing');
                          const success = await testWebhook(newWebhookUrl);
                          setInputTestStatus(success ? 'success' : 'error');
                          setTimeout(() => setInputTestStatus('idle'), 3000);
                        }}
                        disabled={!newWebhookUrl || inputTestStatus === 'testing'}
                        className={cn(
                          "px-4 py-2 border rounded-xl text-[10px] uppercase tracking-widest transition-all disabled:opacity-50 min-w-[80px]",
                          inputTestStatus === 'idle' && "bg-white/5 border-white/10 hover:bg-white/10",
                          inputTestStatus === 'testing' && "bg-white/10 border-white/20 animate-pulse",
                          inputTestStatus === 'success' && "bg-green-500/20 border-green-500/50 text-green-400",
                          inputTestStatus === 'error' && "bg-red-500/20 border-red-500/50 text-red-400"
                        )}
                      >
                        {inputTestStatus === 'idle' && "Test"}
                        {inputTestStatus === 'testing' && "..."}
                        {inputTestStatus === 'success' && "OK"}
                        {inputTestStatus === 'error' && "Fail"}
                      </button>
                      <button 
                        onClick={() => {
                          if (newWebhookUrl) {
                            addWebhook(newWebhookUrl);
                            setNewWebhookUrl('');
                          }
                        }}
                        className="px-4 py-2 bg-pink-500/20 border border-pink-500/50 rounded-xl text-[10px] uppercase tracking-widest hover:bg-pink-500/40 transition-all"
                      >
                        Add New
                      </button>
                    </div>

                    <div className="space-y-3">
                      {webhookUrls.map((url, i) => (
                        <div key={i} className="flex items-center gap-2 bg-black/20 p-3 rounded-2xl border border-white/5 group">
                          <div className="flex-1 min-w-0">
                            <p className="text-[10px] text-white/60 truncate">{url}</p>
                          </div>
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                              onClick={async () => {
                                setTestStatus(prev => ({ ...prev, [url]: 'testing' }));
                                const success = await testWebhook(url);
                                setTestStatus(prev => ({ ...prev, [url]: success ? 'success' : 'error' }));
                                setTimeout(() => setTestStatus(prev => ({ ...prev, [url]: 'idle' })), 3000);
                              }}
                              disabled={testStatus[url] === 'testing'}
                              className={cn(
                                "p-2 rounded-lg border text-[8px] uppercase tracking-widest transition-all",
                                (!testStatus[url] || testStatus[url] === 'idle') && "bg-pink-500/10 border-pink-500/30 hover:bg-pink-500/20",
                                testStatus[url] === 'testing' && "bg-white/10 border-white/20 animate-pulse",
                                testStatus[url] === 'success' && "bg-green-500/20 border-green-500/50 text-green-400",
                                testStatus[url] === 'error' && "bg-red-500/20 border-red-500/50 text-red-400"
                              )}
                            >
                              {(!testStatus[url] || testStatus[url] === 'idle') && "Test"}
                              {testStatus[url] === 'testing' && "..."}
                              {testStatus[url] === 'success' && "OK"}
                              {testStatus[url] === 'error' && "ERR"}
                            </button>
                            <button 
                              onClick={() => removeWebhook(url)}
                              className="p-2 bg-red-500/10 border border-red-500/30 rounded-lg text-red-500 hover:bg-red-500/20 transition-all"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                      {webhookUrls.length === 0 && (
                        <p className="text-center py-4 text-[10px] text-white/20 italic">No webhooks configured</p>
                      )}
                    </div>

                    <p className="mt-6 text-[10px] text-white/30 leading-relaxed">
                      To connect your real phone:
                      <br/>1. Install <b>MacroDroid</b> (Free) on your phone.
                      <br/>2. Create a Webhook trigger (Identifier: <b>aura_cmd</b>).
                      <br/>3. Use <b>[action]</b>, <b>[target]</b>, and <b>[value]</b> variables in MacroDroid.
                      <br/>4. Add the URL here and click <b>Add New</b>.
                    </p>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-white/20 italic text-sm">
                Module under development
              </div>
            )}
          </AnimatePresence>

          {/* Error Message */}
          {error && (
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="absolute bottom-4 left-0 right-0 text-center z-20"
            >
              <p className="text-red-400 text-[10px] bg-red-500/10 py-1.5 px-4 rounded-full inline-block border border-red-500/20">
                {error}
              </p>
            </motion.div>
          )}
        </div>

        {/* Controls */}
        <div className="py-8 flex flex-col items-center gap-6">
          <AnimatePresence>
            {isConnected && activeTab === 'assistant' && (
              <motion.button
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                onMouseDown={startRecording}
                onMouseUp={stopRecording}
                onTouchStart={startRecording}
                onTouchEnd={stopRecording}
                className={cn(
                  "w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl",
                  isRecording 
                    ? "bg-pink-500 text-white scale-110 shadow-pink-500/50" 
                    : "bg-white/10 text-white/60 hover:bg-white/20"
                )}
              >
                {isRecording ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
              </motion.button>
            )}
          </AnimatePresence>

          {/* Navigation Rail */}
          <nav className="flex gap-8 items-center bg-white/5 backdrop-blur-xl border border-white/10 px-8 py-4 rounded-full">
            <button 
              onClick={() => setActiveTab('assistant')}
              className={cn("transition-all", activeTab === 'assistant' ? "text-pink-500" : "text-white/30 hover:text-white/60")}
            >
              <MessageSquare className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setActiveTab('apps')}
              className={cn("transition-all", activeTab === 'apps' ? "text-pink-500" : "text-white/30 hover:text-white/60")}
            >
              <Smartphone className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setActiveTab('notifications')}
              className={cn("transition-all relative", activeTab === 'notifications' ? "text-pink-500" : "text-white/30 hover:text-white/60")}
            >
              <Bell className="w-5 h-5" />
              {logs.length > 0 && activeTab !== 'notifications' && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-pink-500 rounded-full" />
              )}
            </button>
            <button 
              onClick={() => setActiveTab('settings')}
              className={cn("transition-all", activeTab === 'settings' ? "text-pink-500" : "text-white/30 hover:text-white/60")}
            >
              <Settings className="w-5 h-5" />
            </button>
          </nav>
        </div>
      </main>


      {/* Decorative Glass Elements */}
      <div className="absolute top-1/4 -right-20 w-64 h-64 bg-orange-500/5 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 -left-20 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl" />
    </div>
  );
}

