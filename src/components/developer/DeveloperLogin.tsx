import { useState } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { ArrowLeft, Lock, Mail, ShieldCheck } from 'lucide-react';
import { auth, firebaseAuthDomain } from '../../lib/firebase';
import { formatAuthErrorMessage } from '../../lib/estateStore';

interface DeveloperLoginProps {
  brand: string;
  onBackToSite: () => void;
}

export function DeveloperLogin({ brand, onBackToSite }: DeveloperLoginProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSigningIn(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F2EE] text-[#181A1F] flex flex-col">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#DCD7CD] bg-[#FAF9F6] px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="font-display text-base font-bold tracking-tight text-[#181A1F] truncate sm:text-lg">
            {brand}
          </span>
          <span className="hidden text-[#C7C2B7] sm:inline" aria-hidden="true">/</span>
          <span className="hidden text-sm font-medium text-[#545861] whitespace-nowrap sm:inline">
            Developer Portal
          </span>
        </div>

        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-xs font-medium text-[#181A1F] transition-colors hover:bg-[#EFECE6] whitespace-nowrap sm:px-3.5"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Back to Website</span>
          <span className="sm:hidden">Website</span>
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-[1040px] flex-1 items-center px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid w-full grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* Left editorial introduction */}
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#1B4332]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Private Owner Access</span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-[#181A1F] text-balance sm:text-3xl">
              Customize Your Masterplan &amp; Site Settings
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#575B64]">
              Sign in with your authorized Gmail account to add, edit, or remove plots, adjust dimensions and pricing, update project branding, and review private visitor inquiries.
            </p>

            <dl className="mt-8 space-y-4 border-t border-[#DFDBD2] pt-6 text-xs">
              <div>
                <dt className="font-semibold text-[#181A1F]">Single-Owner Protection</dt>
                <dd className="mt-0.5 text-[#575B64]">
                  Only the estate owner&rsquo;s verified Google account can edit plots, change site settings, or read customer inquiries. All other accounts are refused by database rules.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#181A1F]">Direct Live Updates</dt>
                <dd className="mt-0.5 text-[#575B64]">
                  Every change you save updates the public 3D masterplan, scaled 2D blueprint diagrams, plot ledger, and site metrics.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#181A1F]">Authentication Domain</dt>
                <dd className="mt-0.5 font-mono text-[11px] text-[#575B64] break-all">
                  {firebaseAuthDomain}
                </dd>
              </div>
            </dl>
          </div>

          {/* Right Google Sign-In card */}
          <div className="lg:col-span-7">
            <div className="rounded-lg border border-[#D8D3C9] bg-[#FAF9F6] p-6 sm:p-8 shadow-sm">
              <div className="flex items-center gap-2.5 border-b border-[#E6E2D9] pb-4">
                <Mail className="h-4 w-4 text-[#1B4332]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#181A1F]">
                  Owner Sign-In with Gmail
                </h2>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#575B64]">
                Use the Google account registered as the owner of this estate website to open the Developer Console.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-md border border-[#E5B8B5] bg-[#FDF3F2] px-4 py-3 text-xs leading-relaxed text-[#8C2620]"
                >
                  {error}
                </div>
              )}

              <div className="mt-6">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void handleGoogleSignIn()}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-md bg-[#1B4332] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#143426] disabled:opacity-60 sm:w-auto"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{signingIn ? 'Opening Google Sign-In…' : 'Continue with Google'}</span>
                </button>
              </div>

              <div className="mt-6 border-t border-[#E6E2D9] pt-4 text-[11px] leading-relaxed text-[#686C75]">
                A Google account selector popup will open. Keep popups allowed for this page if prompted. Public visitors can browse the 3D masterplan and submit site-visit requests without signing in.
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
