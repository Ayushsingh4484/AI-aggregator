import { AIModelInfo, Conversation, PromptTemplate, ProviderStatus, AnalyticsData, RouteRecommendation, User } from '../types';

const API_BASE = '/api';

const TOKEN_KEY = 'omni_auth_token';
const USER_KEY = 'omni_user_data';

function getAuthHeaders(headers: Record<string, string> = {}): Record<string, string> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    return {
      ...headers,
      Authorization: `Bearer ${token}`,
    };
  }
  return headers;
}

export const api = {
  // Auth & Session
  getStoredToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },

  getStoredUser(): User | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  setAuthSession(token: string | null, user: User | null) {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  },

  async signUp(data: { email: string; password: string; name?: string }): Promise<{ user: User; token: string; message: string }> {
    const res = await fetch(`${API_BASE}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to create account');
    this.setAuthSession(json.token, json.user);
    return json;
  },

  async signIn(data: { email: string; password: string }): Promise<{ user: User; token: string; message: string }> {
    const res = await fetch(`${API_BASE}/auth/signin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to sign in');
    this.setAuthSession(json.token, json.user);
    return json;
  },

  async getMe(): Promise<User> {
    const token = this.getStoredToken();
    if (!token) throw new Error('No auth token stored');
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getAuthHeaders(),
    });
    const json = await res.json();
    if (!res.ok) {
      this.setAuthSession(null, null);
      throw new Error(json.error || 'Session expired');
    }
    this.setAuthSession(token, json.user);
    return json.user;
  },

  async signOut(): Promise<void> {
    try {
      await fetch(`${API_BASE}/auth/signout`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });
    } catch {
      // Ignore network errors on signout
    } finally {
      this.setAuthSession(null, null);
    }
  },

  async forgotPassword(email: string): Promise<{ success: boolean; message: string; resetToken?: string }> {
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to request password reset');
    return json;
  },

  async resetPassword(token: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to reset password');
    return json;
  },

  // Models
  async getModels(): Promise<AIModelInfo[]> {
    const res = await fetch(`${API_BASE}/providers/models`, {
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch models');
    return res.json();
  },


  // Providers & Keys
  async getProviderStatus(): Promise<ProviderStatus> {
    const res = await fetch(`${API_BASE}/providers/status`);
    if (!res.ok) throw new Error('Failed to fetch provider status');
    return res.json();
  },

  async saveProviderKey(provider: string, key: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/providers/key`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, key }),
    });
    if (!res.ok) throw new Error('Failed to save API key');
    return res.json();
  },

  async testProviderConnection(provider: string, keyOverride?: string): Promise<{ success: boolean; message: string; modelCount?: number }> {
    const res = await fetch(`${API_BASE}/providers/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, keyOverride }),
    });
    return res.json();
  },

  // Conversations
  async getConversations(): Promise<Conversation[]> {
    const res = await fetch(`${API_BASE}/conversations`);
    if (!res.ok) throw new Error('Failed to fetch conversations');
    return res.json();
  },

  async getConversation(id: string): Promise<Conversation> {
    const res = await fetch(`${API_BASE}/conversations/${id}`);
    if (!res.ok) throw new Error('Failed to fetch conversation');
    return res.json();
  },

  async createConversation(data: Partial<Conversation>): Promise<Conversation> {
    const res = await fetch(`${API_BASE}/conversations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create conversation');
    return res.json();
  },

  async updateConversation(id: string, data: Partial<Conversation>): Promise<Conversation> {
    const res = await fetch(`${API_BASE}/conversations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update conversation');
    return res.json();
  },

  async deleteConversation(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`${API_BASE}/conversations/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete conversation');
    return res.json();
  },

  // Prompts
  async getPrompts(): Promise<PromptTemplate[]> {
    const res = await fetch(`${API_BASE}/prompts`);
    if (!res.ok) throw new Error('Failed to fetch prompts');
    return res.json();
  },

  async createPrompt(prompt: Partial<PromptTemplate>): Promise<PromptTemplate> {
    const res = await fetch(`${API_BASE}/prompts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prompt),
    });
    if (!res.ok) throw new Error('Failed to create prompt');
    return res.json();
  },

  async deletePrompt(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`${API_BASE}/prompts/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete prompt');
    return res.json();
  },

  // Router Recommendation
  async getRouteRecommendation(prompt: string, preference?: string): Promise<RouteRecommendation> {
    const res = await fetch(`${API_BASE}/chat/route-recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, preference }),
    });
    if (!res.ok) throw new Error('Failed to get recommendation');
    return res.json();
  },

  // Compare Models
  async compareModels(prompt: string, modelIds: string[], systemPrompt?: string): Promise<{ results: any[] }> {
    const res = await fetch(`${API_BASE}/chat/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, modelIds, systemPrompt }),
    });
    if (!res.ok) throw new Error('Failed to compare models');
    return res.json();
  },

  // Image Generation
  async generateImage(params: {
    prompt: string;
    model?: string;
    width?: number;
    height?: number;
    seed?: number;
    enhance?: boolean;
    conversationId?: string;
    userMessageId?: string;
  }): Promise<{
    success: boolean;
    imageUrl: string;
    filename: string;
    prompt: string;
    model: string;
    width: number;
    height: number;
    latencyMs: number;
    content: string;
    metrics: any;
  }> {
    const res = await fetch(`${API_BASE}/chat/generate-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to generate image');
    return json;
  },

  // Analytics
  async getAnalytics(): Promise<AnalyticsData> {
    const res = await fetch(`${API_BASE}/analytics`);
    if (!res.ok) throw new Error('Failed to fetch analytics');
    return res.json();
  },

  // Streaming Chat with abort support
  streamChat(
    params: {
      conversationId?: string;
      modelId: string;
      messages: { role: string; content: string }[];
      systemPrompt?: string;
      userMessageId?: string;
    },
    callbacks: {
      onToken: (token: string) => void;
      onThinking?: (thought: string) => void;
      onDone: (data: any) => void;
      onError: (err: any) => void;
    },
    signal?: AbortSignal
  ) {
    fetch(`${API_BASE}/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        if (!response.body) {
          throw new Error('No readable stream');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('data: ')) {
              try {
                const event = JSON.parse(trimmed.slice(6));
                if (event.type === 'token') {
                  callbacks.onToken(event.token);
                } else if (event.type === 'thinking') {
                  callbacks.onThinking?.(event.thought);
                } else if (event.type === 'done') {
                  callbacks.onDone(event);
                } else if (event.type === 'error') {
                  callbacks.onError(new Error(event.error));
                }
              } catch (e) {
                // Ignore chunk parse errors
              }
            }
          }
        }
      })
      .catch((err) => {
        if (err.name === 'AbortError') {
          console.log('Stream aborted by user');
        } else {
          callbacks.onError(err);
        }
      });
  }
};
