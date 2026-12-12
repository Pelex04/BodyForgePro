import { useEffect, useState } from "react";
import {
  CheckCircle,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { PaymentModal } from "../modals/PaymentModal";

export const MembershipSection = ({
  user,
  onAuthRequired,
  showToast,
  onMembershipChange,
}) => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [userMembership, setUserMembership] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      const { data: plansData } = await supabase
        .from("membership_plans")
        .select("*")
        .order("price", { ascending: true });
      if (plansData) setPlans(plansData);

      if (user) {
        const { data: membership } = await supabase
          .from("user_memberships")
          .select("*, membership_plans(*)")
          .eq("user_id", user.id)
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (membership) setUserMembership(membership);
      }
      setLoading(false);
    };
    loadData();
  }, [user]);

  const handlePaymentSuccess = async () => {
    // The membership is created on the server once the payment is confirmed.
    const { data: membership } = await supabase
      .from("user_memberships")
      .select("*, membership_plans(*)")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    showToast(`${selectedPlan.name} membership activated!`, "success");
    setUserMembership(membership ?? { membership_plans: selectedPlan });

    if (onMembershipChange) {
      onMembershipChange();
    }
    setShowPayment(false);
  };
  const handleSelectPlan = (plan) => {
    if (!user) {
      onAuthRequired();
      return;
    }

    if (userMembership?.membership_plans?.id === plan.id) {
      showToast("You already have this plan active!", "info");
      return;
    }

    setSelectedPlan(plan);
    setShowPayment(true);
  };
  if (loading) {
    return (
      <section id="memberships" className="py-20 bg-zinc-950 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="w-12 h-12 border-4 border-red-500/30 border-t-red-500 rounded-full animate-spin mx-auto" />
          <p className="text-gray-400 mt-4">Loading membership plans...</p>
        </div>
      </section>
    );
  }
  return (
    <>
      {showPayment && (
        <PaymentModal
          isOpen={showPayment}
          onClose={() => setShowPayment(false)}
          onSuccess={handlePaymentSuccess}
          amount={selectedPlan?.price}
          title={`${selectedPlan?.name} Membership`}
          type="membership"
          itemId={selectedPlan?.id}
          showToast={showToast}
          user={user}
        />
      )}
      <section id="memberships" className="py-20 bg-zinc-950 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-black text-center mb-4 uppercase tracking-wider">
            OUR MEMBERSHIP TIERS
          </h2>

          {userMembership && (
            <div className="max-w-2xl mx-auto mb-12 bg-gradient-to-r from-green-500/20 to-emerald-500/20 border-2 border-green-500 rounded-xl p-6 text-center">
              <div className="flex items-center justify-center space-x-2 mb-2">
                <CheckCircle className="w-6 h-6 text-green-500" />
                <h3 className="text-xl font-black text-white uppercase">
                  Active Membership
                </h3>
              </div>
              <p className="text-green-400 font-bold text-2xl">
                {userMembership.membership_plans?.name}
              </p>
              <p className="text-gray-400 text-sm mt-2">
                You can now book classes and trainer sessions!
              </p>
            </div>
          )}

          <div className="grid md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`bg-zinc-900 p-8 rounded-xl border-2 transition-all hover:transform hover:-translate-y-2 relative ${
                  plan.is_popular
                    ? "border-orange-500 shadow-lg shadow-orange-500/20"
                    : "border-zinc-700 hover:border-red-500"
                }`}
              >
                {plan.is_popular && (
                  <div className="absolute -top-4 right-4 bg-gradient-to-r from-orange-500 to-orange-600 text-white px-4 py-1 rounded-full text-xs font-bold tracking-wider shadow-lg">
                    MOST POPULAR
                  </div>
                )}
                <h3 className="text-3xl font-black uppercase mb-4 text-red-500">
                  {plan.name}
                </h3>
                <div className="mb-6">
                  <span className="text-5xl font-black">
                    {plan.currency} {plan.price?.toLocaleString()}
                  </span>
                  <span className="text-gray-400 text-lg">/month</span>
                </div>
                <ul className="space-y-4 mb-8">
                  {plan.features?.map((feature, i) => (
                    <li
                      key={i}
                      className="flex items-start text-gray-300 text-sm"
                    >
                      <CheckCircle className="w-5 h-5 text-red-500 mr-3 flex-shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => handleSelectPlan(plan)}
                  disabled={userMembership?.membership_plans?.id === plan.id}
                  className={`w-full py-4 rounded-lg font-bold text-sm uppercase tracking-widest transition-all ${
                    userMembership?.membership_plans?.id === plan.id
                      ? "bg-green-600 text-white cursor-not-allowed"
                      : "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-lg shadow-red-500/30"
                  }`}
                >
                  {userMembership?.membership_plans?.id === plan.id
                    ? "CURRENT PLAN ✓"
                    : "SELECT PLAN"}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
