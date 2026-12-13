import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  RecaptchaVerifier,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  updateProfile,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import {
  auth,
  FIREBASE_PROJECT_ID,
  googleProvider,
} from '../lib/firebase.ts';

interface LoginPageProps {
  currentUser: User | null;
  onSuccess: () => void;
  onBack: () => void;
}

type AuthTab = 'email' | 'phone';

function mapFirebaseAuthError(err: unknown): {
  message: string;
  needsConsoleProvider?: 'Email/Password' | 'Phone';
} {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err);

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return { message: 'Sign-in popup was closed before completing authentication.' };
  }
  if (code === 'auth/popup-blocked') {
    return {
      message:
        'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.',
    };
  }
  if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
    const isPhone = rawMessage.toLowerCase().includes('phone') || code === 'auth/configuration-not-found';
    return {
      message: isPhone
        ? 'Phone sign-in is not yet enabled in Firebase Console for this project.'
        : 'Email/Password sign-in is not yet enabled in Firebase Console for this project.',
      needsConsoleProvider: isPhone ? 'Phone' : 'Email/Password',
    };
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return { message: 'Invalid email or password. Please check your credentials and retry.' };
  }
  if (code === 'auth/email-already-in-use') {
    return { message: 'An account with this email already exists. Switch to Sign In instead.' };
  }
  if (code === 'auth/weak-password') {
    return { message: 'Password must be at least 6 characters long.' };
  }
  if (code === 'auth/invalid-email') {
    return { message: 'Please enter a valid email address.' };
  }
  if (code === 'auth/invalid-phone-number') {
    return {
      message:
        'Please enter a valid phone number in international format (e.g., +1 555 234 5678).',
    };
  }
  if (code === 'auth/invalid-verification-code') {
    return { message: 'The 6-digit verification code is incorrect. Please check and retry.' };
  }
  if (code === 'auth/too-many-requests') {
    return { message: 'Too many sign-in attempts. Please wait a few minutes and try again.' };
  }

  return { message: rawMessage || 'Unable to sign in right now. Please try again.' };
}

