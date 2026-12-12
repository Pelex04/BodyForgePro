import { useState } from "react";
import {
  Lock,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { createNotification } from "../lib/notifications";

export const ContactSection = ({ showToast, user }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };
  const handleSubmit = async (e) => {
  e.preventDefault();

  if (!user) {
    showToast("Please login to send us a message", "warning");
    return;
  }

  if (!formData.name || !formData.email || !formData.message) {
    showToast("Please fill in all required fields", "warning");
    return;
  }

  setSubmitting(true);

  const { data: inquiry, error } = await supabase.from("contact_inquiries").insert([
    {
      id: user.id,
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      message: formData.message,
    },
  ]).select().single();

  setSubmitting(false);

  if (error) {
    showToast(`Failed to send message: ${error.message}`, "error");
  } else {
    showToast("Thank you! We will get back to you soon", "success");

   
    await createNotification(
      user.id,
      'inquiry',
      'Inquiry Received',
      'Thank you for contacting BodyForge! Your message has been received and our team will review it shortly. We typically respond within 24-48 hours.',
      inquiry.id,
      'inquiry'
    );

    setFormData({ name: "", email: "", phone: "", message: "" });
  }
};
  return (
    <section id="contact" className="py-20 bg-zinc-950 px-4">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-4xl md:text-5xl font-black text-center mb-16 uppercase tracking-wider">
          GET IN TOUCH
        </h2>
        {!user && (
          <div className="mb-8 bg-amber-900/20 border-2 border-amber-500 rounded-xl p-6 text-center">
            <div className="flex items-center justify-center space-x-2 mb-2">
              <Lock className="w-5 h-5 text-amber-500" />
              <h3 className="text-lg font-black text-white uppercase">
                Login Required
              </h3>
            </div>
            <p className="text-amber-300 text-sm">
              Please login to send us a message and get assistance with your
              fitness journey.
            </p>
          </div>
        )}

        <div className="bg-zinc-900 p-8 md:p-12 rounded-xl border border-zinc-800">
          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">
                Name *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                disabled={!user}
                className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder="Your Name"
              />
            </div>
            <div className="mb-6">
              <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">
                Email *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                disabled={!user}
                className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder="youremail@example.com"
              />
            </div>
            <div className="mb-6">
              <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">
                Phone
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                disabled={!user}
                className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder="+265888414728"
              />
            </div>
            <div className="mb-6">
              <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider">
                Message *
              </label>
              <textarea
                name="message"
                value={formData.message}
                onChange={handleChange}
                required
                rows="5"
                disabled={!user}
                className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none transition-colors resize-none disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder="Tell us about your fitness goals..."
              ></textarea>
            </div>
            <button
              type="submit"
              disabled={submitting || !user}
              className="w-full py-4 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg font-bold text-sm uppercase tracking-widest transition-all flex items-center justify-center space-x-2 shadow-lg shadow-red-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting && (
                <div className="w-5 h-5 border-4 border-white/30 border-t-white rounded-full animate-spin" />
              )}
              <span className={submitting ? "ml-2" : ""}>
                {submitting
                  ? "SENDING"
                  : !user
                  ? "LOGIN TO SEND"
                  : "SEND MESSAGE"}
              </span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
