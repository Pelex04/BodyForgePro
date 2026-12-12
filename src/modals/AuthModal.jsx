import { useEffect, useRef, useState } from "react";
import {
  Dumbbell,
  X,
} from "lucide-react";
import Turnstile from "../components/Turnstile";
import { useDialog } from "../hooks/useDialog";
import { turnstileEnabled } from "../lib/captcha";
import { supabase } from "../lib/supabase";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { MIN_PASSWORD_LENGTH } from "../lib/constants";
import { ForgotPasswordModal } from "./ForgotPasswordModal";

export const AuthModal = ({ isOpen, onClose, onSuccess, showToast }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    phone: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const captchaRef = useRef(null);
  const dialogRef = useDialog(isOpen && !showForgotPassword, onClose);
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "unset";
    return () => (document.body.style.overflow = "unset");
  }, [isOpen]);
  if (!isOpen) return null;
  const validateForm = () => {
    const newErrors = {};
    if (!formData.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      newErrors.email = "Invalid email format";
    }
    if (isLogin) {
      // Existing accounts may predate the current rule, so only require a value.
      if (!formData.password) {
        newErrors.password = "Password is required";
      }
    } else if (formData.password.length < MIN_PASSWORD_LENGTH) {
      newErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
    }
    if (!isLogin) {
      if (!formData.name.trim()) newErrors.name = "Name is required";
      if (!formData.phone.match(/^\+?265\d{9}$/)) {
        newErrors.phone = "Invalid phone number (+265xxxxxxxxx)";
      }
    }

    if (turnstileEnabled && !captchaRef.current?.getToken()) {
      newErrors.captcha = "Please complete the security check";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);
    try {
      if (isLogin) {
       

        const { data, error } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
          options: { captchaToken: captchaRef.current?.getToken() },
        });

        if (error) {
         
          throw error;
        }

       

      
        if (!data.user.email_confirmed_at) {
         
          await supabase.auth.signOut();
          throw new Error(
            "Please verify your email before logging in. Check your inbox for the verification link."
          );
        }

        
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("deleted, deleted_at")
          .eq("id", data.user.id)
          .single();

        

        if (profileError && profileError.code !== "PGRST116") {
          
          
          await supabase.auth.signOut();
          throw new Error(
            "Unable to verify account status. Please contact support."
          );
        }

        if (profile && profile.deleted === true) {
         
          await supabase.auth.signOut();
          throw new Error(
            "Your account has been deactivated. Please contact support at support@bodyforge.com for assistance."
          );
        }

        showToast("Welcome back! Login successful", "success");
        onSuccess(data.user);
        onClose();
      } else {
       
        

        const { data: existingProfile } =
          await supabase
            .from("profiles")
            .select("id, email, deleted, deleted_at")
            .eq("email", formData.email)
            .maybeSingle();

        

        if (existingProfile) {
         
          if (existingProfile.deleted) {
            throw new Error(
              "This email was previously registered but the account has been deleted. Please contact support at support@bodyforge.com to reactivate or use a different email."
            );
          }

          throw new Error(
            "This email is already registered. Please login instead or click 'Forgot Password' if you don't remember your password."
          );
        }

        
        

        const { data, error } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            data: {
              name: formData.name,
              phone: formData.phone,
            },
            emailRedirectTo: `${window.location.origin}`,
            captchaToken: captchaRef.current?.getToken(),
          },
        });

        if (error) {
          

          
          if (error.message.includes("User already registered")) {
            throw new Error(
              "This email is already registered. Please login instead."
            );
          }

          if (error.message.includes("unable to validate email address")) {
            throw new Error(
              "Invalid email address format. Please check and try again."
            );
          }

          if (error.message.includes("Password should be at least")) {
            throw new Error(
              "Password is too weak. Please use a stronger password."
            );
          }

          throw error;
        }

       

      
        if (!data.user) {
          throw new Error(
            "Signup failed. The account could not be created. Please try again or contact support."
          );
        }

        
        if (data.user && !data.user.email_confirmed_at) {
          showToast(
            "Account created successfully! Please check your email (including spam/junk folder) to verify your account before logging in.",
            "success"
          );
        } else {
          showToast(
            "Account created successfully! You can now log in.",
            "success"
          );
        }

        
        setFormData({ email: "", password: "", name: "", phone: "" });
        onClose();
      }
    } catch (err) {
      

     
      let errorMessage = err.message;

      if (err.message?.includes("Invalid login credentials")) {
        errorMessage = "Invalid email or password. Please try again.";
      } else if (err.message?.includes("Email not confirmed")) {
        errorMessage =
          "Please verify your email before logging in. Check your inbox.";
      } else if (err.message?.includes("User already registered")) {
        errorMessage =
          "This email is already registered. Please login instead.";
      }

      showToast(errorMessage || "Authentication failed", "error");
    } finally {
      setLoading(false);
      captchaRef.current?.reset();
    }
  };
  return (
    <>
      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        isOpen={showForgotPassword}
        onClose={() => setShowForgotPassword(false)}
        showToast={showToast}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={isLogin ? "Log in" : "Sign up"}
        className="fixed inset-0 bg-black/95 z-[100] flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto">
        <div className="bg-gradient-to-br from-zinc-900 to-black rounded-2xl p-8 max-w-md w-full relative border border-zinc-800 shadow-2xl my-8">
          <button
            onClick={onClose}
            aria-label="Close" className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="flex items-center space-x-3 mb-6">
            <div className="bg-red-500/20 p-3 rounded-xl">
              <Dumbbell className="w-7 h-7 text-red-500" />
            </div>
            <h2 className="text-2xl font-black uppercase text-white">
              {isLogin ? "LOGIN" : "SIGN UP"}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">
                    Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="Name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className={`w-full px-4 py-3 bg-black border-2 ${
                      errors.name ? "border-red-500" : "border-zinc-700"
                    } rounded-lg text-white focus:border-red-500 focus:outline-none transition-colors`}
                  />
                  {errors.name && (
                    <p className="text-red-400 text-xs mt-1">{errors.name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="+265888414728"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className={`w-full px-4 py-3 bg-black border-2 ${
                      errors.phone ? "border-red-500" : "border-zinc-700"
                    } rounded-lg text-white focus:border-red-500 focus:outline-none transition-colors`}
                  />
                  {errors.phone && (
                    <p className="text-red-400 text-xs mt-1">{errors.phone}</p>
                  )}
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">
                Email
              </label>
              <input
                type="email"
                placeholder="your@email.com"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className={`w-full px-4 py-3 bg-black border-2 ${
                  errors.email ? "border-red-500" : "border-zinc-700"
                } rounded-lg text-white focus:border-red-500 focus:outline-none transition-colors`}
              />
              {errors.email && (
                <p className="text-red-400 text-xs mt-1">{errors.email}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">
                Password
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                className={`w-full px-4 py-3 bg-black border-2 ${
                  errors.password ? "border-red-500" : "border-zinc-700"
                } rounded-lg text-white focus:border-red-500 focus:outline-none transition-colors`}
              />
              {errors.password && (
                <p className="text-red-400 text-xs mt-1">{errors.password}</p>
              )}
            </div>

            {/* Add this block */}
            {isLogin && (
              <div className="flex justify-end -mt-2 mb-2">
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(true)}
                  className="text-red-500 hover:text-red-400 text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  Forgot Password?
                </button>
              </div>
            )}
            <div className="mt-4 flex justify-center">
              <Turnstile ref={captchaRef} />
            </div>
            {errors.captcha && (
              <p className="text-red-400 text-xs mt-1 text-center">
                {errors.captcha}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white py-3 rounded-lg font-bold uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center"
            >
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                  <LoadingSpinner size="sm" />
                  <span>PROCESSING</span>
                </div>
              ) : (
                <span>{isLogin ? "LOGIN" : "SIGN UP"}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setErrors({});
              }}
              className="w-full text-gray-400 hover:text-white text-sm transition-colors"
            >
              {isLogin
                ? "Don't have an account? Sign Up"
                : "Already have an account? Login"}
            </button>
          </form>
        </div>
      </div>
    </>
  );
};
