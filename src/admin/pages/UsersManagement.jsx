import { useState, useEffect } from 'react';
import {
  Ban,
  CheckCircle,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { createNotification } from '../../lib/notifications';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Modal } from '../components/Modal';
import { sendMembershipEmail } from '../lib/emails';
import { useConfirm } from '../../hooks/useConfirm';

export const UsersManagement = ({ showToast }) => {
  const confirm = useConfirm();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserDetails, setShowUserDetails] = useState(false);
  const [showAttachMembership, setShowAttachMembership] = useState(false);
  const [membershipPlans, setMembershipPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState('');

  useEffect(() => {
    loadUsers();
    loadMembershipPlans();
  }, []);

  const loadMembershipPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('membership_plans')
        .select('*')
        .order('price', { ascending: true });
      
      if (error) throw error;
      setMembershipPlans(data || []);
    } catch (err) {
      showToast('Load plans error:', err);
    }
  };

  const loadUsers = async () => {
  try {
    
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (profilesError) throw profilesError;

    
    const { data: memberships, error: membError } = await supabase
      .from('user_memberships')
      .select(`
        *,
        membership_plans(*)
      `)
      .order('created_at', { ascending: false });

    if (membError) throw membError;

   
    const usersList = profiles.map(profile => {
      const userMembership = memberships?.find(m => 
        m.user_id === profile.id && m.status === 'active'
      );

      return {
        id: profile.id,
        email: profile.email,
        created_at: profile.created_at,
        deleted: profile.deleted || false,
        deleted_at: profile.deleted_at,
        membership: userMembership || null,
        plan: userMembership?.membership_plans || null
      };
    });

    setUsers(usersList);
  } catch (err) {
    
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
};

  const viewUserDetails = async (user) => {
    try {
      
      const [bookingsRes, sessionsRes] = await Promise.all([
        supabase.from('class_bookings').select('*, classes(*)').eq('user_id', user.id),
        supabase.from('trainer_sessions').select('*, trainers(*)').eq('user_id', user.id)
      ]);

      setSelectedUser({
        ...user,
        bookings: bookingsRes.data || [],
        sessions: sessionsRes.data || []
      });
      setShowUserDetails(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  
const disableUser = async (userId, userEmail) => {
  const ok = await confirm({
    title: 'Disable account',
    message: `Disable ${userEmail}? They will be immediately logged out and unable to access their account.`,
    confirmLabel: 'Disable',
    danger: true,
  });
  if (!ok) return;

  try {
    
    const { error } = await supabase
      .from('profiles')
      .update({ 
        deleted: true,
        deleted_at: new Date().toISOString()
      })
      .eq('id', userId);

    if (error) throw error;

    
   

    showToast('User disabled successfully', 'success');
    await loadUsers();
    setShowUserDetails(false);
  } catch (err) {
    showToast(err.message, 'error');
  }
};


const enableUser = async (userId, userEmail) => {
  const ok = await confirm({
    title: 'Reactivate account',
    message: `Reactivate the account for ${userEmail}?`,
    confirmLabel: 'Reactivate',
  });
  if (!ok) return;

  try {
    const { error } = await supabase
      .from('profiles')
      .update({ 
        deleted: false,
        deleted_at: null
      })
      .eq('id', userId);

    if (error) throw error;

    showToast('User reactivated successfully', 'success');
    loadUsers();
    setShowUserDetails(false);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

const deleteUserPermanently = async (userId, userEmail) => {
  const ok = await confirm({
    title: 'Permanently delete user',
    message:
      `This will permanently delete all data for ${userEmail}:\n\n` +
      `- Profile information\n` +
      `- All bookings and sessions\n` +
      `- Membership data\n` +
      `- Their login account\n\n` +
      `Payment records are archived for accounting. This cannot be undone.`,
    confirmLabel: 'Delete forever',
    danger: true,
    requireText: 'DELETE',
  });
  if (!ok) {
    showToast('Deletion cancelled', 'error');
    return;
  }

  try {
    const { data, error } = await supabase.functions.invoke('delete-user', {
      body: { userId },
    });

    if (error) {
      let message = error.message;
      try {
        const body = await error.context?.json?.();
        if (body?.error) message = body.error;
      } catch {
        // keep the generic message
      }
      throw new Error(message);
    }
    if (!data?.success) throw new Error(data?.error || 'Delete failed');

    showToast('User deleted successfully', 'success');
    setShowUserDetails(false);
    setSelectedUser(null);
    await loadUsers();
  } catch (err) {
    showToast(`Delete failed: ${err.message}`, 'error');
  }
};
  const deactivateMembership = async (userId, membershipId) => {
  const ok = await confirm({
    title: 'Deactivate membership',
    message: 'Are you sure you want to deactivate this membership?',
    confirmLabel: 'Deactivate',
    danger: true,
  });
  if (!ok) return;
  
  try {
    
    const { error } = await supabase
      .from('user_memberships')
      .update({ status: 'cancelled' })
      .eq('id', membershipId)
      .eq('user_id', userId); 

    if (error) throw error;
    
  
    const plan = selectedUser.membership_plans || selectedUser.plan;
    if (selectedUser.email && plan) {
      await sendMembershipEmail(selectedUser.email, {
        planName: plan.name,
        status: 'CANCELLED',
        startDate: new Date(selectedUser.membership?.start_date || Date.now()).toLocaleDateString(),
        endDate: new Date(selectedUser.membership?.end_date || Date.now()).toLocaleDateString()
      }, 'deactivated');
    }
    
    showToast('Membership deactivated successfully', 'success');
    setShowUserDetails(false);
    await loadUsers(); 
  } catch (err) {
    showToast(err.message, 'error');
  }
};

const attachMembership = async (e) => {
  e.preventDefault();
  if (!selectedPlan) {
    showToast('Please select a membership plan', 'error');
    return;
  }

  try {
    const startDate = new Date().toISOString().split('T')[0];
    const endDateObj = new Date();
    endDateObj.setDate(endDateObj.getDate() + 30);
    const endDate = endDateObj.toISOString().split('T')[0];

    const { error } = await supabase.from('user_memberships').insert([
      {
        user_id: selectedUser.id,
        plan_id: selectedPlan,
        start_date: startDate,
        end_date: endDate,
        status: 'active',
        payment_id: null 
      },
    ]);

    if (error) throw error;

   
    const plan = membershipPlans.find(p => p.id === selectedPlan);
    
   
    await createNotification(
      selectedUser.id,
      'membership',
      'Membership Activated! 🎉',
      `Welcome to BodyForge! Your ${plan?.name || 'Premium'} membership is now active. You can now book classes, schedule trainer sessions, and access all our facilities. Start Date: ${new Date(startDate).toLocaleDateString()} | End Date: ${new Date(endDate).toLocaleDateString()}`,
      selectedPlan,
      'membership'
    );

    
    const emailResult = await sendMembershipEmail(selectedUser.email, {
      planName: plan?.name || 'Premium',
      status: 'ACTIVE',
      startDate: new Date(startDate).toLocaleDateString(),
      endDate: new Date(endDate).toLocaleDateString()
    }, 'attached');

    if (emailResult.success) {
      showToast('Membership attached, notification created, and email sent! 📧', 'success');
    } else {
      showToast('Membership attached and notification created, but email failed', 'error');
    }
    
    setShowAttachMembership(false);
    setSelectedPlan('');
    setShowUserDetails(false);
    
    setTimeout(() => {
      loadUsers();
    }, 100);
    
  } catch (err) {
    
    showToast(err.message, 'error');
  }
};

  const filteredUsers = users.filter(u => 
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <>
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search users by email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-zinc-900 border-2 border-zinc-800 rounded-lg text-white focus:border-red-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-zinc-950 border-b border-zinc-800">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Email</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">User ID</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Plan</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Status</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Joined</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase">Actions</th>
              </tr>
            </thead>
           <tbody className="divide-y divide-zinc-800">
  {filteredUsers.map((user) => (
    <tr key={user.id} className={`hover:bg-zinc-800/50 transition-colors ${user.deleted ? 'opacity-50' : ''}`}>
      <td className="px-6 py-4 text-sm text-white font-bold">
        {user.email}
        {user.deleted && <span className="ml-2 text-xs text-red-500 font-bold">(DISABLED)</span>}
      </td>
      <td className="px-6 py-4 text-sm text-gray-300">{user.id.substring(0, 8)}...</td>
      <td className="px-6 py-4">
        {user.plan ? (
          <span className="text-sm font-bold text-red-500">{user.plan.name}</span>
        ) : (
          <span className="text-sm text-gray-500">No Membership</span>
        )}
      </td>
      <td className="px-6 py-4">
        {user.deleted ? (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-500">
            DISABLED
          </span>
        ) : user.membership ? (
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
            user.membership.status === 'active' 
              ? 'bg-green-500/20 text-green-500' 
              : 'bg-red-500/20 text-red-500'
          }`}>
            {user.membership.status.toUpperCase()}
          </span>
        ) : (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-gray-500/20 text-gray-500">
            NO PLAN
          </span>
        )}
      </td>
      <td className="px-6 py-4 text-sm text-gray-400">
        {new Date(user.created_at).toLocaleDateString()}
      </td>
      <td className="px-6 py-4 text-right">
        <button
          onClick={() => viewUserDetails(user)}
          className="text-red-500 hover:text-red-400 font-bold text-sm"
        >
          VIEW DETAILS
        </button>
      </td>
    </tr>
  ))}
</tbody>
          </table>
        </div>
      </div>

      {/* User Details Modal */}
      <Modal
        isOpen={showUserDetails}
        onClose={() => setShowUserDetails(false)}
        title="User Details"
        size="lg"
      >
        {selectedUser && (
          <div className="space-y-6">
            {/* User Info */}
            <div className="bg-zinc-800/50 rounded-lg p-4">
              <h3 className="text-lg font-black text-white mb-4 uppercase">User Information</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-400">Email</p>
                  <p className="text-white font-bold">{selectedUser.email}</p>
                </div>
                <div>
                  <p className="text-gray-400">User ID</p>
                  <p className="text-white font-bold">{selectedUser.id}</p>
                </div>
                <div>
                  <p className="text-gray-400">Current Plan</p>
                  <p className="text-red-500 font-bold">{selectedUser.plan?.name || 'No Membership'}</p>
                </div>
                <div>
                  <p className="text-gray-400">Joined Date</p>
                  <p className="text-white font-bold">
                    {new Date(selectedUser.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Membership */}
            <div className="bg-zinc-800/50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-black text-white uppercase">Membership</h3>
                <div className="flex space-x-2">
                  {!selectedUser.membership && (
                    <button
                      onClick={() => setShowAttachMembership(true)}
                      className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-bold text-xs uppercase flex items-center space-x-2"
                    >
                      <Plus className="w-4 h-4" />
                      <span>ATTACH</span>
                    </button>
                  )}
                  {selectedUser.membership?.status === 'active' && (
                    <button
                      onClick={() => deactivateMembership(selectedUser.id, selectedUser.membership.id)}
                      className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-bold text-xs uppercase flex items-center space-x-2"
                    >
                      <Ban className="w-4 h-4" />
                      <span>DEACTIVATE</span>
                    </button>
                  )}
                </div>
              </div>
              {selectedUser.membership ? (
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-gray-400">Status</p>
                    <p className="text-white font-bold">{selectedUser.membership.status}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Start Date</p>
                    <p className="text-white font-bold">
                      {new Date(selectedUser.membership.start_date).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400">End Date</p>
                    <p className="text-white font-bold">
                      {new Date(selectedUser.membership.end_date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-gray-400 text-sm">No active membership</p>
              )}
            </div>

            {/* Class Bookings */}
            <div className="bg-zinc-800/50 rounded-lg p-4">
              <h3 className="text-lg font-black text-white mb-4 uppercase">Class Bookings ({selectedUser.bookings?.length})</h3>
              {selectedUser.bookings?.length > 0 ? (
                <div className="space-y-2">
                  {selectedUser.bookings.map((booking) => (
                    <div key={booking.id} className="flex items-center justify-between p-3 bg-zinc-900 rounded-lg">
                      <div>
                        <p className="text-white font-bold">{booking.classes?.title}</p>
                        <p className="text-xs text-gray-400">
                          {new Date(booking.booking_date).toLocaleDateString()} at {booking.booking_time}
                        </p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        booking.status === 'confirmed' 
                          ? 'bg-green-500/20 text-green-500' 
                          : 'bg-red-500/20 text-red-500'
                      }`}>
                        {booking.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-sm">No class bookings</p>
              )}
            </div>

            {/* Trainer Sessions */}
            <div className="bg-zinc-800/50 rounded-lg p-4">
              <h3 className="text-lg font-black text-white mb-4 uppercase">Trainer Sessions ({selectedUser.sessions?.length})</h3>
              {selectedUser.sessions?.length > 0 ? (
                <div className="space-y-2">
                  {selectedUser.sessions.map((session) => (
                    <div key={session.id} className="flex items-center justify-between p-3 bg-zinc-900 rounded-lg">
                      <div>
                        <p className="text-white font-bold">{session.trainers?.name}</p>
                        <p className="text-xs text-gray-400">
                          {new Date(session.session_date).toLocaleDateString()} at {session.session_time}
                        </p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        session.status === 'scheduled' 
                          ? 'bg-blue-500/20 text-blue-500' 
                          : session.status === 'completed'
                          ? 'bg-green-500/20 text-green-500'
                          : 'bg-red-500/20 text-red-500'
                      }`}>
                        {session.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-sm">No trainer sessions</p>
              )}
            </div>

 {/* Disable/Enable and Delete User Buttons */}
<div className="border-t border-zinc-700 pt-4 space-y-3">
  {selectedUser.deleted ? (
    <button
      onClick={() => enableUser(selectedUser.id, selectedUser.email)}
      className="w-full py-3 bg-green-500/20 hover:bg-green-500 text-green-500 hover:text-white rounded-lg font-bold text-sm uppercase transition-all flex items-center justify-center space-x-2"
    >
      <CheckCircle className="w-5 h-5" />
      <span>REACTIVATE USER</span>
    </button>
  ) : (
    <button
      onClick={() => disableUser(selectedUser.id, selectedUser.email)}
      className="w-full py-3 bg-orange-500/20 hover:bg-orange-500 text-orange-500 hover:text-white rounded-lg font-bold text-sm uppercase transition-all flex items-center justify-center space-x-2"
    >
      <Ban className="w-5 h-5" />
      <span>DISABLE USER</span>
    </button>
  )}
  
  {/* Permanent Dlete Button */}
  <button
    onClick={() => deleteUserPermanently(selectedUser.id, selectedUser.email)}
    className="w-full py-3 bg-red-500/20 hover:bg-red-500 text-red-500 hover:text-white rounded-lg font-bold text-sm uppercase transition-all flex items-center justify-center space-x-2 border-2 border-red-500/50"
  >
    <Trash2 className="w-5 h-5" />
    <span> DELETE PERMANENTLY</span>
  </button>
</div>
          </div>
        )}
      </Modal>

      {/* Attach Membership Modal */}
      <Modal
        isOpen={showAttachMembership}
        onClose={() => {
          setShowAttachMembership(false);
          setSelectedPlan('');
        }}
        title="Attach Membership Plan"
      >
        <form onSubmit={attachMembership} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2 uppercase">
              Select Membership Plan
            </label>
            <select
              value={selectedPlan}
              onChange={(e) => setSelectedPlan(e.target.value)}
              className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none"
              required
            >
              <option value="">-- Select Plan --</option>
              {membershipPlans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name} - MWK {plan.price.toLocaleString()}/month
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-2">
              Membership will be active for 30 days from today
            </p>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-lg font-bold uppercase"
          >
            ATTACH MEMBERSHIP
          </button>
        </form>
      </Modal>
    </>
  );
};