export function LoginPage({ currentUser, onSuccess, onBack }: LoginPageProps) {
  const [authTab, setAuthTab] = React.useState<AuthTab>('email');
  const [emailMode, setEmailMode] = React.useState<'signin' | 'signup'>('signin');

  const [fullName, setFullName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');

  const [phoneNumber, setPhoneNumber] = React.useState('');
  const [otpCode, setOtpCode] = React.useState('');
  const [confirmationResult, setConfirmationResult] =
    React.useState<ConfirmationResult | null>(null);

  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [consoleProviderHint, setConsoleProviderHint] = React.useState<
    'Email/Password' | 'Phone' | null
  >(null);
  const [infoMsg, setInfoMsg] = React.useState<string | null>(null);

  const recaptchaRef = React.useRef<RecaptchaVerifier | null>(null);

  React.useEffect(() => {
    return () => {
      if (recaptchaRef.current) {
        recaptchaRef.current.clear();
        recaptchaRef.current = null;
      }
    };
  }, []);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setConsoleProviderHint(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess();
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
      setConsoleProviderHint(mapped.needsConsoleProvider ?? null);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setConsoleProviderHint(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      if (emailMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: fullName.trim() });
        }
        await sendEmailVerification(cred.user).catch(() => undefined);
        onSuccess();
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onSuccess();
      }
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
      setConsoleProviderHint(mapped.needsConsoleProvider ?? null);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('Enter your email address above first so we can send a reset link.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfoMsg(`Password reset email sent to ${email.trim()}.`);
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setConsoleProviderHint(null);

    const trimmed = phoneNumber.trim();
    if (!trimmed.startsWith('+') || trimmed.replace(/\D/g, '').length < 7) {
      setErrorMsg(
        'Enter your phone number with country code (for example: +1 555 234 5678).'
      );
      return;
    }

    setLoading(true);
    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, 'briefready-recaptcha-container', {
          size: 'invisible',
        });
      }
      const result = await signInWithPhoneNumber(auth, trimmed, recaptchaRef.current);
      setConfirmationResult(result);
      setInfoMsg(`Verification code sent to ${trimmed}.`);
    } catch (err) {
      if (recaptchaRef.current) {
        recaptchaRef.current.clear();
        recaptchaRef.current = null;
      }
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
      setConsoleProviderHint(mapped.needsConsoleProvider ?? null);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult) return;
    setErrorMsg(null);

    if (otpCode.trim().length < 6) {
      setErrorMsg('Please enter the 6-digit SMS code.');
      return;
    }

    setLoading(true);
    try {
      await confirmationResult.confirm(otpCode.trim());
      onSuccess();
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="max-w-md mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#14213D] transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to BriefReady
      </button>

      <div className="bg-white border border-[#E8EEF7] rounded-[14px] p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]">
            <ShieldCheck className="w-4 h-4 text-[#0D9488]" />
            BriefReady Account Access
          </div>
          <h1 className="text-2xl font-bold text-[#14213D] font-display">
            Sign in to BriefReady
          </h1>
          <p className="text-sm text-[#64748B]">
            Use your Google (Gmail) account, email address, or phone number.
          </p>
        </div>

        {currentUser && (
          <div className="rounded-[10px] bg-[#F0FDF4] border border-[#16A34A]/25 px-3.5 py-2.5 text-xs text-[#14213D] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span>
              Currently signed in as{' '}
              <span className="font-semibold">
                {currentUser.email || currentUser.phoneNumber || currentUser.displayName}
              </span>
              .
            </span>
          </div>
        )}

        {/* Primary Google / Gmail Sign-In */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-[#14213D] bg-white border border-[#E8EEF7] hover:bg-[#F4F7FB] rounded-[10px] shadow-xs transition-colors disabled:opacity-60"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          Continue with Google (Gmail)
        </button>

        <div className="relative flex items-center">
          <div className="flex-grow border-t border-[#E8EEF7]" />
          <span className="px-3 text-xs text-[#64748B]">or use email or phone</span>
          <div className="flex-grow border-t border-[#E8EEF7]" />
        </div>

        {/* Email / Phone Method Switcher */}
        <div
          className="grid grid-cols-2 gap-2 p-1 rounded-[10px] bg-[#F4F7FB] border border-[#E8EEF7]"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={authTab === 'email'}
            onClick={() => {
              setAuthTab('email');
              setErrorMsg(null);
              setInfoMsg(null);
              setConsoleProviderHint(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-[8px] transition-colors ${
              authTab === 'email'
                ? 'bg-white text-[#14213D] shadow-xs'
                : 'text-[#64748B] hover:text-[#14213D]'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            Email
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authTab === 'phone'}
            onClick={() => {
              setAuthTab('phone');
              setErrorMsg(null);
              setInfoMsg(null);
              setConsoleProviderHint(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-[8px] transition-colors ${
              authTab === 'phone'
                ? 'bg-white text-[#14213D] shadow-xs'
                : 'text-[#64748B] hover:text-[#14213D]'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            Phone Number
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-[10px] bg-[#FEF2F2] border border-[#DC6262]/30 px-3.5 py-3 text-xs text-[#991B1B] space-y-1.5"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#DC6262] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            {consoleProviderHint && (
              <p className="pl-6 text-[#64748B]">
                To activate <span className="font-semibold">{consoleProviderHint}</span>: open
                Firebase Console for project{' '}
                <span className="font-mono text-[#14213D]">{FIREBASE_PROJECT_ID}</span> &rarr;
                Authentication &rarr; Sign-in method &rarr; enable{' '}
                <span className="font-semibold">{consoleProviderHint}</span>. Google sign-in
                above works immediately.
              </p>
            )}
          </div>
        )}

        {infoMsg && (
          <div className="rounded-[10px] bg-[#F0FDF4] border border-[#16A34A]/25 px-3.5 py-2.5 text-xs text-[#14213D] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        {authTab === 'email' ? (
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {emailMode === 'signup' && (
              <div>
                <label
                  htmlFor="login-name"
                  className="block text-xs font-semibold text-[#14213D] mb-1.5"
                >
                  Full Name (optional)
                </label>
                <input
                  id="login-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 px-3.5 py-2.5 text-sm text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-[#14213D] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 px-3.5 py-2.5 text-sm text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[#14213D]"
                >
                  Password
                </label>
                {emailMode === 'signin' && (
                  <button
                    type="button"
                    onClick={handlePasswordReset}
                    disabled={loading}
                    className="text-xs font-medium text-[#3563E9] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="login-password"
                type="password"
                autoComplete={emailMode === 'signup' ? 'new-password' : 'current-password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 px-3.5 py-2.5 text-sm text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] shadow-xs transition-colors disabled:opacity-60"
            >
              {loading
                ? 'Please wait...'
                : emailMode === 'signup'
                  ? 'Create Account'
                  : 'Sign In with Email'}
            </button>

            <p className="text-center text-xs text-[#64748B]">
              {emailMode === 'signin' ? (
                <>
                  New to BriefReady?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setEmailMode('signup');
                      setErrorMsg(null);
                    }}
                    className="font-semibold text-[#3563E9] hover:underline"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setEmailMode('signin');
                      setErrorMsg(null);
                    }}
                    className="font-semibold text-[#3563E9] hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </form>
        ) : !confirmationResult ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label
                htmlFor="login-phone"
                className="block text-xs font-semibold text-[#14213D] mb-1.5"
              >
                Mobile Number (with country code)
              </label>
              <input
                id="login-phone"
                type="tel"
                autoComplete="tel"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+1 555 234 5678"
                className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 px-3.5 py-2.5 text-sm text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
              />
              <p className="mt-1 text-xs text-[#64748B]">
                We will send a one-time SMS verification code.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] shadow-xs transition-colors disabled:opacity-60"
            >
              {loading ? 'Sending code...' : 'Send Verification Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label
                htmlFor="login-otp"
                className="block text-xs font-semibold text-[#14213D] mb-1.5"
              >
                6-Digit Verification Code
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                <input
                  id="login-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full rounded-[10px] border border-[#E8EEF7] bg-[#F4F7FB]/50 pl-10 pr-3.5 py-2.5 text-sm font-mono tracking-widest text-[#14213D] focus:bg-white focus:border-[#3563E9] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#3563E9] hover:bg-[#2952CC] rounded-[10px] shadow-xs transition-colors disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Verify & Sign In'}
            </button>

            <button
              type="button"
              onClick={() => {
                setConfirmationResult(null);
                setOtpCode('');
                setInfoMsg(null);
              }}
              className="w-full text-center text-xs font-medium text-[#64748B] hover:text-[#14213D]"
            >
              Use a different phone number
            </button>
          </form>
        )}

        <div id="briefready-recaptcha-container" />
      </div>
    </section>
  );
}
