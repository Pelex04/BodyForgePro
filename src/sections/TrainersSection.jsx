import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { createNotification } from "../lib/notifications";
import { PaymentModal } from "../modals/PaymentModal";

export const TrainersSection = ({
  user,
  userMembership,
  onAuthRequired,
  showToast,
}) => {
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(false);
  const [selectedTrainer, setSelectedTrainer] = useState(null);
  const [bookingQuotas, setBookingQuotas] = useState({
    classes: 0,
    trainers: 0,
  });

  useEffect(() => {
    const loadData = async () => {
      const { data: trainersData } = await supabase
        .from("trainers")
        .select("*")
        .order("created_at", { ascending: false });
      if (trainersData) setTrainers(trainersData);

      setLoading(false);
    };
    loadData();
  }, []);

  useEffect(() => {
    const calculateQuotas = async () => {
      if (!user) {
        setBookingQuotas({ classes: 0, trainers: 0 });
        return;
      }

      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const { data: classBookings } = await supabase
        .from("class_bookings")
        .select("*")
        .eq("user_id", user.id)
        .gte("booking_date", startOfMonth.toISOString().split("T")[0]);

      const { data: trainerBookings } = await supabase
        .from("trainer_sessions")
        .select("*")
        .eq("user_id", user.id)
        .gte("session_date", startOfMonth.toISOString().split("T")[0]);

      setBookingQuotas({
        classes: (classBookings || []).length,
        trainers: (trainerBookings || []).length,
      });
    };

    calculateQuotas();
  }, [user, userMembership]);

  const getMembershipLimits = () => {
    if (!userMembership || !userMembership.membership_plans) {
      return { classes: 0, trainers: 0 };
    }

    const plan = userMembership.membership_plans;

    const planName = plan.name.toLowerCase();

    if (planName.includes("basic") || planName.includes("boost")) {
      return { classes: 2, trainers: 0 };
    } else if (
      planName.includes("standard") ||
      planName.includes("pro") ||
      planName.includes("power")
    ) {
      return { classes: 2, trainers: 2 };
    } else if (
      planName.includes("premium") ||
      planName.includes("elite") ||
      planName.includes("evolve")
    ) {
      return { classes: 999, trainers: 4 };
    }

    return { classes: 0, trainers: 0 };
  };

 const handleBookSession = async (trainer) => {
  if (!user) {
    onAuthRequired();
    return;
  }

  if (!userMembership) {
    showToast(
      "You need an active membership to book trainer sessions!",
      "warning"
    );
    document
      .querySelector("#memberships")
      ?.scrollIntoView({ behavior: "smooth" });
    return;
  }

  const limits = getMembershipLimits();

  if (limits.trainers === 0) {
    showToast(
      "Your current plan doesn't include trainer sessions. Please upgrade!",
      "warning"
    );
    document
      .querySelector("#memberships")
      ?.scrollIntoView({ behavior: "smooth" });
    return;
  }

  if (bookingQuotas.trainers >= limits.trainers) {
    showToast(
      `You've reached your ${limits.trainers} trainer session limit for this month. Upgrade your plan for more!`,
      "warning"
    );
    return;
  }

  setSelectedTrainer(trainer);

  const sessionDate = new Date().toISOString().split("T")[0];
  const sessionTime = "14:00:00";

  const { data: session, error } = await supabase.from("trainer_sessions").insert([
    {
      user_id: user.id,
      trainer_id: trainer.id,
      session_date: sessionDate,
      session_time: sessionTime,
      notes: "Initial consultation",
      payment_id: userMembership.payment_id,
    },
  ]).select().single();

  if (!error) {
    showToast(`Session booked with ${trainer.name}!`, "success");

    
    await createNotification(
      user.id,
      'booking',
      'Trainer Session Booked',
      `Your training session with ${trainer.name} on ${new Date(sessionDate).toLocaleDateString()} at ${sessionTime} has been scheduled. Awaiting confirmation.`,
      session.id,
      'trainer_session'
    );

    setBookingQuotas({
      ...bookingQuotas,
      trainers: bookingQuotas.trainers + 1,
    });
  } else {
    showToast(`Booking failed: ${error.message}`, "error");
  }
};

  const handlePaymentSuccess = async () => {
    // The session is created on the server once the payment is confirmed.
    showToast(`Session booked with ${selectedTrainer.name}!`, "success");
    setBookingQuotas({
      ...bookingQuotas,
      trainers: bookingQuotas.trainers + 1,
    });
    setShowPayment(false);
  };

  if (loading) {
    return (
      <section id="trainers" className="py-20 bg-zinc-950 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="w-12 h-12 border-4 border-red-500/30 border-t-red-500 rounded-full animate-spin mx-auto" />
          <p className="text-gray-400 mt-4">Loading trainers...</p>
        </div>
      </section>
    );
  }

  if (!user) {
    return null;
  }

  const limits = getMembershipLimits();

  return (
    <>
      {showPayment && (
        <PaymentModal
          isOpen={showPayment}
          onClose={() => setShowPayment(false)}
          onSuccess={handlePaymentSuccess}
          amount={25000}
          title={`Personal Training with ${selectedTrainer?.name}`}
          type="trainer_session"
          itemId={selectedTrainer?.id}
          showToast={showToast}
          user={user}
        />
      )}

      <section id="trainers" className="py-20 bg-zinc-950 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-black text-center mb-4 uppercase tracking-wider">
            MEET OUR TRAINERS
          </h2>

          {userMembership && (
            <div className="max-w-2xl mx-auto mb-8 bg-zinc-900/50 border border-zinc-700 rounded-xl p-4 text-center">
              <p className="text-gray-300 text-sm">
                Trainer sessions booked this month:{" "}
                <span className="text-red-500 font-bold">
                  {bookingQuotas.trainers}
                </span>{" "}
                / {limits.trainers === 0 ? "Not Available" : limits.trainers}
              </p>
            </div>
          )}

          <div className="grid md:grid-cols-3 gap-8">
            {trainers.map((trainer) => (
              <div
                key={trainer.id}
                className="bg-zinc-900 rounded-xl overflow-hidden hover:transform hover:-translate-y-2 transition-all duration-300 shadow-xl"
              >
                <div className="relative">
                  <img
                    src={trainer.image_url}
                    alt={trainer.name}
                    className="w-full h-80 object-cover"
                  />
                  {userMembership && limits.trainers > 0 && (
                    <div className="absolute top-3 right-3 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                      INCLUDED
                    </div>
                  )}
                </div>
                <div className="p-6 text-center">
                  <h3 className="text-2xl font-black uppercase mb-2">
                    {trainer.name}
                  </h3>
                  <p className="text-red-500 font-bold text-sm uppercase tracking-wider mb-3">
                    {trainer.specialty}
                  </p>
                  <p className="text-gray-400 mb-6 text-sm">
                    {trainer.description}
                  </p>
                  <button
                    onClick={() => handleBookSession(trainer)}
                    disabled={
                      !userMembership ||
                      limits.trainers === 0 ||
                      bookingQuotas.trainers >= limits.trainers
                    }
                    className={`w-full py-3 rounded-lg font-bold text-sm uppercase tracking-wider transition-all shadow-lg ${
                      !userMembership || limits.trainers === 0
                        ? "bg-gray-600 text-gray-300 cursor-not-allowed"
                        : bookingQuotas.trainers >= limits.trainers
                        ? "bg-gray-600 text-gray-300 cursor-not-allowed"
                        : "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-red-500/30"
                    }`}
                  >
                    {!userMembership
                      ? "MEMBERSHIP REQUIRED"
                      : limits.trainers === 0
                      ? "UPGRADE PLAN"
                      : bookingQuotas.trainers >= limits.trainers
                      ? "QUOTA REACHED"
                      : "BOOK SESSION"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
