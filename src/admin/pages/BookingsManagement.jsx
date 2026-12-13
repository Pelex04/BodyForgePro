import { useState, useEffect } from 'react';
import {
  Trash2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { createNotification } from '../../lib/notifications';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Modal } from '../components/Modal';
import { sendBookingEmail } from '../lib/emails';
import { useConfirm } from '../../hooks/useConfirm';

export const BookingsManagement = ({ showToast }) => {
  const confirm = useConfirm();
  const [bookings, setBookings] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSubTab, setActiveSubTab] = useState('classes');
  const [selectedItem, setSelectedItem] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);


useEffect(() => {
  loadBookings();
  
 
  const bookingsChannel = supabase
    .channel('admin_bookings')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'class_bookings'
      },
      () => {
       
        loadBookings(); 
      }
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'trainer_sessions'
      },
      () => {
       
        loadBookings(); 
      }
    )
    .subscribe();

  return () => {
    bookingsChannel.unsubscribe();
  };
}, []);
const deleteBooking = async (id, type) => {
  const ok = await confirm({
    title: 'Delete booking',
    message: 'Are you sure you want to permanently delete this booking?',
    confirmLabel: 'Delete',
    danger: true,
  });
  if (!ok) return;

  try {
    const table = type === 'class' ? 'class_bookings' : 'trainer_sessions';
    
    
    const { error } = await supabase
      .from(table)
      .delete()
      .eq('id', id);

    if (error) throw error;
    
    showToast('Booking deleted successfully', 'success');
    
   
    setShowDetailsModal(false);
    setSelectedItem(null);
    await loadBookings();
    
  } catch (err) {
    
    showToast(err.message, 'error');
  }
};

const updateBookingStatus = async (id, status, type) => {
  try {
    const table = type === 'class' ? 'class_bookings' : 'trainer_sessions';
    const { error } = await supabase
      .from(table)
      .update({ status })
      .eq('id', id);

    if (error) throw error;

    
    const bookingDetails = {
      type,
      name: type === 'class' ? selectedItem.classes?.title : selectedItem.trainers?.name,
      date: new Date(type === 'class' ? selectedItem.booking_date : selectedItem.session_date).toLocaleDateString(),
      time: type === 'class' ? selectedItem.booking_time : selectedItem.session_time
    };

   
    let notificationTitle = '';
    let notificationMessage = '';
    let notificationType = 'status_update';

    if (status === 'completed') {
      notificationTitle = `${type === 'class' ? 'Class' : 'Session'} Completed`;
      notificationMessage = `Your ${type === 'class' ? 'class' : 'training session'} "${bookingDetails.name}" on ${bookingDetails.date} has been marked as completed. Thank you for attending! 🎉`;
    } else if (status === 'cancelled') {
      notificationTitle = `${type === 'class' ? 'Class' : 'Session'} Cancelled`;
      notificationMessage = `Your ${type === 'class' ? 'class' : 'training session'} "${bookingDetails.name}" on ${bookingDetails.date} has been cancelled. Please contact us if you have any questions.`;
    } else if (status === 'confirmed' || status === 'scheduled') {
      notificationTitle = `${type === 'class' ? 'Class' : 'Session'} Confirmed`;
      notificationMessage = `Great news! Your ${type === 'class' ? 'class' : 'training session'} "${bookingDetails.name}" on ${bookingDetails.date} at ${bookingDetails.time} has been confirmed. See you there! 💪`;
    }

 
    await createNotification(
      selectedItem.user_id,
      notificationType,
      notificationTitle,
      notificationMessage,
      id,
      type === 'class' ? 'class_booking' : 'trainer_session'
    );

   
    const emailResult = await sendBookingEmail(selectedItem.user_email, bookingDetails, status);
    
    if (emailResult.success) {
      showToast('Status updated, notification created, and email sent! 📧', 'success');
    } else {
      showToast('Status updated and notification created, but email failed to send', 'error');
    }
    
    setShowDetailsModal(false);
    setSelectedItem(null);
    
    setTimeout(() => {
      loadBookings();
    }, 100);
    
  } catch (err) {
    
    showToast(err.message, 'error');
  }
};
  useEffect(() => {
    loadBookings();
  }, []);

