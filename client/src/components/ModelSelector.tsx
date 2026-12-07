import React, { useState, useRef, useEffect } from 'react';
import { 
  ChevronDown, 
  Sparkles, 
  Zap, 
  Search, 
  Brain, 
  Layers, 
  Key,
  ShieldCheck,
  Check
} from 'lucide-react';
import { AIModelInfo, ProviderStatus, DEFAULT_MODELS } from '../types';

interface ModelSelectorProps {
  models: AIModelInfo[];
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  providerStatus?: ProviderStatus | null;
  onOpenSettings?: () => void;
  compact?: boolean;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  models,
  selectedModelId,
  onSelectModel,
  providerStatus,
  onOpenSettings,
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedModel = models.find((m) => m.id === selectedModelId) || models[0] || DEFAULT_MODELS[0];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const providerIcons: Record<string, { color: string; label: string }> = {
    anthropic: { color: 'bg-amber-500/20 text-amber-300 border-amber-500/30', label: 'Anthropic' },
    openai: { color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30', label: 'OpenAI' },
    google: { color: 'bg-blue-500/20 text-blue-300 border-blue-500/30', label: 'Google' },
    groq: { color: 'bg-orange-500/20 text-orange-300 border-orange-500/30', label: 'Groq LPU' },
    deepseek: { color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30', label: 'DeepSeek' },
    pollinations: { color: 'bg-pink-500/20 text-pink-300 border-pink-500/30', label: 'Pollinations' },
  };

  const filteredModels = models.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.provider.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      activeCategory === 'all' || m.categories.includes(activeCategory as any);
    return matchesSearch && matchesCategory;
  });

  const isModelKeyConfigured = (provider: string) => {
    return providerStatus?.statuses?.[provider]?.configured || false;
  };

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center space-x-2.5 rounded-xl border border-[#2A2A2A] bg-[#181818] hover:bg-[#202020] hover:border-[#E50914]/50 text-white transition-all shadow-subtle ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm'
        }`}
      >
        <div className="flex items-center space-x-2">
          <span
            className={`w-2 h-2 rounded-full ${
              isModelKeyConfigured(selectedModel.provider)
                ? 'bg-emerald-400 ring-2 ring-emerald-400/20'
                : 'bg-[#E50914] ring-2 ring-[#E50914]/20'
            }`}
            title={
              isModelKeyConfigured(selectedModel.provider)
                ? 'Live API Key Connected'
                : 'Sandbox Simulation Mode'
            }
          />
          <span className="font-semibold text-white">{selectedModel.name}</span>
        </div>

        {selectedModel.badge && !compact && (
          <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded-md font-medium bg-[#111111] text-[#A0A0A0] border border-[#2A2A2A]">
            {selectedModel.badge}
          </span>
        )}

        <ChevronDown
          className={`w-4 h-4 text-[#A0A0A0] transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-2 w-[340px] sm:w-[420px] rounded-2xl bg-[#181818] backdrop-blur-xl border border-[#2A2A2A] shadow-elevated p-3 z-50 animate-slide-up">
          {/* Header Search & Filter */}
          <div className="relative mb-2.5">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-[#737373]" />
            <input
              type="text"
              placeholder="Search models or providers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-black border border-[#2A2A2A] text-xs text-white placeholder-[#737373] focus:outline-none focus:border-primary"
            />
          </div>

          {/* Category Pills */}
          <div className="flex items-center space-x-1 mb-2.5 overflow-x-auto pb-1 text-[11px]">
            {['all', 'image', 'coding', 'reasoning', 'writing', 'fast', 'research'].map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-2.5 py-1 rounded-md capitalize transition-all font-medium whitespace-nowrap ${
                  activeCategory === cat
                    ? 'bg-primary text-white shadow-glow-sm'
                    : 'bg-[#111111] text-[#A0A0A0] hover:text-white hover:bg-[#202020]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Models List */}
          <div className="max-h-[360px] overflow-y-auto space-y-1.5 pr-1">
            {filteredModels.map((m) => {
              const isSelected = m.id === selectedModelId;
              const hasKey = isModelKeyConfigured(m.provider);
              const pInfo = providerIcons[m.provider] || {
                color: 'bg-[#111111] text-[#A0A0A0] border-[#2A2A2A]',
                label: m.provider,
              };

              return (
                <div
                  key={m.id}
                  onClick={() => {
                    onSelectModel(m.id);
                    setIsOpen(false);
                  }}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                    isSelected
                      ? 'bg-[#202020] border-primary/60 ring-1 ring-primary/30 shadow-subtle'
                      : 'bg-[#111111] border-[#2A2A2A] hover:bg-[#181818] hover:border-[#383838]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-md border font-semibold ${pInfo.color}`}
                      >
                        {pInfo.label}
                      </span>
                      <span className="font-semibold text-xs text-white">
                        {m.name}
                      </span>
                      {hasKey ? (
                        <span
                          className="flex items-center text-[10px] text-emerald-400 font-medium"
                          title="Direct Live API"
                        >
                          <ShieldCheck className="w-3 h-3 mr-0.5" /> Live
                        </span>
                      ) : (
                        <span
                          className="text-[10px] text-[#FF4D58] font-medium bg-[#E50914]/10 px-1.5 py-0.2 rounded border border-[#E50914]/20"
                          title="Simulated Sandbox (Add API key in Settings)"
                        >
                          Sandbox
                        </span>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#E50914]" />}
                  </div>

                  <p className="text-[11px] text-[#A0A0A0] line-clamp-1">
                    {m.description}
                  </p>

                  {/* Spec Row */}
                  <div className="flex items-center justify-between text-[10px] text-[#A0A0A0] font-mono pt-1 border-t border-[#2A2A2A]">
                    <div className="flex items-center space-x-2.5">
                      <span>Ctx: {(m.contextWindow / 1000).toLocaleString()}k</span>
                      <span>Speed: {m.speedScore}/10</span>
                      <span>Intel: {m.intelligenceScore}/10</span>
                    </div>
                    <div className="text-[#FF4D58]">
                      ${m.inputCostPer1M} / 1M in
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer with Settings Shortcut */}
          <div className="mt-2.5 pt-2 border-t border-[#2A2A2A] flex items-center justify-between text-[11px] text-[#A0A0A0]">
            <span>Keys configured in Settings</span>
            {onOpenSettings && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenSettings();
                }}
                className="text-[#E50914] hover:text-[#FF4D58] hover:underline flex items-center space-x-1 font-medium transition-colors"
              >
                <Key className="w-3 h-3" />
                <span>Manage API Keys</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
