import { useCallback, useEffect, useState } from "react";
import {
  Dumbbell,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { Navigation } from "./components/Navigation";
import { ToastContainer } from "./components/Toast";
import { AuthModal } from "./modals/AuthModal";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { ClassesSection } from "./sections/ClassesSection";
import { ContactSection } from "./sections/ContactSection";
import { GallerySection } from "./sections/GallerySection";
import { MembershipSection } from "./sections/MembershipSection";
import { NotificationsSection } from "./sections/NotificationsSection";
import { TrainersSection } from "./sections/TrainersSection";

export default function PublicSite() {
  const [user, setUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [userMembership, setUserMembership] = useState(null);
  const [isResetPassword, setIsResetPassword] = useState(false); 
  
   useEffect(() => {
   
    if (window.location.pathname === '/reset-password' || window.location.hash.includes('type=recovery')) {
      setIsResetPassword(true);
    }
  }, []);
  const refreshMembership = useCallback(async () => {
    if (!user) {
      setUserMembership(null);
      return;
    }

    const { data: membership } = await supabase
      .from("user_memberships")
      .select("*, membership_plans(*)")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    setUserMembership(membership || null);
  }, [user]);

  useEffect(() => {
    if (user) {
      refreshMembership();
    } else {
      setUserMembership(null);
    }
  }, [user, refreshMembership]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const showToast = useCallback((message, type = "info") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);
  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);
  
useEffect(() => {
  const initAuth = async () => {
    try {
     
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        
        setUser(null);
      } else if (session?.user) {
        setUser(session.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  initAuth();

 
  const { data: authListener } = supabase.auth.onAuthStateChange(
    async (event, session) => {
     
      
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        setUser(session?.user ?? null);
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setUserMembership(null);
      }
    }
  );

  return () => {
    authListener.subscription.unsubscribe();
  };
}, []);

useEffect(() => {
  if (!user) return;


  const profileSubscription = supabase
    .channel(`profile_${user.id}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'profiles',
        filter: `id=eq.${user.id}`
      },
      async (payload) => {
       
        
        
        if (payload.eventType === 'UPDATE' && payload.new.deleted === true) {
          await supabase.auth.signOut();
          setUser(null);
          setUserMembership(null);
          showToast('Your account has been deactivated. Please contact support.', 'error');
        
          window.location.href = '/';
        }
        
        
        if (payload.eventType === 'DELETE') {
          await supabase.auth.signOut();
          setUser(null);
          setUserMembership(null);
          showToast('Your account has been removed. Please contact support.', 'error');
          
         
          window.location.href = '/';
        }
      }
    )
    .subscribe();

  return () => {
    profileSubscription.unsubscribe();
  };
}, [user, showToast]);
  const handleAuthSuccess = (userData) => {
    setUser(userData);
    setShowAuthModal(false);
  };
  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setUserMembership(null);
    showToast("Logged out successfully", "info");

    setTimeout(() => {
      window.location.reload();
    }, 1000);
  };
  const handleAuthRequired = () => {
    showToast("Please login to continue", "warning");
    setShowAuthModal(true);
  };
  const handleJoinClick = () => {
    const membershipSection = document.querySelector("#memberships");
    if (membershipSection) {
      membershipSection.scrollIntoView({ behavior: "smooth" });
    }
  };
  if (isResetPassword) {
  return (
    <div className="bg-black text-white min-h-screen">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ResetPasswordPage showToast={showToast} />
    </div>
  );
}
  if (loading) {
    return (
      <div className="bg-black text-white min-h-screen">
        <div className="h-screen flex items-center justify-center">
          <div className="text-center">
            <Dumbbell className="w-16 h-16 mx-auto text-red-500 animate-pulse" />
            <p className="text-2xl font-black mt-6">BODYFORGE</p>
            <p className="text-gray-400">Loading your gym experience...</p>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="bg-black text-white min-h-screen">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={handleAuthSuccess}
        showToast={showToast}
      />

      <Navigation
        user={user}
        userMembership={userMembership}
        onAuthClick={() => setShowAuthModal(true)}
        onLogout={handleLogout}
      />

      <Hero onJoinClick={handleJoinClick} />
      <MembershipSection
        user={user}
        onMembershipChange={refreshMembership}
        onAuthRequired={handleAuthRequired}
        showToast={showToast}
      />
      <ClassesSection
        user={user}
        userMembership={userMembership}
        onAuthRequired={handleAuthRequired}
        showToast={showToast}
      />
      <TrainersSection
        user={user}
        userMembership={userMembership}
        onAuthRequired={handleAuthRequired}
        showToast={showToast}
      />

      <section className="py-20 bg-gradient-to-br from-red-900/30 to-black px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-black uppercase mb-6 tracking-wider">
            READY TO START?
          </h2>
          <p className="text-lg text-gray-300 mb-8 leading-relaxed">
            Take control of your fitness journey today. Join thousands of
            members who have transformed their lives at BodyForge.
          </p>
          <button
            onClick={handleJoinClick}
            className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-12 py-4 rounded-lg font-bold text-sm uppercase tracking-widest transition-all hover:scale-105 shadow-lg shadow-red-500/50"
          >
            JOIN NOW
          </button>
        </div>
      </section>

      <GallerySection user={user} userMembership={userMembership} />
      <ContactSection showToast={showToast} user={user} />
      <NotificationsSection user={user} showToast={showToast} />
      <Footer />
    </div>
  );
}
