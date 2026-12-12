import { useEffect, useState } from "react";
import {
  Dumbbell,
  LogOut,
  Menu,
  User,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabase";

export const Navigation = ({ user, onAuthClick, onLogout, userMembership }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLinkClick = (e, href) => {
    e.preventDefault();
    setIsMenuOpen(false);

    if (href === "#home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const element = document.querySelector(href);
      if (element) {
        const headerOffset = 80;
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition =
          elementPosition + window.pageYOffset - headerOffset;
        window.scrollTo({ top: offsetPosition, behavior: "smooth" });
      }
    }
  };

  const getVisibleNavItems = () => {
    if (!user) {
      return ["HOME", "CONTACT", "MEMBERSHIPS"];
    } else if (user && !userMembership) {
      return ["HOME", "CONTACT", "MEMBERSHIPS", "CLASSES", "TRAINERS"];
    } else {
      return [
        "HOME",
        "CLASSES",
        "TRAINERS",
        "MEMBERSHIPS",
        "NOTIFICATIONS",
        "GALLERY",
        "CONTACT",
      ];
    }
  };

  const visibleItems = getVisibleNavItems();
  const [unreadCount, setUnreadCount] = useState(0);

useEffect(() => {
  if (user) {
   
    const loadUnreadCount = async () => {
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('status', 'unread');
      
      setUnreadCount(count || 0);
    };

    loadUnreadCount();

    
    const subscription = supabase
      .channel(`nav_notifications_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          loadUnreadCount();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }
}, [user]);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled ? "bg-black/98 shadow-xl backdrop-blur-md" : "bg-black/95"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div
            className="flex items-center space-x-2 cursor-pointer"
            onClick={(e) => handleLinkClick(e, "#home")}
          >
            <Dumbbell className="w-8 h-8 text-red-500" />
            <span className="text-2xl font-black uppercase tracking-wider">
              <span className="text-red-500">BODY</span>
              <span className="text-white">FORGE</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center space-x-8">
            {visibleItems.map((item) => (
  <a
    key={item}
    href={`#${item.toLowerCase()}`}
    onClick={(e) => handleLinkClick(e, `#${item.toLowerCase()}`)}
    className="text-white hover:text-red-500 transition-colors text-sm font-bold tracking-wider relative group"
  >
    {item}
    {item === "NOTIFICATIONS" && unreadCount > 0 && (
      <span className="absolute -top-1 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
        {unreadCount > 9 ? '9+' : unreadCount}
      </span>
    )}
    <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-red-500 group-hover:w-full transition-all duration-300" />
  </a>
))}
            {user ? (
              <div className="flex items-center space-x-4">
                <span className="text-gray-400 text-sm">
                  Hello,{" "}
                  <span className="text-red-500 font-bold">
                    {user.email?.split("@")[0] || "User"}
                  </span>
                </span>
                <button
                  onClick={onLogout}
                  className="flex items-center space-x-2 text-white hover:text-red-500 transition-colors text-sm font-bold"
                >
                  <LogOut className="w-4 h-4" />
                  <span>LOGOUT</span>
                </button>
              </div>
            ) : (
              <button
                onClick={onAuthClick}
                className="flex items-center space-x-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-2 rounded-lg font-bold text-sm uppercase tracking-wider transition-all shadow-lg shadow-red-500/30"
              >
                <User className="w-4 h-4" />
                <span>LOGIN</span>
              </button>
            )}
          </nav>

          <button
            className="md:hidden text-white"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>

        {isMenuOpen && (
          <nav className="md:hidden pb-4 space-y-2">
            {visibleItems.map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                onClick={(e) => handleLinkClick(e, `#${item.toLowerCase()}`)}
                className="block text-white hover:text-red-500 transition-colors py-2 text-sm font-bold tracking-wider hover:bg-zinc-900 px-3 rounded"
              >
                {item}
              </a>
            ))}
            {user ? (
              <button
                onClick={onLogout}
                className="w-full text-left text-white hover:text-red-500 py-2 text-sm font-bold px-3"
              >
                LOGOUT
              </button>
            ) : (
              <button
                onClick={onAuthClick}
                className="w-full bg-red-500 text-white px-4 py-2 rounded font-bold text-sm uppercase"
              >
                LOGIN
              </button>
            )}
          </nav>
        )}
      </div>
    </header>
  );
};
