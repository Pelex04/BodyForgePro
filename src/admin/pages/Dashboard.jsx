import { useState, useEffect } from 'react';
import {
  Calendar,
  DollarSign,
  Dumbbell,
  MessageSquare,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatsCard } from '../components/StatsCard';

export const Dashboard = ({ showToast }) => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeMembers: 0,
    totalBookings: 0,
    totalRevenue: 0,
    pendingInquiries: 0,
    totalTrainers: 0,
    totalClasses: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

const loadStats = async () => {
  try {
    
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, deleted');

   
    const { data: memberships, error: membError } = await supabase
      .from('user_memberships')
      .select('*');

   
    const { data: bookings, error: bookError } = await supabase
      .from('class_bookings')
      .select('*');

   
    const { data: sessions, error: sessError } = await supabase
      .from('trainer_sessions')
      .select('*');

    
    const { data: inquiries, error: inqError } = await supabase
      .from('contact_inquiries')
      .select('*')
      .eq('status', 'new');

   
    const { data: payments, error: payError } = await supabase
      .from('payments')
      .select('amount, status')
      .eq('status', 'completed');

   
    const loadError = [profilesError, membError, bookError, sessError, inqError, payError].find(Boolean);
    if (loadError) throw loadError;

    const { count: trainersCount } = await supabase
      .from('trainers')
      .select('*', { count: 'exact', head: true });

    
    const { count: classesCount } = await supabase
      .from('classes')
      .select('*', { count: 'exact', head: true });

   
    const totalRevenue = payments?.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) || 0;
    const activeMembers = memberships?.filter(m => m.status === 'active').length || 0;
    
    
    const activeUsers = profiles?.filter(p => !p.deleted).length || 0;
    
    const totalBookings = (bookings?.length || 0) + (sessions?.length || 0);

    setStats({
      totalUsers: activeUsers, 
      activeMembers: activeMembers,
      totalBookings: totalBookings,
      totalRevenue: totalRevenue,
      pendingInquiries: inquiries?.length || 0,
      totalTrainers: trainersCount || 0,
      totalClasses: classesCount || 0
    });
  } catch (err) {
   
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
};

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          icon={Users}
          title="Total Members"
          value={stats.activeMembers}
         
          color="blue"
        />
        <StatsCard
          icon={Calendar}
          title="Total Bookings"
          value={stats.totalBookings}
          subtitle="Classes & Sessions"
          color="purple"
        />
        <StatsCard
          icon={DollarSign}
          title="Total Revenue"
          value={`MWK ${stats.totalRevenue.toLocaleString()}`}
          subtitle="From payments"
          color="red"
        />
        <StatsCard
          icon={MessageSquare}
          title="Pending Inquiries"
          value={stats.pendingInquiries}
          subtitle="Awaiting response"
          color="orange"
        />
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
  <h3 className="text-xl font-black text-white mb-4 uppercase flex items-center">
    <UserCheck className="w-6 h-6 mr-3 text-green-500" />
    Active Members
  </h3>
  <p className="text-4xl font-black text-green-500">{stats.activeMembers}</p>
  <p className="text-sm text-gray-400 mt-2">Out of {stats.totalUsers} total users</p>
</div>

        <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
          <h3 className="text-xl font-black text-white mb-4 uppercase flex items-center">
            <Dumbbell className="w-6 h-6 mr-3 text-blue-500" />
            Classes
          </h3>
          <p className="text-4xl font-black text-blue-500">{stats.totalClasses}</p>
          <p className="text-sm text-gray-400 mt-2">Available classes</p>
        </div>

        <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
          <h3 className="text-xl font-black text-white mb-4 uppercase flex items-center">
            <UserCheck className="w-6 h-6 mr-3 text-purple-500" />
            Trainers
          </h3>
          <p className="text-4xl font-black text-purple-500">{stats.totalTrainers}</p>
          <p className="text-sm text-gray-400 mt-2">Professional trainers</p>
        </div>
      </div>

      <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
        <h3 className="text-xl font-black text-white mb-4 uppercase flex items-center">
          <TrendingUp className="w-6 h-6 mr-3 text-green-500" />
          Analytics
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-gray-400 uppercase mb-1">Conversion Rate</p>
            <p className="text-2xl font-black text-white">
              {stats.totalUsers > 0 ? Math.round((stats.activeMembers / stats.totalUsers) * 100) : 0}%
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase mb-1">Avg Revenue/Member</p>
            <p className="text-2xl font-black text-white">
              MWK {stats.activeMembers > 0 ? Math.round(stats.totalRevenue / stats.activeMembers).toLocaleString() : 0}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase mb-1">Bookings/Member</p>
            <p className="text-2xl font-black text-white">
              {stats.totalUsers > 0 ? (stats.totalBookings / stats.totalUsers).toFixed(1) : 0}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase mb-1">Response Needed</p>
            <p className="text-2xl font-black text-red-500">{stats.pendingInquiries}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
