import { useEffect, useRef, useState } from "react";
import {
  CheckCircle,
  Lock,
  X,
} from "lucide-react";
import Turnstile from "../components/Turnstile";
import { useDialog } from "../hooks/useDialog";
import { turnstileEnabled } from "../lib/captcha";
import { supabase } from "../lib/supabase";
import { LoadingSpinner } from "../components/LoadingSpinner";

export const ForgotPasswordModal = ({ isOpen, onClose, showToast }) => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const captchaRef = useRef(null);
  const dialogRef = useDialog(isOpen, onClose);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "unset";
    return () => (document.body.style.overflow = "unset");
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      showToast("Please enter a valid email address", "warning");
      return;
    }

    if (turnstileEnabled && !captchaRef.current?.getToken()) {
      showToast("Please complete the security check", "warning");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
        captchaToken: captchaRef.current?.getToken(),
      });

      if (error) {
       
        throw error;
      }

      setEmailSent(true);
      showToast(
        "Password reset link sent! Please check your email.",
        "success"
      );

    
      setTimeout(() => {
        setEmail("");
        setEmailSent(false);
        onClose();
      }, 3000);
    } catch (err) {
      
      showToast(
        err.message || "Failed to send reset email. Please try again.",
        "error"
      );
    } finally {
      setLoading(false);
      captchaRef.current?.reset();
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Reset password"
      className="fixed inset-0 bg-black/95 z-[101] flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto">
      <div className="bg-gradient-to-br from-zinc-900 to-black rounded-2xl p-8 max-w-md w-full relative border border-zinc-800 shadow-2xl my-8">
        <button
          onClick={onClose}
          aria-label="Close" className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-red-500/20 p-3 rounded-xl">
            <Lock className="w-7 h-7 text-red-500" />
          </div>
          <h2 className="text-2xl font-black uppercase text-white">
            RESET PASSWORD
          </h2>
        </div>

        {!emailSent ? (
          <>
            <p className="text-gray-400 text-sm mb-6">
              Enter your email address and we'll send you a link to reset your
              password.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none transition-colors"
                />
              </div>

              <div className="flex justify-center">
                <Turnstile ref={captchaRef} />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white py-3 rounded-lg font-bold uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center"
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <LoadingSpinner size="sm" />
                    <span>SENDING</span>
                  </div>
                ) : (
                  <span>SEND RESET LINK</span>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full text-gray-400 hover:text-white text-sm transition-colors"
              >
                Back to Login
              </button>
            </form>
          </>
        ) : (
          <div className="text-center py-8">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">Email Sent!</h3>
            <p className="text-gray-400 text-sm">
              Check your inbox for the password reset link.
              <br />
              Don't forget to check your spam folder.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
