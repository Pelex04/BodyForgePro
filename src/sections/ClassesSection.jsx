import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { createNotification } from "../lib/notifications";
import { PaymentModal } from "../modals/PaymentModal";

export const ClassesSection = ({
  user,
  userMembership,
  onAuthRequired,
  showToast,
}) => {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [bookingQuotas, setBookingQuotas] = useState({
    classes: 0,
    trainers: 0,
  });

  useEffect(() => {
    const loadData = async () => {
      const { data: classesData } = await supabase
        .from("classes")
        .select("*")
        .order("created_at", { ascending: false });
      if (classesData) setClasses(classesData);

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

 const handleBookClass = async (classItem) => {
  if (!user) {
    onAuthRequired();
    return;
  }

  if (!userMembership) {
    showToast("You need an active membership to book classes!", "warning");
    document
      .querySelector("#memberships")
      ?.scrollIntoView({ behavior: "smooth" });
    return;
  }

  const limits = getMembershipLimits();

  if (bookingQuotas.classes >= limits.classes) {
    showToast(
      `You've reached your ${limits.classes} class limit for this month. Upgrade your plan for more!`,
      "warning"
    );
    return;
  }

  setSelectedClass(classItem);

  const bookingDate = new Date().toISOString().split("T")[0];
  const bookingTime = "10:00:00";

  const { data: booking, error } = await supabase.from("class_bookings").insert([
    {
      user_id: user.id,
      class_id: classItem.id,
      booking_date: bookingDate,
      booking_time: bookingTime,
      payment_id: userMembership.payment_id,
    },
  ]).select().single();

  if (!error) {
    showToast(`${classItem.title} booked successfully!`, "success");

    
    await createNotification(
      user.id,
      'booking',
      'Class Booking Confirmed',
      `Your booking for ${classItem.title} on ${new Date(bookingDate).toLocaleDateString()} at ${bookingTime} has been received. Please wait for admin confirmation.`,
      booking.id,
      'class_booking'
    );

    setBookingQuotas({
      ...bookingQuotas,
      classes: bookingQuotas.classes + 1,
    });
  } else {
    showToast(`Booking failed: ${error.message}`, "error");
  }
};

  const handlePaymentSuccess = async () => {
    // The booking is created on the server once the payment is confirmed.
    showToast(`${selectedClass.title} booked successfully!`, "success");
    setBookingQuotas({
      ...bookingQuotas,
      classes: bookingQuotas.classes + 1,
    });
    setShowPayment(false);
  };

  if (loading) {
    return (
      <section id="classes" className="py-20 bg-black px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="w-12 h-12 border-4 border-red-500/30 border-t-red-500 rounded-full animate-spin mx-auto" />
          <p className="text-gray-400 mt-4">Loading classes...</p>
        </div>
      </section>
    );
  }

  const limits = getMembershipLimits();

  return (
    <>
      {showPayment && (
        <PaymentModal
          isOpen={showPayment}
          onClose={() => setShowPayment(false)}
          onSuccess={handlePaymentSuccess}
          amount={15000}
          title={`${selectedClass?.title} Class Booking`}
          type="class_booking"
          itemId={selectedClass?.id}
          showToast={showToast}
          user={user}
        />
      )}

      <section id="classes" className="py-20 bg-black px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-black text-center mb-4 uppercase tracking-wider">
            OUR CLASSES
          </h2>

          {userMembership && (
            <div className="max-w-2xl mx-auto mb-8 bg-zinc-900/50 border border-zinc-700 rounded-xl p-4 text-center">
              <p className="text-gray-300 text-sm">
                Classes booked this month:{" "}
                <span className="text-red-500 font-bold">
                  {bookingQuotas.classes}
                </span>{" "}
                / {limits.classes === 999 ? "∞" : limits.classes}
              </p>
            </div>
          )}

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {classes.map((cls) => (
              <div
                key={cls.id}
                className="bg-zinc-900 rounded-xl overflow-hidden group hover:transform hover:-translate-y-2 transition-all duration-300 border-2 border-transparent hover:border-red-500 shadow-xl"
              >
                <div className="overflow-hidden relative">
                  <img
                    src={cls.image_url}
                    alt={cls.title}
                    className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  {userMembership && (
                    <div className="absolute top-3 right-3 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                      INCLUDED
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-black uppercase mb-3 text-red-500">
                    {cls.title}
                  </h3>
                  <p className="text-gray-400 mb-2 text-sm">
                    Duration: {cls.duration} min
                  </p>
                  <p className="text-gray-400 mb-4 text-sm leading-relaxed">
                    {cls.description}
                  </p>
                  <button
                    onClick={() => handleBookClass(cls)}
                    disabled={
                      !!user &&
                      (!userMembership || bookingQuotas.classes >= limits.classes)
                    }
                    className={`w-full py-3 rounded-lg font-bold text-sm uppercase tracking-wider transition-all shadow-lg ${
                      user && !userMembership
                        ? "bg-gray-600 text-gray-300 cursor-not-allowed"
                        : user && bookingQuotas.classes >= limits.classes
                        ? "bg-gray-600 text-gray-300 cursor-not-allowed"
                        : "bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white shadow-red-500/30"
                    }`}
                  >
                    {!user
                      ? "LOG IN TO BOOK"
                      : !userMembership
                      ? "MEMBERSHIP REQUIRED"
                      : bookingQuotas.classes >= limits.classes
                      ? "QUOTA REACHED"
                      : "BOOK CLASS"}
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
