import { supabase } from '../../lib/supabase';

export const sendBookingEmail = async (userEmail, bookingDetails, status) => {
  try {
    const emailSubject = status === 'completed' 
      ? '✅ Booking Completed - BodyForge'
      : status === 'cancelled' 
      ? '❌ Booking Cancelled - BodyForge'
      : '📋 Booking Updated - BodyForge';

    const emailBody = `Dear Member,

Your booking has been ${status.toUpperCase()}.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 BOOKING DETAILS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${bookingDetails.type === 'class' ? '🏋️ Class' : '👤 Trainer'}: ${bookingDetails.name}
📅 Date: ${bookingDetails.date}
🕐 Time: ${bookingDetails.time}
📊 Status: ${status.toUpperCase()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${status === 'completed' 
  ? '🎉 Thank you for attending! We hope you had a great session.\n\nYour dedication to fitness is inspiring. Keep pushing your limits!' 
  : status === 'cancelled' 
  ? 'Your booking has been cancelled. If this was a mistake or you have any questions, please contact us immediately.\n\nWe hope to see you soon!' 
  : 'Your booking status has been updated. Check your account for more details.'
}

Need help? Reply to this email or contact our support team.

Stay strong! 💪

Best regards,
The BodyForge Team`;

    

    const { data, error } = await supabase.functions.invoke('send-email', {
      body: {
        to: userEmail,
        subject: emailSubject,
        body: emailBody,
        type: 'booking'
      }
    });

    if (error) {
      
      throw error;
    }

    
    if (data && data.success) {
      
      return { success: true, data };
    } else {
      
      return { success: false, error: data?.error || 'Unknown error' };
    }
  } catch (err) {
  
    return { success: false, error: err.message };
  }
};

export const sendMembershipEmail = async (userEmail, membershipDetails, action) => {
  try {
    const subject = action === 'attached' 
      ? 'Membership Activated - BodyForge'
      : 'Membership Deactivated - BodyForge';

    const body = `Dear Member,

Your membership has been ${action.toUpperCase()}.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💳 MEMBERSHIP DETAILS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Plan: ${membershipDetails.planName}
Status: ${membershipDetails.status}
Start Date: ${membershipDetails.startDate}
End Date: ${membershipDetails.endDate}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${action === 'attached' 
  ? 'Welcome to BodyForge! Your membership is now active.\n\nYou can now book classes, schedule trainer sessions, and access all our facilities.\n\nLet\'s start your fitness journey!' 
  : 'Your membership has been deactivated. If you believe this is an error, please contact us immediately.'
}

Questions? Contact our support team anytime.

Best regards,
The BodyForge Team`;

    

    const { data, error } = await supabase.functions.invoke('send-email', {
      body: {
        to: userEmail,
        subject: subject,
        body: body,
        type: 'membership'
      }
    });

    if (error) {
      
      throw error;
    }
    
    return { success: true, data };
  } catch (err) {
    
    return { success: false, error: err.message };
  }
};

export const sendInquiryResponseEmail = async (userEmail, userName, responseMessage) => {
  try {
    const subject = '📧 Response to Your Inquiry - BodyForge';

    const body = `Dear ${userName},

Thank you for contacting BodyForge!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
💬 OUR RESPONSE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${responseMessage}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

We're here to help you achieve your fitness goals. If you have any more questions, don't hesitate to reach out.

Looking forward to seeing you at BodyForge! 💪

Best regards,
The BodyForge Team`;

  

    const { data, error } = await supabase.functions.invoke('send-email', {
      body: {
        to: userEmail,
        subject: subject,
        body: body,
        type: 'inquiry'
      }
    });

    if (error) {
      
      throw error;
    }
    
    return { success: true, data };
  } catch (err) {
    
    return { success: false, error: err.message };
  }
};
