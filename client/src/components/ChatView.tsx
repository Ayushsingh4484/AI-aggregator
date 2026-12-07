import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowUp,
  Square,
  Paperclip,
  Sparkles,
  Compass,
  Sliders,
  Check,
  X,
  FileText,
  Code2,
  BookOpen,
  HelpCircle,
  Lightbulb,
  Zap,
  Image as ImageIcon
} from 'lucide-react';
import { ChatMessage, AIModelInfo, RouteRecommendation, DEFAULT_MODELS, POLLINATIONS_MODEL_ID, isImageGenerationIntent } from '../types';
import { ChatMessageItem } from './ChatMessageItem';

interface ChatViewProps {
  messages: ChatMessage[];
  models: AIModelInfo[];
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  onSendMessage: (content: string, attachments?: any[], modelOverride?: string) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  streamingMessage: { content: string; thinking?: string } | null;
  onForkWithModel: (modelId: string, prompt: string) => void;
  onSendToCompare: (prompt: string) => void;
  isAutoRouteEnabled: boolean;
  systemPrompt: string;
  onUpdateSystemPrompt: (prompt: string) => void;
  recommendedRoute: RouteRecommendation | null;
}

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  models,
  selectedModelId,
  onSelectModel,
  onSendMessage,
  isStreaming,
  onStopStreaming,
  streamingMessage,
  onForkWithModel,
  onSendToCompare,
  isAutoRouteEnabled,
  systemPrompt,
  onUpdateSystemPrompt,
  recommendedRoute,
}) => {
  const [inputText, setInputText] = useState('');
  const [attachments, setAttachments] = useState<Array<{ name: string; type: string; size: number; dataUrl?: string }>>([]);
  const [showSystemPromptModal, setShowSystemPromptModal] = useState(false);
  const [tempSystemPrompt, setTempSystemPrompt] = useState(systemPrompt);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedModel = models.find((m) => m.id === selectedModelId) || models[0] || DEFAULT_MODELS[0];

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingMessage]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 220)}px`;
    }
  }, [inputText]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    if ((!inputText.trim() && attachments.length === 0) || isStreaming) return;
    onSendMessage(inputText.trim(), attachments);
    setInputText('');
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachments((prev) => [
          ...prev,
          {
            name: file.name,
            type: file.type || 'text/plain',
            size: file.size,
            dataUrl: reader.result as string,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const suggestionCards = [
    {
      title: 'Architect a Scalable API',
      prompt: 'Design a resilient TypeScript / Node.js microservice architecture with rate limiting, circuit breakers, and PostgreSQL connection pooling.',
      icon: Code2,
      modelPref: 'claude-3-5-sonnet',
      badge: 'Coding'
    },
    {
      title: 'Deep Research Synthesis',
      prompt: 'Synthesize the state of the art in reasoning models (o1, DeepSeek R1, Gemini 2.0 Flash Thinking). Compare test-time compute vs pre-training.',
      icon: BookOpen,
      modelPref: 'deepseek-reasoner',
      badge: 'Reasoning'
    },
    {
      title: 'C-Suite Executive Briefing',
      prompt: 'Write an executive brief on transitioning our enterprise AI stack to a multi-model aggregator to prevent vendor lock-in and cut token costs by 40%.',
      icon: Lightbulb,
      modelPref: 'gpt-4o',
      badge: 'Strategy'
    },
    {
      title: 'Sub-Second Quick Summary',
      prompt: 'Explain vector embeddings and cosine similarity in 3 concise bullet points for a junior engineer.',
      icon: Zap,
      modelPref: 'groq-llama-3-3-70b',
      badge: 'Ultra Fast'
    }
  ];

  return (
    <div className="flex-1 flex flex-col h-full bg-black overflow-hidden relative">
      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        {messages.length === 0 ? (
          /* Welcome Screen */
          <div className="max-w-3xl mx-auto px-4 py-12 md:py-20 text-center animate-fade-in relative">
            {/* Subtle Ambient Red Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-[#E50914]/10 rounded-full blur-3xl pointer-events-none" />

            {/* Minimalist Hero Badge */}
            <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-[#E50914]/10 border border-[#E50914]/30 text-[#E50914] text-xs font-semibold mb-6 shadow-glow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              <span>gamoraAI • OmniAI Aggregator</span>
            </div>

            <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-white mb-4">
              All AI Intelligence. <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-[#FF4D58] to-[#E50914]">
                One Unified Space.
              </span>
            </h2>

            <p className="text-sm md:text-base text-[#A0A0A0] max-w-xl mx-auto mb-8 leading-relaxed">
              Query, switch, and compare ChatGPT, Claude 3.5 Sonnet, Gemini 1.5 Pro, DeepSeek R1, and Groq without leaving your workspace.
            </p>

            {/* Quick Model Selector Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
              {models.map((m) => {
                const isSelected = m.id === selectedModelId;
                return (
                  <button
                    key={m.id}
                    onClick={() => onSelectModel(m.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                      isSelected
                        ? 'bg-[#181818] text-white border-primary shadow-glow-sm ring-1 ring-primary/40'
                        : 'bg-[#111111] text-[#A0A0A0] border-[#2A2A2A] hover:text-white hover:border-[#383838]'
                    }`}
                  >
                    <span>{m.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Suggestion Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto text-left">
              {suggestionCards.map((card, i) => {
                const Icon = card.icon;
                return (
                  <button
                    key={i}
                    onClick={() => {
                      if (card.modelPref) onSelectModel(card.modelPref);
                      onSendMessage(card.prompt);
                    }}
                    className="p-4 rounded-2xl bg-[#181818] hover:bg-[#202020] border border-[#2A2A2A] hover:border-[#E50914]/50 transition-all group flex flex-col justify-between shadow-subtle hover:scale-[1.01]"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Icon className="w-4 h-4 text-[#E50914] group-hover:scale-110 transition-transform" />
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#111111] text-[#A0A0A0] border border-[#2A2A2A]">
                          {card.badge}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-white group-hover:text-[#FF4D58] transition-colors mb-1">
                        {card.title}
                      </div>
                      <p className="text-[11px] text-[#A0A0A0] line-clamp-2 leading-relaxed">
                        {card.prompt}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Message List */
          <div className="divide-y divide-[#2A2A2A]/40 pb-4">
            {messages.map((msg, index) => {
              // Find the prompt that triggered this message
              let prevPrompt = '';
              if (msg.role === 'assistant') {
                for (let j = index - 1; j >= 0; j--) {
                  if (messages[j].role === 'user') {
                    prevPrompt = messages[j].content;
                    break;
                  }
                }
              }

              return (
                <ChatMessageItem
                  key={msg.id}
                  message={msg}
                  models={models}
                  onForkWithModel={onForkWithModel}
                  onSendToCompare={onSendToCompare}
                  previousUserPrompt={prevPrompt}
                />
              );
            })}

            {/* Live Streaming Message */}
            {isStreaming && streamingMessage && (
              <ChatMessageItem
                message={{
                  id: 'streaming-msg',
                  role: 'assistant',
                  content: streamingMessage.content || '...',
                  modelId: selectedModelId,
                  timestamp: Date.now(),
                  thinking: streamingMessage.thinking,
                }}
                models={models}
              />
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-[#2A2A2A] bg-black/95 backdrop-blur-md p-3 md:p-4">
        <div className="max-w-4xl mx-auto">
          {/* Top Info Bar inside Input Container */}
          <div className="flex items-center justify-between mb-2 px-1 text-[11px] text-[#A0A0A0]">
            {/* Smart Router Recommendation Pill */}
            {isAutoRouteEnabled && recommendedRoute ? (
              <div className="flex items-center space-x-1.5 text-[#E50914] font-medium">
                <Compass className="w-3.5 h-3.5" />
                <span>
                  Auto-routed to: <strong className="text-white">{recommendedRoute.modelName}</strong> ({Math.round(recommendedRoute.confidence * 100)}% match)
                </span>
              </div>
            ) : (
              <div className="flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-[#E50914] shadow-glow-sm" />
                <span>Active: <strong className="text-white">{selectedModel.name}</strong></span>
              </div>
            )}

            {/* System Prompt Customizer Trigger */}
            <button
              onClick={() => {
                setTempSystemPrompt(systemPrompt);
                setShowSystemPromptModal(true);
              }}
              className="hover:text-white transition-colors flex items-center space-x-1"
            >
              <Sliders className="w-3 h-3 text-[#E50914]" />
              <span>{systemPrompt ? 'System Prompt (Active)' : 'Set System Persona'}</span>
            </button>
          </div>

          {/* Attachment Chips */}
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {attachments.map((att, i) => (
                <div
                  key={i}
                  className="flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-[#181818] border border-[#2A2A2A] text-xs text-[#E5E5E5]"
                >
                  <FileText className="w-3 h-3 text-[#E50914]" />
                  <span className="truncate max-w-[140px]">{att.name}</span>
                  <button
                    onClick={() => removeAttachment(i)}
                    className="p-0.5 hover:text-[#E50914]"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Main Input Box */}
          <div className="relative rounded-2xl bg-[#181818] border border-[#2A2A2A] focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all shadow-premium">
            <textarea
              ref={textareaRef}
              value={inputText}
              onChange={(e) => {
                const nextValue = e.target.value;
                setInputText(nextValue);
                if (selectedModelId !== POLLINATIONS_MODEL_ID && isImageGenerationIntent(nextValue)) {
                  onSelectModel(POLLINATIONS_MODEL_ID);
                }
              }}
              onKeyDown={handleKeyDown}
              placeholder={`Message ${selectedModel.name} or type /image <prompt>... (Enter to send)`}
              rows={1}
              className="w-full bg-transparent px-4 pt-3.5 pb-12 text-sm text-white placeholder-[#737373] focus:outline-none resize-none leading-relaxed"
            />

            {/* Bottom Controls inside input box */}
            <div className="absolute left-3 bottom-2.5 right-3 flex items-center justify-between">
              <div className="flex items-center space-x-1">
                {/* File Attachment Button */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  multiple
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-1.5 rounded-lg text-[#A0A0A0] hover:text-white hover:bg-[#202020] transition-colors"
                  title="Attach document, code, or image"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectModel(POLLINATIONS_MODEL_ID);
                    if (!inputText.trim().startsWith('/image')) {
                      setInputText((prev) => (prev.trim() ? `/image ${prev}` : '/image '));
                    }
                    textareaRef.current?.focus();
                  }}
                  className="flex items-center space-x-1 px-2 py-1 rounded-lg text-xs text-[#A0A0A0] hover:text-white hover:bg-[#202020] transition-colors"
                  title="Generate an AI image (/image <prompt>)"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#E50914]" />
                  <span className="hidden sm:inline">Image</span>
                </button>
              </div>

              {/* Send or Stop Button */}
              {isStreaming ? (
                <button
                  onClick={onStopStreaming}
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-[#E50914]/20 hover:bg-[#E50914]/30 text-white border border-[#E50914]/50 text-xs font-semibold transition-colors"
                >
                  <Square className="w-3.5 h-3.5 fill-[#E50914]" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  onClick={handleSend}
                  disabled={!inputText.trim() && attachments.length === 0}
                  className={`p-2 rounded-xl transition-all ${
                    inputText.trim() || attachments.length > 0
                      ? 'bg-primary hover:bg-primary-hover active:bg-primary-dark text-white shadow-glow cursor-pointer hover:scale-105'
                      : 'bg-[#2A2A2A] text-[#737373] cursor-not-allowed'
                  }`}
                  title="Send message"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* System Prompt Modal */}
      {showSystemPromptModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#181818] border border-[#2A2A2A] shadow-elevated p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <Sliders className="w-4 h-4 text-[#E50914]" />
                <h3 className="text-sm font-semibold text-white">System Prompt & Persona</h3>
              </div>
              <button
                onClick={() => setShowSystemPromptModal(false)}
                className="text-[#A0A0A0] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#A0A0A0] mb-3">
              Specify instructions, persona, tone, or formatting rules that apply to every response in this conversation.
            </p>
            <textarea
              value={tempSystemPrompt}
              onChange={(e) => setTempSystemPrompt(e.target.value)}
              placeholder="e.g. You are a senior principal engineer. Provide concise code solutions with minimal explanation..."
              rows={4}
              className="w-full p-3 rounded-xl bg-black border border-[#2A2A2A] text-xs text-white placeholder-[#737373] focus:outline-none focus:border-primary resize-none mb-4"
            />
            <div className="flex items-center justify-end space-x-2">
              <button
                onClick={() => {
                  setTempSystemPrompt('');
                  onUpdateSystemPrompt('');
                  setShowSystemPromptModal(false);
                }}
                className="px-3 py-1.5 rounded-lg text-xs text-[#A0A0A0] hover:text-white hover:bg-[#202020]"
              >
                Clear
              </button>
              <button
                onClick={() => {
                  onUpdateSystemPrompt(tempSystemPrompt);
                  setShowSystemPromptModal(false);
                }}
                className="px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover active:bg-primary-dark text-white text-xs font-semibold shadow-glow-sm transition-all"
              >
                Apply Persona
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
