import { useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle,
  CreditCard,
  Info,
  Lock,
  Mail,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useConfirm } from '../hooks/useConfirm';

export const NotificationsSection = ({ user, showToast }) => {
  const confirm = useConfirm();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); 
useEffect(() => {
  if (user) {
    loadNotifications();
    
   
    const subscription = supabase
      .channel(`notifications_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*', 
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          
          
          if (payload.eventType === 'INSERT') {
            setNotifications(prev => [payload.new, ...prev]);
            showToast('New notification received!', 'info');
          } else if (payload.eventType === 'UPDATE') {
            setNotifications(prev => 
              prev.map(n => n.id === payload.new.id ? payload.new : n)
            );
          } else if (payload.eventType === 'DELETE') {
            setNotifications(prev => 
              prev.filter(n => n.id !== payload.old.id)
            );
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }
// eslint-disable-next-line react-hooks/exhaustive-deps
}, [user]);

  const loadNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotifications(data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ status: 'read' })
        .eq('id', notificationId);

      if (error) throw error;
      
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, status: 'read' } : n)
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const markAllAsRead = async () => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ status: 'read' })
        .eq('user_id', user.id)
        .eq('status', 'unread');

      if (error) throw error;
      
      setNotifications(prev =>
        prev.map(n => ({ ...n, status: 'read' }))
      );
      showToast('All notifications marked as read', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteNotification = async (notificationId) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) throw error;
      
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      showToast('Notification deleted', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const clearAllNotifications = async () => {
    const ok = await confirm({
      title: 'Delete notifications',
      message: 'Are you sure you want to delete all notifications?',
      confirmLabel: 'Delete all',
      danger: true,
    });
    if (!ok) return;

    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', user.id);

      if (error) throw error;
      
      setNotifications([]);
      showToast('All notifications cleared', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'booking':
        return <Calendar className="w-5 h-5 text-blue-500" />;
      case 'inquiry':
        return <Mail className="w-5 h-5 text-green-500" />;
      case 'membership':
        return <CreditCard className="w-5 h-5 text-purple-500" />;
      case 'status_update':
        return <CheckCircle className="w-5 h-5 text-orange-500" />;
      default:
        return <Info className="w-5 h-5 text-gray-500" />;
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'all') return true;
    return n.status === filter;
  });

  const unreadCount = notifications.filter(n => n.status === 'unread').length;

  if (!user) {
    return (
      <section id="notifications" className="py-20 bg-black px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-black text-center mb-8 uppercase tracking-wider">
            NOTIFICATIONS
          </h2>
          <div className="bg-zinc-900/50 border-2 border-zinc-700 rounded-xl p-8 text-center">
            <Lock className="w-16 h-16 text-zinc-600 mx-auto mb-4" />
            <h3 className="text-xl font-black text-white uppercase mb-2">
              Login Required
            </h3>
            <p className="text-gray-400">
              Please login to view your notifications
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (loading) {
    return (
      <section id="notifications" className="py-20 bg-black px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="w-12 h-12 border-4 border-red-500/30 border-t-red-500 rounded-full animate-spin mx-auto" />
          <p className="text-gray-400 mt-4">Loading notifications...</p>
        </div>
      </section>
    );
  }

  return (
    <section id="notifications" className="py-20 bg-black px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-4xl md:text-5xl font-black uppercase tracking-wider">
              NOTIFICATIONS
            </h2>
            {unreadCount > 0 && (
              <p className="text-gray-400 mt-2">
                You have <span className="text-red-500 font-bold">{unreadCount}</span> unread notification{unreadCount !== 1 ? 's' : ''}
              </p>
            )}
          </div>
          
          {notifications.length > 0 && (
            <div className="flex space-x-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg font-bold text-xs uppercase transition-all"
                >
                  Mark All Read
                </button>
              )}
              <button
                onClick={clearAllNotifications}
                className="px-4 py-2 bg-red-500/20 hover:bg-red-500 text-red-500 hover:text-white rounded-lg font-bold text-xs uppercase transition-all"
              >
                Clear All
              </button>
            </div>
          )}
        </div>

        {/* Filter Buttons */}
        <div className="flex space-x-3 mb-6">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg font-bold text-sm uppercase transition-all ${
              filter === 'all'
                ? 'bg-red-500 text-white'
                : 'bg-zinc-800 text-gray-400 hover:bg-zinc-700'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-4 py-2 rounded-lg font-bold text-sm uppercase transition-all ${
              filter === 'unread'
                ? 'bg-red-500 text-white'
                : 'bg-zinc-800 text-gray-400 hover:bg-zinc-700'
            }`}
          >
            Unread ({unreadCount})
          </button>
          <button
            onClick={() => setFilter('read')}
            className={`px-4 py-2 rounded-lg font-bold text-sm uppercase transition-all ${
              filter === 'read'
                ? 'bg-red-500 text-white'
                : 'bg-zinc-800 text-gray-400 hover:bg-zinc-700'
            }`}
          >
            Read ({notifications.length - unreadCount})
          </button>
        </div>

        {/* Notifications List */}
        {filteredNotifications.length === 0 ? (
          <div className="bg-zinc-900/50 border-2 border-zinc-700 rounded-xl p-12 text-center">
            <Info className="w-16 h-16 text-zinc-600 mx-auto mb-4" />
            <h3 className="text-xl font-black text-white uppercase mb-2">
              No Notifications
            </h3>
            <p className="text-gray-400">
              {filter === 'all' 
                ? "You don't have any notifications yet"
                : `No ${filter} notifications`}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                className={`bg-zinc-900 rounded-xl p-5 border-2 transition-all ${
                  notification.status === 'unread'
                    ? 'border-red-500/50 bg-red-500/5'
                    : 'border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 mt-1">
                    {getNotificationIcon(notification.type)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-lg font-black text-white uppercase">
                        {notification.title}
                      </h3>
                      {notification.status === 'unread' && (
                        <span className="flex-shrink-0 ml-2 w-2 h-2 bg-red-500 rounded-full"></span>
                      )}
                    </div>
                    
                    <p className="text-gray-300 text-sm leading-relaxed mb-3">
                      {notification.message}
                    </p>
                    
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-gray-500">
                        {new Date(notification.created_at).toLocaleString()}
                      </p>
                      
                      <div className="flex space-x-2">
                        {notification.status === 'unread' && (
                          <button
                            onClick={() => markAsRead(notification.id)}
                            className="text-xs font-bold text-blue-500 hover:text-blue-400 uppercase"
                          >
                            Mark Read
                          </button>
                        )}
                        <button
                          onClick={() => deleteNotification(notification.id)}
                          className="text-xs font-bold text-red-500 hover:text-red-400 uppercase"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
