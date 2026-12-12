import { supabase } from "./supabase";

export const createNotification = async (userId, type, title, message, relatedId = null, relatedType = null) => {
  try {
    const { error } = await supabase
      .from('notifications')
      .insert([{
        user_id: userId,
        type,
        title,
        message,
        related_id: relatedId,
        related_type: relatedType,
        status: 'unread'
      }]);

    if (error) throw error;
    return { success: true };
  } catch (err) {
    
    return { success: false, error: err.message };
  }
};
