import { useEffect, useRef, useState } from "react";
import {
  CreditCard,
  Lock,
  Shield,
  X,
} from "lucide-react";
import { useDialog } from "../hooks/useDialog";
import { startPayment, waitForPayment } from "../lib/payments";
import { supabase } from "../lib/supabase";
import { LoadingSpinner } from "../components/LoadingSpinner";

export const PaymentModal = ({
  isOpen,
  onClose,
  onSuccess,
  amount,
  title,
  type,
  itemId,
  showToast,
}) => {
  const [paymentData, setPaymentData] = useState({
    phoneNumber: "",
    operator: "airtel",
  });
  const [processing, setProcessing] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [errors, setErrors] = useState({});
  const cancelledRef = useRef(false);
  const dialogRef = useDialog(isOpen && !processing, onClose);
  useEffect(() => {
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
    };
  }, []);
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);
  if (!isOpen) return null;
  const validateMobileMoney = () => {
    const newErrors = {};
    const prefixes = paymentData.operator === "airtel" ? "98|99" : "88|89";
    const pattern = new RegExp(`^(\\+?265|0)?(${prefixes})\\d{7}$`);
    if (!pattern.test(paymentData.phoneNumber.replace(/[\s-]/g, ""))) {
      newErrors.phoneNumber =
        paymentData.operator === "airtel"
          ? "Enter an Airtel Money number (e.g., 0991234567)"
          : "Enter a TNM Mpamba number (e.g., 0881234567)";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const handleMobileMoneyPayment = async (e) => {
    e.preventDefault();
    if (processing || !validateMobileMoney()) return;
    setProcessing(true);
    setStatusText("STARTING");

    try {
      const paymentId = await startPayment(supabase, {
        type,
        itemId,
        operator: paymentData.operator === "airtel" ? "airtel" : "tnm",
        phone: paymentData.phoneNumber,
      });

      setStatusText("APPROVE ON YOUR PHONE");
      showToast("Check your phone and approve the payment", "info");

      const outcome = await waitForPayment(supabase, paymentId, {
        isCancelled: () => cancelledRef.current,
      });

      if (outcome === "cancelled") return;

      if (outcome === "completed") {
        showToast("Payment successful!", "success");
        await onSuccess();
        onClose();
      } else if (outcome === "failed") {
        showToast("Payment was not completed. You have not been charged.", "error");
      } else {
        showToast(
          "We are still waiting for confirmation. Your account will update once the payment is confirmed.",
          "warning"
        );
        onClose();
      }
    } catch (err) {
      showToast(`Payment failed: ${err.message}`, "error");
    } finally {
      if (!cancelledRef.current) {
        setProcessing(false);
        setStatusText("");
      }
    }
  };
  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Payment"
      className="fixed inset-0 bg-black/95 z-[110] flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto">
      <div className="bg-gradient-to-br from-zinc-900 to-black rounded-2xl p-8 max-w-lg w-full relative border border-zinc-800 shadow-2xl my-8">
        <button
          onClick={onClose}
          aria-label="Close" className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-red-500/20 p-3 rounded-xl">
            <CreditCard className="w-7 h-7 text-red-500" />
          </div>
          <div>
            <h2 className="text-2xl font-black uppercase text-white">
              SECURE PAYMENT
            </h2>
            <p className="text-gray-400 text-sm">Complete your {title}</p>
          </div>
        </div>

        <div className="bg-zinc-800/50 rounded-xl p-4 mb-6 border border-zinc-700">
          <div className="flex justify-between items-center">
            <span className="text-gray-400 text-sm">Amount to Pay:</span>
            <span className="text-3xl font-black text-red-500">
              MWK {amount.toLocaleString()}
            </span>
          </div>
        </div>

        <form onSubmit={handleMobileMoneyPayment} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-300 mb-2">
              SELECT OPERATOR
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  setPaymentData({ ...paymentData, operator: "airtel" })
                }
                className={`py-3 rounded-lg font-bold text-sm transition-all ${
                  paymentData.operator === "airtel"
                    ? "bg-red-500 text-white"
                    : "bg-zinc-800 text-gray-400 hover:bg-zinc-700"
                }`}
              >
                AIRTEL MONEY
              </button>
              <button
                type="button"
                onClick={() =>
                  setPaymentData({ ...paymentData, operator: "mpamba" })
                }
                className={`py-3 rounded-lg font-bold text-sm transition-all ${
                  paymentData.operator === "mpamba"
                    ? "bg-red-500 text-white"
                    : "bg-zinc-800 text-gray-400 hover:bg-zinc-700"
                }`}
              >
                TNM MPAMBA
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-300 mb-2">
              MOBILE NUMBER
            </label>
            <input
              type="tel"
              value={paymentData.phoneNumber}
              onChange={(e) =>
                setPaymentData({
                  ...paymentData,
                  phoneNumber: e.target.value,
                })
              }
              className={`w-full px-4 py-3 bg-black border-2 ${
                errors.phoneNumber ? "border-red-500" : "border-zinc-700"
              } rounded-lg text-white focus:border-red-500 focus:outline-none transition-colors`}
              placeholder="0888414728"
            />
            {errors.phoneNumber && (
              <p className="text-red-400 text-xs mt-1">
                {errors.phoneNumber}
              </p>
            )}
            <p className="text-xs text-gray-500 mt-2">
              A payment request will be sent to your mobile money account
            </p>
          </div>

          <div className="flex items-center space-x-2 text-xs text-gray-400 bg-zinc-900/50 p-3 rounded-lg">
            <Shield className="w-4 h-4 text-green-500" />
            <span>
              Secured by PayChangu - Your payment is encrypted and secure
            </span>
          </div>

          <button
            type="submit"
            disabled={processing}
            className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white py-4 rounded-lg font-black uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center shadow-lg shadow-red-500/30"
          >
            {processing ? (
              <div className="flex items-center justify-center gap-2">
                <LoadingSpinner size="sm" />
                <span>{statusText || "PROCESSING"}</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2">
                <Lock className="w-5 h-5" />
                <span>PAY MWK {amount.toLocaleString()}</span>
              </div>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