const loadBookings = async () => {
  try {
   
    const { data: classBookings, error: classError } = await supabase
      .from('class_bookings')
      .select(`
        *,
        classes(*),
        payments(*)
      `)
      .order('created_at', { ascending: false });

   
    const { data: trainerSessions, error: sessionError } = await supabase
      .from('trainer_sessions')
      .select(`
        *,
        trainers(*),
        payments(*)
      `)
      .order('created_at', { ascending: false });

    if (classError) throw classError;
    if (sessionError) throw sessionError;

   
    // One lookup for every user instead of one query per booking.
    const userIds = [
      ...new Set(
        [...(classBookings || []), ...(trainerSessions || [])].map((b) => b.user_id)
      ),
    ];

    const emailById = {};
    if (userIds.length > 0) {
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, email')
        .in('id', userIds);
      if (profileError) throw profileError;
      (profiles || []).forEach((p) => {
        emailById[p.id] = p.email;
      });
    }

    const withEmail = (row) => ({
      ...row,
      user_email: emailById[row.user_id] || 'Unknown',
    });

    const bookingsWithEmails = (classBookings || []).map(withEmail);
    const sessionsWithEmails = (trainerSessions || []).map(withEmail);

    setBookings(bookingsWithEmails);
    setSessions(sessionsWithEmails);
  } catch (err) {
    
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
  }
};

