'use client';
import React, { useState, useEffect, Suspense } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import SafeImage from '@/components/SafeImage';
import {
  KeyRound,
  Mail,
  User,
  Compass,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  XCircle,
  ShieldCheck,
} from 'lucide-react';

function LoginPageContent({
  initialMode,
  callbackUrl,
}: {
  initialMode: boolean;
  callbackUrl: string;
}) {
  const router = useRouter();

  const [isSignUp, setIsSignUp] = useState(initialMode);
  const [roleType, setRoleType] = useState('GUEST');

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Email Verification
  const [showVerification, setShowVerification] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendLoading, setResendLoading] = useState(false);

  // Error / Loading
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Forgot Password
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2 | 3>(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotSuccessMsg, setForgotSuccessMsg] = useState('');

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[@$!%*?&]/.test(password);
  const isPasswordValid =
    hasMinLength && hasUppercase && hasLowercase && hasNumber && hasSpecial;

  const hasForgotMinLength = newPassword.length >= 8;
  const hasForgotUppercase = /[A-Z]/.test(newPassword);
  const hasForgotLowercase = /[a-z]/.test(newPassword);
  const hasForgotNumber = /\d/.test(newPassword);
  const hasForgotSpecial = /[@$!%*?&]/.test(newPassword);
  const isForgotNewPasswordValid =
    hasForgotMinLength &&
    hasForgotUppercase &&
    hasForgotLowercase &&
    hasForgotNumber &&
    hasForgotSpecial;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (isSignUp) {
      if (!isPasswordValid) {
        setError('Password does not satisfy complexity requirements.');
        setLoading(false);
        return;
      }
      try {
        const res = await fetch('/api/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fullName, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Registration failed');
          setLoading(false);
          return;
        }
        if (data.needsVerification) {
          setVerificationEmail(email);
          setShowVerification(true);
          setResendCooldown(60);
          setLoading(false);
        }
      } catch {
        setError('An unexpected error occurred during sign up.');
        setLoading(false);
      }
    } else {
      const cleanEmail = email.trim().toLowerCase();
      try {
        const preCheck = await fetch('/api/auth/pre-check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, password, roleType }),
        });
        const checkData = await preCheck.json();

        if (!preCheck.ok) {
          if (checkData.error === 'EmailNotVerified') {
            setVerificationEmail(checkData.email || cleanEmail);
            setShowVerification(true);
            setResendCooldown(60);
            setLoading(false);
            return;
          }
          setError(checkData.error || 'Invalid email, password, or portal type.');
          setLoading(false);
          return;
        }

        const effectiveRoleType = checkData.detectedRoleType || roleType;
        if (effectiveRoleType !== roleType) {
          setRoleType(effectiveRoleType);
        }

        const loginRes = await signIn('credentials', {
          redirect: false,
          email: checkData.normalizedEmail || cleanEmail,
          password,
          roleType: effectiveRoleType,
        });

        if (loginRes?.error) {
          setError('Invalid email, password, or portal type.');
        } else {
          router.push(callbackUrl);
        }
      } catch {
        setError('An error occurred during sign in.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleVerifyCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/signup/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: verificationEmail, code: verificationCode.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Verification code check failed.');
        setLoading(false);
      } else {
        const loginRes = await signIn('credentials', {
          redirect: false,
          email: verificationEmail,
          password,
          roleType: 'GUEST',
        });

        if (loginRes?.error) {
          setError('Verification succeeded. Please sign in manually.');
          setShowVerification(false);
          setIsSignUp(false);
          setLoading(false);
        } else {
          router.push(callbackUrl);
        }
      }
    } catch {
      setError('An error occurred during verification code confirmation.');
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setError('');
    setResendLoading(true);
    try {
      const res = await fetch('/api/signup/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: verificationEmail }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Failed to dispatch verification code.');
      else setResendCooldown(60);
    } catch {
      setError('An error occurred while resending the code.');
    } finally {
      setResendLoading(false);
    }
  };

  const handleRequestResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Failed to dispatch reset code.');
      else setForgotStep(2);
    } catch {
      setError('An error occurred while requesting password reset.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!isForgotNewPasswordValid) {
      setError('New password does not satisfy complexity requirements.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail, code: forgotCode, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Failed resetting password.');
      else {
        setForgotSuccessMsg(data.message || 'Password updated successfully!');
        setForgotStep(3);
      }
    } catch {
      setError('An error occurred while setting your new password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#141414] text-[#E5E5E5] px-4 py-24 sm:py-28 relative overflow-x-clip w-full">
      <div className="absolute top-[10%] left-[-15%] w-[450px] h-[450px] bg-brand-accent/6 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[10%] right-[-15%] w-[450px] h-[450px] bg-brand-accent/5 rounded-full blur-[140px] pointer-events-none" />

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-white/10 bg-[#1A1A1A] shadow-2xl relative z-10">
        {/* Left Editorial Visual Panel (Desktop) */}
        <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 bg-[#0D0D0D] border-r border-white/8">
          <SafeImage
            src="https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&q=80&w=1200"
            alt="bookme.com luxury resort sanctuary"
            fill
            priority
            className="object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0D] via-[#0D0D0D]/55 to-[#0D0D0D]/40" />

          <div className="relative z-10 flex items-center gap-2.5">
            <Compass className="h-5 w-5 text-brand-accent" />
            <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-brand-accent">
              Private Member Access
            </span>
          </div>

          <div className="relative z-10 space-y-4">
            <h1 className="font-heading text-4xl text-white leading-tight">
              Quiet Luxury, Reserved Effortlessly.
            </h1>
            <p className="text-sm text-[#C2BEB8] leading-relaxed">
              Manage upcoming villa reservations, save curated sanctuaries, and coordinate bespoke concierge services in one place.
            </p>
            <div className="pt-4 border-t border-white/10 flex items-center gap-2.5 text-xs text-[#D6D3CE]">
              <ShieldCheck className="h-4 w-4 text-brand-accent shrink-0" />
              <span>Protected with verified email authentication &amp; encrypted sessions</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-6 p-6 sm:p-10 md:p-12 flex flex-col justify-center">
          {showForgotPassword ? (
            <div className="space-y-6">
              <div className="text-center select-none">
                <Compass className="mx-auto h-10 w-10 text-brand-accent animate-spin-slow" />
                <h2 className="mt-4 font-heading text-2xl sm:text-3xl text-white">
                  {forgotStep === 1 && 'Reset Password'}
                  {forgotStep === 2 && 'Set New Password'}
                  {forgotStep === 3 && 'Password Updated'}
                </h2>
                <p className="mt-2 text-xs text-[#A0A0A0] leading-relaxed">
                  {forgotStep === 1 &&
                    'Enter your registered email address to receive a 6-digit security reset code.'}
                  {forgotStep === 2 &&
                    `Enter the 6-digit code sent to ${forgotEmail} and choose a new password.`}
                  {forgotStep === 3 && 'Your account credentials have been securely updated.'}
                </p>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-950/50 border border-rose-500/25 p-3.5 text-center text-xs text-rose-300 font-medium">
                  {error}
                </div>
              )}

              {forgotStep === 1 && (
                <form onSubmit={handleRequestResetCode} className="space-y-5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                      Registered Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[#73706B]" />
                      <input
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full rounded-xl bg-[#141414] border border-white/10 focus:border-brand-accent focus:outline-none py-3 pl-10 pr-4 text-sm text-white placeholder-[#555] transition-colors"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white py-3.5 text-xs font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{loading ? 'Sending Code...' : 'Send Reset Code'}</span>
                  </button>
                </form>
              )}

              {forgotStep === 2 && (
                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5 text-center">
                      6-Digit Reset Code
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={forgotCode}
                      onChange={(e) => setForgotCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      className="w-full rounded-xl bg-[#141414] border border-white/10 focus:border-brand-accent focus:outline-none py-3 px-3 text-center text-lg font-mono font-bold tracking-[6px] text-white placeholder-[#444]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                      New Password
                    </label>
                    <div className="relative">
                      <KeyRound className="absolute left-3.5 top-3.5 h-4 w-4 text-[#73706B]" />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl bg-[#141414] border border-white/10 focus:border-brand-accent focus:outline-none py-3 pl-10 pr-12 text-sm text-white placeholder-[#555]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3.5 top-3.5 text-[#73706B] hover:text-white cursor-pointer"
                      >
                        {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <KeyRound className="absolute left-3.5 top-3.5 h-4 w-4 text-[#73706B]" />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl bg-[#141414] border border-white/10 focus:border-brand-accent focus:outline-none py-3 pl-10 pr-12 text-sm text-white placeholder-[#555]"
                      />
                    </div>
                  </div>

                  {newPassword.length > 0 && (
                    <div className="bg-[#141414] border border-white/8 p-3 rounded-xl space-y-2 text-[10px]">
                      <div className="grid grid-cols-2 gap-1.5 font-medium">
                        {[
                          [hasForgotMinLength, '8+ Characters'],
                          [hasForgotUppercase, 'Uppercase (A-Z)'],
                          [hasForgotLowercase, 'Lowercase (a-z)'],
                          [hasForgotNumber, 'Number (0-9)'],
                          [hasForgotSpecial, 'Special (@$!%*?&)'],
                        ].map(([ok, label], idx) => (
                          <div key={idx} className="flex items-center gap-1.5">
                            {ok ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 text-[#555] shrink-0" />
                            )}
                            <span className={ok ? 'text-emerald-400' : 'text-[#8A8A8A]'}>
                              {label as string}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || !isForgotNewPasswordValid || newPassword !== confirmPassword}
                    className="w-full rounded-xl py-3.5 text-xs font-bold uppercase tracking-widest text-white bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-45 cursor-pointer flex items-center justify-center gap-2"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{loading ? 'Updating...' : 'Reset Password'}</span>
                  </button>
                </form>
              )}

              {forgotStep === 3 && (
                <div className="text-center space-y-5">
                  <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <p className="text-sm text-[#D6D3CE]">{forgotSuccessMsg}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPassword(false);
                      setForgotStep(1);
                      setError('');
                    }}
                    className="w-full rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white py-3.5 text-xs font-bold uppercase tracking-widest cursor-pointer"
                  >
                    Sign In Now
                  </button>
                </div>
              )}

              {forgotStep !== 3 && (
                <div className="text-center pt-3 border-t border-white/8">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPassword(false);
                      setForgotStep(1);
                      setError('');
                    }}
                    className="text-xs text-[#8A8A8A] hover:text-white uppercase tracking-wider font-bold cursor-pointer"
                  >
                    Return to Sign In
                  </button>
                </div>
              )}
            </div>
          ) : showVerification ? (
            <div className="space-y-6">
              <div className="text-center select-none">
                <Compass className="mx-auto h-10 w-10 text-brand-accent animate-spin-slow" />
                <h2 className="mt-4 font-heading text-2xl sm:text-3xl text-white">
                  Confirm Your Email
                </h2>
                <p className="mt-2 text-xs text-[#A0A0A0] leading-relaxed">
                  We dispatched a 6-digit code to <strong className="text-white">{verificationEmail}</strong>.
                </p>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-950/50 border border-rose-500/25 p-3.5 text-center text-xs text-rose-300 font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleVerifyCodeSubmit} className="space-y-5">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5 text-center">
                    Verification Code
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="w-full rounded-xl bg-[#141414] border border-white/10 focus:border-brand-accent focus:outline-none py-3.5 px-3 text-center text-xl font-mono font-bold tracking-[6px] text-white placeholder-[#444]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-brand-accent hover:bg-brand-accent-hover text-white py-3.5 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{loading ? 'Verifying...' : 'Verify Code'}</span>
                </button>
              </form>

              <div className="flex flex-col items-center gap-2.5 pt-4 border-t border-white/8">
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={resendCooldown > 0 || resendLoading}
                  className={`text-xs uppercase tracking-wider font-semibold flex items-center gap-1.5 ${
                    resendCooldown > 0
                      ? 'text-[#8A8A8A] cursor-not-allowed'
                      : 'text-brand-accent hover:text-white cursor-pointer'
                  }`}
                >
                  {resendLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {resendCooldown > 0 ? `Resend Code in ${resendCooldown}s` : 'Resend Code'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowVerification(false)}
                  className="text-[11px] text-[#8A8A8A] hover:text-white uppercase tracking-wider font-bold cursor-pointer"
                >
                  Return to Login
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="text-center lg:text-left">
                <Compass className="mx-auto lg:mx-0 h-9 w-9 text-brand-accent mb-3 lg:hidden" />
                <h2 className="font-heading text-3xl font-normal tracking-tight text-white">
                  {isSignUp ? 'Create Guest Profile' : 'Welcome Back'}
                </h2>
                <p className="mt-1.5 text-xs text-[#A0A0A0]">
                  {isSignUp
                    ? 'Join bookme.com to reserve suites and curate favorites'
                    : 'Sign in to manage bookings, favorites, or resort operations'}
                </p>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-950/50 border border-rose-500/25 p-3.5 text-center text-xs text-rose-300 font-medium">
                  {error}
                </div>
              )}

              <form className="space-y-5" onSubmit={handleSubmit}>
                {!isSignUp && (
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#141414] p-1 border border-white/8">
                    <button
                      type="button"
                      onClick={() => setRoleType('GUEST')}
                      className={`py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                        roleType === 'GUEST'
                          ? 'bg-brand-accent text-white shadow'
                          : 'text-[#8A8A8A] hover:text-white'
                      }`}
                    >
                      Guest Portal
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoleType('STAFF')}
                      className={`py-2.5 text-xs font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                        roleType === 'STAFF'
                          ? 'bg-brand-accent text-white shadow'
                          : 'text-[#8A8A8A] hover:text-white'
                      }`}
                    >
                      Staff &amp; Admin
                    </button>
                  </div>
                )}

                <div className="space-y-4">
                  {isSignUp && (
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-3.5 h-4 w-4 text-[#73706B]" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="John Doe"
                          className="w-full rounded-xl bg-[#141414] border border-white/10 focus:border-brand-accent focus:outline-none py-3 pl-10 pr-4 text-sm text-white placeholder-[#555]"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[#73706B]" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full rounded-xl bg-[#141414] border border-white/10 focus:border-brand-accent focus:outline-none py-3 pl-10 pr-4 text-sm text-white placeholder-[#555]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8A8A8A] mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <KeyRound className="absolute left-3.5 top-3.5 h-4 w-4 text-[#73706B]" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl bg-[#141414] border border-white/10 focus:border-brand-accent focus:outline-none py-3 pl-10 pr-12 text-sm text-white placeholder-[#555]"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3.5 text-[#73706B] hover:text-white cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    {!isSignUp && (
                      <div className="flex justify-end mt-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setShowForgotPassword(true);
                            setForgotEmail(email);
                            setError('');
                          }}
                          className="text-[11px] text-brand-accent hover:text-white font-semibold transition-colors cursor-pointer"
                        >
                          Forgot Password?
                        </button>
                      </div>
                    )}
                  </div>

                  {isSignUp && password.length > 0 && (
                    <div className="bg-[#141414] border border-white/8 p-3 rounded-xl space-y-2 text-[10px]">
                      <span className="block font-bold text-[#8A8A8A] uppercase tracking-wider">
                        Password Requirements
                      </span>
                      <div className="grid grid-cols-2 gap-1.5 font-medium">
                        {[
                          [hasMinLength, '8+ Characters'],
                          [hasUppercase, 'Uppercase (A-Z)'],
                          [hasLowercase, 'Lowercase (a-z)'],
                          [hasNumber, 'Number (0-9)'],
                          [hasSpecial, 'Special (@$!%*?&)'],
                        ].map(([ok, label], idx) => (
                          <div key={idx} className="flex items-center gap-1.5">
                            {ok ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 text-[#555] shrink-0" />
                            )}
                            <span className={ok ? 'text-emerald-400' : 'text-[#8A8A8A]'}>
                              {label as string}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading || (isSignUp && !isPasswordValid)}
                  className="w-full rounded-xl py-3.5 text-xs font-bold uppercase tracking-widest text-white bg-brand-accent hover:bg-brand-accent-hover disabled:opacity-45 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{loading ? 'Processing...' : isSignUp ? 'Create Account' : 'Sign In'}</span>
                </button>
              </form>

              {(!isSignUp || roleType === 'GUEST') && (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="border-t border-white/10 flex-1" />
                    <span className="text-[10px] uppercase font-bold text-[#73706B] tracking-widest">
                      OR
                    </span>
                    <div className="border-t border-white/10 flex-1" />
                  </div>

                  <button
                    type="button"
                    onClick={() => signIn('google', { callbackUrl })}
                    className="w-full rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 py-3 text-xs font-semibold text-white transition-all flex items-center justify-center gap-3 cursor-pointer"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </button>
                </div>
              )}

              <div className="text-center pt-4 border-t border-white/8">
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(!isSignUp);
                    setError('');
                  }}
                  className="text-xs text-brand-accent hover:text-white transition-colors uppercase tracking-wider font-semibold cursor-pointer"
                >
                  {isSignUp
                    ? 'Already have an account? Sign In'
                    : "Don't have a profile? Create Account"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function LoginSearchWrapper() {
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('tab') === 'register';
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';
  return (
    <LoginPageContent
      key={initialMode ? 'register' : 'signin'}
      initialMode={initialMode}
      callbackUrl={callbackUrl}
    />
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#141414] flex items-center justify-center">
          <Loader2 className="h-8 w-8 text-brand-accent animate-spin" />
        </div>
      }
    >
      <LoginSearchWrapper />
    </Suspense>
  );
}
