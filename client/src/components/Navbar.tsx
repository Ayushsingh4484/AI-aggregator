import React from 'react';
import { 
  Menu, 
  Layers, 
  Compass, 
  Settings, 
  User as UserIcon,
  Sparkles
} from 'lucide-react';
import { AIModelInfo, ProviderStatus, ActiveView, User } from '../types';
import { ModelSelector } from './ModelSelector';

interface NavbarProps {
  activeView: ActiveView;
  models: AIModelInfo[];
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  providerStatus?: ProviderStatus | null;
  onOpenSettings: () => void;
  onOpenCompare: () => void;
  isAutoRouteEnabled: boolean;
  onToggleAutoRoute: () => void;
  onToggleMobileSidebar: () => void;
  currentUser?: User | null;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  models,
  selectedModelId,
  onSelectModel,
  providerStatus,
  onOpenSettings,
  onOpenCompare,
  isAutoRouteEnabled,
  onToggleAutoRoute,
  onToggleMobileSidebar,
  currentUser,
  onOpenAuth,
}) => {
  const viewTitles: Record<ActiveView, { title: string; subtitle: string }> = {
    chat: { title: 'Unified AI Chat', subtitle: 'Converse with top frontier models' },
    compare: { title: 'Compare AI Arena', subtitle: 'Side-by-side prompt battle across 2-4 models' },
    router: { title: 'Smart Model Router', subtitle: 'Intent analysis & model matchmaker' },
    workspaces: { title: 'Specialized Studios', subtitle: 'Coding, Writing, Research & Summarization' },
    prompts: { title: 'Prompt Library', subtitle: 'Curated engineering & creative templates' },
    analytics: { title: 'Usage & Cost Analytics', subtitle: 'Real-time token and spend tracking' },
    settings: { title: 'Settings & API Keys', subtitle: 'Bring your own keys & configurations' },
    auth: { title: 'Account & Authentication', subtitle: 'Secure email sign in, registration & session management' },
  };

  const current = viewTitles[activeView] || viewTitles.chat;

  return (
    <header className="h-14 border-b border-[#2A2A2A] bg-black/90 backdrop-blur-md px-4 md:px-6 flex items-center justify-between z-20">
      {/* Left: Mobile Menu + View Title */}
      <div className="flex items-center space-x-3">
        <button
          onClick={onToggleMobileSidebar}
          className="md:hidden p-2 rounded-lg text-[#A0A0A0] hover:text-white hover:bg-[#181818] transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-sm font-semibold text-white flex items-center space-x-2">
            <span>{current.title}</span>
            {isAutoRouteEnabled && activeView === 'chat' && (
              <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-medium bg-[#E50914]/15 text-[#E50914] border border-[#E50914]/30">
                Auto-Route Active
              </span>
            )}
          </h1>
          <p className="text-[11px] text-[#A0A0A0] hidden sm:block">
            {current.subtitle}
          </p>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-2.5">
        {/* Auto Route Toggle (In Chat View) */}
        {activeView === 'chat' && (
          <button
            onClick={onToggleAutoRoute}
            className={`hidden lg:flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
              isAutoRouteEnabled
                ? 'bg-[#E50914]/10 border-[#E50914]/40 text-[#E50914]'
                : 'bg-[#111111] border-[#2A2A2A] text-[#A0A0A0] hover:text-white hover:border-[#383838]'
            }`}
            title="Automatically detect prompt complexity and select the optimal model"
          >
            <Compass className="w-3.5 h-3.5 text-[#E50914]" />
            <span>Smart Router</span>
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isAutoRouteEnabled ? 'bg-[#E50914] animate-pulse' : 'bg-[#525252]'
              }`}
            />
          </button>
        )}

        {/* Model Selector Dropdown (When in chat or workspaces) */}
        {(activeView === 'chat' || activeView === 'workspaces') && (
          <ModelSelector
            models={models}
            selectedModelId={selectedModelId}
            onSelectModel={onSelectModel}
            providerStatus={providerStatus}
            onOpenSettings={onOpenSettings}
            compact
          />
        )}

        {/* Quick Arena Button (When not already in compare) */}
        {activeView !== 'compare' && (
          <button
            onClick={onOpenCompare}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#111111] hover:bg-[#181818] border border-[#2A2A2A] hover:border-[#E50914]/40 text-[#E5E5E5] hover:text-white transition-all shadow-subtle"
            title="Open 2-4 model side-by-side arena"
          >
            <Layers className="w-3.5 h-3.5 text-[#E50914]" />
            <span className="hidden sm:inline">Compare Arena</span>
          </button>
        )}

        {/* Settings button */}
        <button
          onClick={onOpenSettings}
          className="p-2 rounded-xl text-[#A0A0A0] hover:text-white hover:bg-[#181818] border border-transparent hover:border-[#2A2A2A] transition-colors"
          title="API Keys & Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Auth / Account Profile Button */}
        {currentUser ? (
          <button
            onClick={onOpenAuth}
            className="flex items-center space-x-2 pl-2 pr-2.5 py-1 rounded-xl bg-[#181818] hover:bg-[#202020] border border-[#2A2A2A] hover:border-[#E50914]/50 transition-all text-xs"
            title="Account & Session"
          >
            <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-[#B20710] to-[#E50914] text-white flex items-center justify-center font-bold text-[11px] shadow-glow-sm">
              {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : currentUser.email.charAt(0).toUpperCase()}
            </div>
            <span className="hidden md:inline font-medium text-white max-w-[100px] truncate">
              {currentUser.name || currentUser.email.split('@')[0]}
            </span>
          </button>
        ) : (
          <button
            onClick={onOpenAuth}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover active:bg-primary-dark text-white text-xs font-semibold shadow-glow transition-all"
            title="Sign In with Email"
          >
            <UserIcon className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
};