const viewDetails = async (item, type) => {
  try {
    
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', item.user_id)
      .maybeSingle(); 
    
    if (error) throw error;
    
    setSelectedItem({
      ...item,
      type,
      full_user: profile || { email: 'Unknown' }
    });
    setShowDetailsModal(true);
  } catch (err) {
    showToast(err.message, 'error');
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
    <>
      <div className="mb-6 flex space-x-4 border-b border-zinc-800">
        <button
          onClick={() => setActiveSubTab('classes')}
          className={`px-6 py-3 font-bold text-sm uppercase ${
            activeSubTab === 'classes'
              ? 'text-red-500 border-b-2 border-red-500'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          Class Bookings ({bookings.length})
        </button>
        <button
          onClick={() => setActiveSubTab('sessions')}
          className={`px-6 py-3 font-bold text-sm uppercase ${
            activeSubTab === 'sessions'
              ? 'text-red-500 border-b-2 border-red-500'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          Trainer Sessions ({sessions.length})
        </button>
      </div>

      {activeSubTab === 'classes' ? (
        <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-zinc-950 border-b border-zinc-800">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">User</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Class</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Date</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Time</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Status</th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {bookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-zinc-800/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-white">{booking.user_email}</td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold text-red-500">{booking.classes?.title}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {new Date(booking.booking_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">{booking.booking_time}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        booking.status === 'confirmed' 
                          ? 'bg-green-500/20 text-green-500' 
                          : 'bg-red-500/20 text-red-500'
                      }`}>
                        {booking.status?.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => viewDetails(booking, 'class')}
                        className="text-red-500 hover:text-red-400 font-bold text-sm"
                      >
                        VIEW
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-zinc-950 border-b border-zinc-800">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">User</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Trainer</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Date</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Time</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Status</th>
                  <th className="px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {sessions.map((session) => (
                  <tr key={session.id} className="hover:bg-zinc-800/50 transition-colors">
                    <td className="px-6 py-4 text-sm text-white">{session.user_email}</td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold text-red-500">{session.trainers?.name}</span>
                      <p className="text-xs text-gray-500">{session.trainers?.specialty}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {new Date(session.session_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">{session.session_time}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        session.status === 'scheduled' 
                          ? 'bg-blue-500/20 text-blue-500' 
                          : session.status === 'completed'
                          ? 'bg-green-500/20 text-green-500'
                          : 'bg-red-500/20 text-red-500'
                      }`}>
                        {session.status?.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => viewDetails(session, 'trainer')}
                        className="text-red-500 hover:text-red-400 font-bold text-sm"
                      >
                        VIEW
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title={selectedItem?.type === 'class' ? 'Class Booking Details' : 'Trainer Session Details'}
      >
        {selectedItem && (
          <div className="space-y-4">
            {/* User Info */}
            <div className="bg-zinc-800/50 rounded-lg p-4">
              <h3 className="text-lg font-black text-white mb-3 uppercase">User Information</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-gray-400">Email</p>
                  <p className="text-white font-bold">{selectedItem.user_email}</p>
                </div>
                <div>
                  <p className="text-gray-400">User ID</p>
                  <p className="text-white font-mono text-xs">{selectedItem.user_id}</p>
                </div>
              </div>
            </div>

            {/* Booking/Session Info */}
            <div className="bg-zinc-800/50 rounded-lg p-4">
              <h3 className="text-lg font-black text-white mb-3 uppercase">
                {selectedItem.type === 'class' ? 'Class Details' : 'Trainer Details'}
              </h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-gray-400">{selectedItem.type === 'class' ? 'Class' : 'Trainer'}</p>
                  <p className="text-gray-400">{selectedItem.type === 'class' ? 'Class' : 'Trainer'}</p>
                  <p className="text-red-500 font-bold">
                    {selectedItem.type === 'class' 
                      ? selectedItem.classes?.title 
                      : selectedItem.trainers?.name}
                  </p>
                  {selectedItem.type === 'trainer' && (
                    <p className="text-xs text-gray-500">{selectedItem.trainers?.specialty}</p>
                  )}
                </div>
                <div>
                  <p className="text-gray-400">Date & Time</p>
                  <p className="text-white font-bold">
                    {new Date(selectedItem.type === 'class' ? selectedItem.booking_date : selectedItem.session_date).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-gray-400">
                    {selectedItem.type === 'class' ? selectedItem.booking_time : selectedItem.session_time}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400">Status</p>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                    selectedItem.status === 'confirmed' || selectedItem.status === 'scheduled'
                      ? 'bg-green-500/20 text-green-500' 
                      : selectedItem.status === 'completed'
                      ? 'bg-blue-500/20 text-blue-500'
                      : 'bg-red-500/20 text-red-500'
                  }`}>
                    {selectedItem.status?.toUpperCase()}
                  </span>
                </div>
                <div>
                  <p className="text-gray-400">Payment</p>
                  <p className="text-white font-bold">
                    {selectedItem.payments ? (
                      <span className="text-green-500">✓ PAID</span>
                    ) : (
                      <span className="text-gray-500">No Payment</span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Notes (for trainer sessions) */}
            {selectedItem.type === 'trainer' && selectedItem.notes && (
              <div className="bg-zinc-800/50 rounded-lg p-4">
                <h3 className="text-lg font-black text-white mb-2 uppercase">Notes</h3>
                <p className="text-gray-300 text-sm">{selectedItem.notes}</p>
              </div>
            )}

            {/* Update Status */}
            <div className="bg-zinc-800/50 rounded-lg p-4">
              <h3 className="text-lg font-black text-white mb-3 uppercase">Update Status</h3>
              <select
                value={selectedItem.status}
                onChange={(e) => updateBookingStatus(selectedItem.id, e.target.value, selectedItem.type)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 text-white font-bold"
              >
                {selectedItem.type === 'class' ? (
                  <>
                    <option value="confirmed">CONFIRMED</option>
                    <option value="cancelled">CANCELLED</option>
                    <option value="completed">COMPLETED</option>
                  </>
                ) : (
                  <>
                    <option value="scheduled">SCHEDULED</option>
                    <option value="completed">COMPLETED</option>
                    <option value="cancelled">CANCELLED</option>
                  </>
                )}
              </select>
                {/* Delete Booking Button */}
  {(selectedItem.status === 'cancelled' || selectedItem.status === 'completed') && (
    <button
      onClick={() => deleteBooking(selectedItem.id, selectedItem.type)}
      className="w-full py-3 bg-red-500/20 hover:bg-red-500 text-red-500 hover:text-white rounded-lg font-bold text-sm uppercase transition-all flex items-center justify-center space-x-2"
    >
      <Trash2 className="w-5 h-5" />
      <span>DELETE BOOKING</span>
    </button>
  )}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
