import { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  Calendar,
  Dumbbell,
  LogOut,
  MessageSquare,
  Shield,
  UserCheck,
  Users,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { ToastContainer } from './admin/components/Toast';
import { AdminLogin } from './admin/pages/AdminLogin';
import { BookingsManagement } from './admin/pages/BookingsManagement';
import { ClassesManagement } from './admin/pages/ClassesManagement';
import { Dashboard } from './admin/pages/Dashboard';
import { InquiriesManagement } from './admin/pages/InquiriesManagement';
import { TrainersManagement } from './admin/pages/TrainersManagement';
import { UsersManagement } from './admin/pages/UsersManagement';

export default function AdminApp() {
  const [adminUser, setAdminUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [toasts, setToasts] = useState([]);

useEffect(() => {
  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session?.user) {
     
      const { data: adminData } = await supabase
        .from('admin_users')
        .select('id')
        .eq('id', session.user.id)
        .maybeSingle();
      
      if (adminData) {
        setAdminUser(session.user);
      } else {
        await supabase.auth.signOut();
      }
    }
  };

  checkAuth();

  const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') {
      setAdminUser(null);
    }
  });

  return () => {
    authListener.subscription.unsubscribe();
  };
}, []);
  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setAdminUser(null);
    showToast('Logged out successfully', 'success');
  };

  if (!adminUser) {
    return (
      <>
        <ToastContainer toasts={toasts} removeToast={removeToast} />
        <AdminLogin onLoginSuccess={setAdminUser} showToast={showToast} />
      </>
    );
  }

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'classes', label: 'Classes', icon: Dumbbell },
    { id: 'trainers', label: 'Trainers', icon: UserCheck },
    { id: 'bookings', label: 'Bookings', icon: Calendar },
    { id: 'inquiries', label: 'Inquiries', icon: MessageSquare },
  ];

  return (
    <div className="min-h-screen bg-black text-white">
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      { /*header*/}
      <header className="bg-zinc-900 border-b border-zinc-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-red-500/20 p-2 rounded-lg">
                <Shield className="w-6 h-6 text-red-500" />
              </div>
              <div>
                <h1 className="text-xl font-black uppercase tracking-wider">
                  <span className="text-red-500">BODY</span>
                  <span className="text-white">FORGE</span>
                </h1>
                <p className="text-xs text-gray-400">Admin Dashboard</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="text-sm font-bold">LOGOUT</span>
            </button>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-zinc-950 border-b border-zinc-800 sticky top-[73px] z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-4 py-4 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-red-500 text-red-500'
                      : 'border-transparent text-gray-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-bold text-sm uppercase">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && <Dashboard showToast={showToast} />}
        {activeTab === 'users' && <UsersManagement showToast={showToast} />}
        {activeTab === 'classes' && <ClassesManagement showToast={showToast} />}
        {activeTab === 'trainers' && <TrainersManagement showToast={showToast} />}
        {activeTab === 'inquiries' && <InquiriesManagement showToast={showToast} />}
        {activeTab === 'bookings' && <BookingsManagement showToast={showToast} />}
      </main>
    </div>
  );
}
