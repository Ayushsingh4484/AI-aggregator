import React, { useState } from 'react';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User as UserIcon,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  ShieldCheck,
  LogOut,
  MessageSquare,
  RefreshCw,
  Copy,
  Check
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { User } from '../types';
import { api } from '../services/api';

interface AuthViewProps {
  currentUser: User | null;
  onAuthSuccess: (user: User) => void;
  onSignOut: () => void;
  onNavigateToChat: () => void;
}

type AuthMode = 'signin' | 'signup' | 'forgot' | 'reset';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AuthView: React.FC<AuthViewProps> = ({
  currentUser,
  onAuthSuccess,
  onSignOut,
  onNavigateToChat,
}) => {
  const [mode, setMode] = useState<AuthMode>('signin');

  // Sign In / Sign Up form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');

  // Forgot / Reset states
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [generatedResetToken, setGeneratedResetToken] = useState<string | null>(null);

  // UI / UX states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  // Email validation helper
  const isEmailValid = EMAIL_REGEX.test(email.trim());
  const isForgotEmailValid = EMAIL_REGEX.test(forgotEmail.trim());

  // Password strength calculation
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: '', color: '' };
    let score = 0;
    if (pass.length >= 6) score += 1;
    if (pass.length >= 10) score += 1;
    if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score += 1;
    if (/[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;

    if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500' };
    if (score <= 3) return { score: 2, label: 'Moderate', color: 'bg-amber-500' };
    return { score: 3, label: 'Strong', color: 'bg-emerald-500' };
  };

  const passwordStrength = getPasswordStrength(password);

  // Clear messages when switching modes
  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  // Sign In Handler
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }
    if (!isEmailValid) {
      setErrorMsg('Please enter a valid email address (e.g. name@example.com).');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.signIn({ email: trimmedEmail, password });
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#E50914', '#B20710', '#FFFFFF', '#333333'],
      });
      setSuccessMsg(`Welcome back, ${response.user.name || response.user.email}!`);
      setTimeout(() => {
        onAuthSuccess(response.user);
        onNavigateToChat();
      }, 700);
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid email or password. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Sign Up Handler
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter an email address.');
      return;
    }
    if (!isEmailValid) {
      setErrorMsg('Please enter a valid email address (e.g. name@example.com).');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please verify both fields.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.signUp({
        email: trimmedEmail,
        password,
        name: name.trim() || undefined,
      });
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#E50914', '#B20710', '#FFFFFF', '#333333'],
      });
      setSuccessMsg('Account created successfully! Directing to workspace...');
      setTimeout(() => {
        onAuthSuccess(response.user);
        onNavigateToChat();
      }, 700);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create account. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Forgot Password Handler
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmed = forgotEmail.trim();
    if (!trimmed || !isForgotEmailValid) {
      setErrorMsg('Please enter a valid email address to receive reset instructions.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.forgotPassword(trimmed);
      setSuccessMsg(res.message);
      if (res.resetToken) {
        setGeneratedResetToken(res.resetToken);
        setResetToken(res.resetToken);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to process reset request. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Reset Password Handler
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!resetToken.trim()) {
      setErrorMsg('Reset token is required.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('Passwords do not match. Please verify both fields.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.resetPassword(resetToken.trim(), newPassword);
      setSuccessMsg(res.message || 'Password successfully updated! You can now sign in.');
      setEmail(forgotEmail || email);
      setPassword(newPassword);
      setTimeout(() => {
        switchMode('signin');
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to reset password. Token may be invalid or expired.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyToken = () => {
    if (generatedResetToken) {
      navigator.clipboard.writeText(generatedResetToken);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2000);
    }
  };

  // If user is already signed in, show modern Profile & Account Card
  if (currentUser) {
    return (
      <div className="flex-1 flex items-center justify-center p-4 md:p-8 bg-black text-white overflow-y-auto">
        {/* Subtle Ambient Red Glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative w-full max-w-lg bg-[#181818] border border-[#2A2A2A] rounded-2xl p-6 md:p-8 shadow-elevated">
          {/* Header */}
          <div className="flex items-center space-x-3 pb-6 border-b border-[#2A2A2A]">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#B20710] to-[#E50914] flex items-center justify-center text-white font-bold text-lg shadow-glow">
              {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : currentUser.email.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-white">{currentUser.name || 'AI User'}</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#E50914]/15 text-[#E50914] border border-[#E50914]/30">
                  Verified
                </span>
              </div>
              <p className="text-xs text-[#A0A0A0]">{currentUser.email}</p>
            </div>
          </div>

          {/* Account Details */}
          <div className="py-6 space-y-3.5">
            <div className="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-[#111111] border border-[#2A2A2A]">
              <span className="text-[#A0A0A0]">Session Status</span>
              <span className="flex items-center space-x-1.5 text-emerald-400 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Active & Authenticated</span>
              </span>
            </div>

            <div className="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-[#111111] border border-[#2A2A2A]">
              <span className="text-[#A0A0A0]">Account Tier</span>
              <span className="font-semibold text-white flex items-center space-x-1">
                <Sparkles className="w-3.5 h-3.5 text-[#E50914]" />
                <span>Personal Pro Tier (Unified Access)</span>
              </span>
            </div>

            <div className="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-[#111111] border border-[#2A2A2A]">
              <span className="text-[#A0A0A0]">Member Since</span>
              <span className="text-[#E5E5E5] font-mono">
                {currentUser.createdAt ? new Date(currentUser.createdAt).toLocaleDateString() : 'Active Member'}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-[#2A2A2A] flex flex-col sm:flex-row gap-3">
            <button
              onClick={onNavigateToChat}
              className="flex-1 flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-glow transition-all hover:scale-[1.01]"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Open Chat Workspace</span>
            </button>

            <button
              onClick={onSignOut}
              className="flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-[#111111] hover:bg-[#202020] border border-[#2A2A2A] hover:border-[#E50914]/50 text-[#A0A0A0] hover:text-[#FFFFFF] text-xs font-medium transition-all"
            >
              <LogOut className="w-4 h-4 text-[#E50914]" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center p-4 md:p-8 bg-black text-white overflow-y-auto relative min-h-screen">
      {/* Ambient Red Glow Backdrop */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[480px] h-[480px] bg-[#E50914]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-md bg-[#181818] border border-[#2A2A2A] rounded-2xl p-6 md:p-8 shadow-elevated transition-all">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#B20710] to-[#E50914] text-white shadow-glow mb-3">
            <Sparkles className="w-6 h-6" />
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center justify-center space-x-1.5">
            <span>gamoraAI</span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#E50914]/15 text-[#E50914] border border-[#E50914]/30 font-semibold">
              Omni
            </span>
          </h1>
          <p className="text-xs text-[#A0A0A0] mt-1">
            {mode === 'signin' && 'Sign in to access your unified multi-model AI suite.'}
            {mode === 'signup' && 'Create your account to unlock Claude, GPT-4o, Gemini & DeepSeek.'}
            {mode === 'forgot' && 'Reset your password securely via email.'}
            {mode === 'reset' && 'Set a new password for your account.'}
          </p>
        </div>

        {/* Tab Selector (Sign In vs Sign Up) */}
        {(mode === 'signin' || mode === 'signup') && (
          <div className="grid grid-cols-2 p-1 mb-6 rounded-xl bg-[#111111] border border-[#2A2A2A]">
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'signin'
                  ? 'bg-[#181818] text-white shadow-subtle border border-[#2A2A2A]'
                  : 'text-[#A0A0A0] hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'signup'
                  ? 'bg-[#181818] text-white shadow-subtle border border-[#2A2A2A]'
                  : 'text-[#A0A0A0] hover:text-white'
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        {/* Error Banner */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-[#E50914]/10 border border-[#E50914]/30 text-[#FF4D58] text-xs flex items-start space-x-2 animate-fade-in">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-[#E50914]" />
            <span className="leading-relaxed">{errorMsg}</span>
          </div>
        )}

        {/* Success Banner */}
        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start space-x-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-400" />
            <span className="leading-relaxed">{successMsg}</span>
          </div>
        )}

        {/* ==================== SIGN IN FORM ==================== */}
        {mode === 'signin' && (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-4 h-4 text-[#737373]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  autoComplete="email"
                  required
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#111111] border text-xs text-white placeholder-[#737373] focus:outline-none transition-all ${
                    email && !isEmailValid
                      ? 'border-[#E50914] focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]'
                      : 'border-[#2A2A2A] focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]'
                  }`}
                />
              </div>
              {email && !isEmailValid && (
                <p className="text-[11px] text-[#FF4D58] mt-1">Please enter a valid email address.</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-[#A0A0A0]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-xs text-[#E50914] hover:text-[#FF4D58] transition-colors"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-[#737373]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#111111] border border-[#2A2A2A] text-xs text-white placeholder-[#737373] focus:outline-none focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-[#737373] hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 rounded-xl bg-primary hover:bg-primary-hover active:bg-primary-dark text-white text-xs font-bold transition-all shadow-glow hover:shadow-glow-lg flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed group cursor-pointer"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </>
              )}
            </button>

            <div className="text-center pt-3 text-xs text-[#A0A0A0]">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="font-semibold text-[#E50914] hover:text-[#FF4D58] transition-colors"
              >
                Sign Up for free
              </button>
            </div>
          </form>
        )}

        {/* ==================== SIGN UP FORM ==================== */}
        {mode === 'signup' && (
          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">
                Full Name <span className="text-[#737373]">(Optional)</span>
              </label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-3 w-4 h-4 text-[#737373]" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Alex Mercer"
                  autoComplete="name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#111111] border border-[#2A2A2A] text-xs text-white placeholder-[#737373] focus:outline-none focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914] transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-4 h-4 text-[#737373]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  autoComplete="email"
                  required
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#111111] border text-xs text-white placeholder-[#737373] focus:outline-none transition-all ${
                    email && !isEmailValid
                      ? 'border-[#E50914] focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]'
                      : 'border-[#2A2A2A] focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]'
                  }`}
                />
              </div>
              {email && !isEmailValid && (
                <p className="text-[11px] text-[#FF4D58] mt-1">Please enter a valid email address.</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">
                Password <span className="text-[#737373]">(Min 6 characters)</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-[#737373]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a secure password"
                  autoComplete="new-password"
                  required
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#111111] border border-[#2A2A2A] text-xs text-white placeholder-[#737373] focus:outline-none focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-[#737373] hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password strength bar */}
              {password && (
                <div className="mt-2">
                  <div className="flex items-center justify-between text-[10px] text-[#A0A0A0] mb-1">
                    <span>Password strength:</span>
                    <span className="font-semibold text-white">{passwordStrength.label}</span>
                  </div>
                  <div className="h-1 w-full bg-[#2A2A2A] rounded-full overflow-hidden flex">
                    <div
                      className={`h-full transition-all duration-300 ${passwordStrength.color}`}
                      style={{ width: `${(passwordStrength.score / 3) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-3 w-4 h-4 text-[#737373]" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  required
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#111111] border text-xs text-white placeholder-[#737373] focus:outline-none transition-all ${
                    confirmPassword && password !== confirmPassword
                      ? 'border-[#E50914] focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]'
                      : 'border-[#2A2A2A] focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-3 text-[#737373] hover:text-white transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword && password !== confirmPassword && (
                <p className="text-[11px] text-[#FF4D58] mt-1">Passwords do not match.</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading || (confirmPassword ? password !== confirmPassword : false)}
              className="w-full mt-2 py-3 rounded-xl bg-primary hover:bg-primary-hover active:bg-primary-dark text-white text-xs font-bold transition-all shadow-glow hover:shadow-glow-lg flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed group cursor-pointer"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </>
              )}
            </button>

            <div className="text-center pt-3 text-xs text-[#A0A0A0]">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="font-semibold text-[#E50914] hover:text-[#FF4D58] transition-colors"
              >
                Sign In
              </button>
            </div>
          </form>
        )}

        {/* ==================== FORGOT PASSWORD FORM ==================== */}
        {mode === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">
                Account Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-4 h-4 text-[#737373]" />
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@example.com"
                  autoComplete="email"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#111111] border border-[#2A2A2A] text-xs text-white placeholder-[#737373] focus:outline-none focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914] transition-all"
                />
              </div>
            </div>

            {/* Generated Reset Token Banner (Seamless Local Testing) */}
            {generatedResetToken && (
              <div className="p-3 rounded-xl bg-[#111111] border border-[#2A2A2A] space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#A0A0A0]">
                  <span className="font-semibold text-white flex items-center space-x-1">
                    <KeyRound className="w-3.5 h-3.5 text-[#E50914]" />
                    <span>Reset Token Generated</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyToken}
                    className="flex items-center space-x-1 text-[#E50914] hover:text-[#FF4D58] transition-colors"
                  >
                    {copiedToken ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedToken ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div className="font-mono text-[10px] text-[#A0A0A0] bg-black p-2 rounded border border-[#2A2A2A] break-all select-all">
                  {generatedResetToken}
                </div>
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="w-full py-1.5 rounded-lg bg-[#E50914]/20 hover:bg-[#E50914]/30 border border-[#E50914]/40 text-[#FFFFFF] text-xs font-semibold transition-colors"
                >
                  Proceed to Reset Password &rarr;
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-glow flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Generating Instructions...</span>
                </>
              ) : (
                <>
                  <span>Send Reset Instructions</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="flex items-center justify-between pt-3 text-xs text-[#A0A0A0]">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="text-[#A0A0A0] hover:text-white transition-colors"
              >
                &larr; Back to Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="text-[#E50914] hover:text-[#FF4D58] transition-colors font-medium"
              >
                Already have a token?
              </button>
            </div>
          </form>
        )}

        {/* ==================== RESET PASSWORD FORM ==================== */}
        {mode === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">
                Reset Token
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3 w-4 h-4 text-[#737373]" />
                <input
                  type="text"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Paste your reset token"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#111111] border border-[#2A2A2A] text-xs text-white placeholder-[#737373] focus:outline-none focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914] font-mono transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">
                New Password <span className="text-[#737373]">(Min 6 characters)</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-4 h-4 text-[#737373]" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  required
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#111111] border border-[#2A2A2A] text-xs text-white placeholder-[#737373] focus:outline-none focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-3 text-[#737373] hover:text-white transition-colors"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A0A0A0] mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-3 w-4 h-4 text-[#737373]" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Repeat new password"
                  autoComplete="new-password"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#111111] border border-[#2A2A2A] text-xs text-white placeholder-[#737373] focus:outline-none focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914] transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-glow flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <span>Save New Password</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="text-center pt-3 text-xs text-[#A0A0A0]">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="text-[#A0A0A0] hover:text-white transition-colors"
              >
                &larr; Back to Sign In
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthView;
