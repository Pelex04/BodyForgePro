import { useState, useEffect } from 'react';
import {
  Send,
  Trash2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { createNotification } from '../../lib/notifications';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Modal } from '../components/Modal';
import { sendInquiryResponseEmail } from '../lib/emails';
import { useConfirm } from '../../hooks/useConfirm';

export const InquiriesManagement = ({ showToast }) => {
  const confirm = useConfirm();
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [showInquiryDetails, setShowInquiryDetails] = useState(false);

  useEffect(() => {
    loadInquiries();
  }, []);

const deleteInquiry = async (id) => {
  const ok = await confirm({
    title: 'Delete inquiry',
    message: 'Are you sure you want to permanently delete this inquiry?',
    confirmLabel: 'Delete',
    danger: true,
  });
  if (!ok) return;

  try {
    const { error } = await supabase
      .from('contact_inquiries')
      .delete()
      .eq('id', id);

    if (error) throw error;
    
    showToast('Inquiry deleted successfully', 'success');
    
   
    setShowInquiryDetails(false);
    setSelectedInquiry(null);
    await loadInquiries();
    
  } catch (err) {
    
    showToast(err.message, 'error');
  }
};


const [showResponseModal, setShowResponseModal] = useState(false);
const [responseMessage, setResponseMessage] = useState('');


const sendResponse = async () => {
  if (!responseMessage.trim()) {
    showToast('Please enter a response message', 'error');
    return;
  }

  try {
   
    const emailResult = await sendInquiryResponseEmail(
      selectedInquiry.email,
      selectedInquiry.name,
      responseMessage
    );

    if (emailResult.success) {
     
      const { error } = await supabase
        .from('contact_inquiries')
        .update({ status: 'responded' })
        .eq('id', selectedInquiry.id);

      if (error) throw error;

     
      const notificationMessage = `We've responded to your inquiry! Check your email for our detailed response.\n\n${responseMessage.substring(0, 150)}${responseMessage.length > 150 ? '...' : ''}`;
      
      await createNotification(
        selectedInquiry.id,
        'inquiry',
        'Response to Your Inquiry',
        notificationMessage,
        selectedInquiry.id,
        'inquiry'
      );

      showToast('Response sent, notification created, and email delivered! 📧', 'success');
      setShowResponseModal(false);
      setResponseMessage('');
      setShowInquiryDetails(false);
      
      setTimeout(() => {
        loadInquiries();
      }, 100);
    } else {
      showToast('Failed to send response email', 'error');
    }
  } catch (err) {
    
    showToast(err.message, 'error');
  }
};

  
  const loadInquiries = async () => {
    try {
      const { data, error } = await supabase
        .from('contact_inquiries')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInquiries(data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const updateInquiryStatus = async (id, status) => {
    try {
      const { error } = await supabase
        .from('contact_inquiries')
        .update({ status })
        .eq('id', id);

      if (error) throw error;
      showToast('Status updated successfully', 'success');
      loadInquiries();
      setShowInquiryDetails(false);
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
      <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-zinc-950 border-b border-zinc-800">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Name</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Email</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Phone</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Status</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase">Date</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {inquiries.map((inquiry) => (
                <tr key={inquiry.id} className="hover:bg-zinc-800/50 transition-colors">
                  <td className="px-6 py-4 text-sm text-white font-bold">{inquiry.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-400">{inquiry.email}</td>
                  <td className="px-6 py-4 text-sm text-gray-400">{inquiry.phone || 'N/A'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      inquiry.status === 'new' 
                        ? 'bg-blue-500/20 text-blue-500' 
                        : inquiry.status === 'responded'
                        ? 'bg-green-500/20 text-green-500'
                        : 'bg-gray-500/20 text-gray-500'
                    }`}>
                      {inquiry.status?.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-400">
                    {new Date(inquiry.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => {
                        setSelectedInquiry(inquiry);
                        setShowInquiryDetails(true);
                      }}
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

      {/* Inquiry Details Modal */}
      <Modal isOpen={showInquiryDetails} onClose={() => setShowInquiryDetails(false)} title="Inquiry Details">
        {selectedInquiry && (
          <div className="space-y-4">
            <div className="bg-zinc-800/50 rounded-lg p-4">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-xs text-gray-400 uppercase font-bold mb-1">Name</p>
                  <p className="text-white font-bold">{selectedInquiry.name}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase font-bold mb-1">Email</p>
                  <p className="text-white">{selectedInquiry.email}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase font-bold mb-1">Phone</p>
                  <p className="text-white">{selectedInquiry.phone || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase font-bold mb-1">Date</p>
                  <p className="text-white">{new Date(selectedInquiry.created_at).toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="bg-zinc-800/50 rounded-lg p-4">
              <p className="text-xs text-gray-400 uppercase font-bold mb-2">Message</p>
              <p className="text-white leading-relaxed">{selectedInquiry.message}</p>
            </div>

 <div className="space-y-3">
  {/* Send Response Button */}
  <button
    onClick={() => setShowResponseModal(true)}
    className="w-full py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-bold uppercase flex items-center justify-center space-x-2"
  >
    <Send className="w-5 h-5" />
    <span>SEND RESPONSE</span>
  </button>

  <div className="flex space-x-3">
    <button
      onClick={() => updateInquiryStatus(selectedInquiry.id, 'responded')}
      className="flex-1 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-bold uppercase"
    >
      MARK AS RESPONDED
    </button>
    <button
      onClick={() => updateInquiryStatus(selectedInquiry.id, 'closed')}
      className="flex-1 py-3 bg-zinc-700 hover:bg-zinc-600 text-white rounded-lg font-bold uppercase"
    >
      CLOSE
    </button>
  </div>

  {selectedInquiry.status === 'closed' && (
    <button
      onClick={() => deleteInquiry(selectedInquiry.id)}
      className="w-full py-3 bg-red-500/20 hover:bg-red-500 text-red-500 hover:text-white rounded-lg font-bold uppercase flex items-center justify-center space-x-2"
    >
      <Trash2 className="w-5 h-5" />
      <span>DELETE INQUIRY</span>
    </button>
  )}
</div>

{/* Add Response Modal */}
<Modal
  isOpen={showResponseModal}
  onClose={() => {
    setShowResponseModal(false);
    setResponseMessage('');
  }}
  title="Send Response to User"
>
  <div className="space-y-4">
    <div>
      <label className="block text-xs font-bold text-gray-400 mb-2 uppercase">
        Response Message
      </label>
      <textarea
        value={responseMessage}
        onChange={(e) => setResponseMessage(e.target.value)}
        className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none resize-none"
        rows="6"
        placeholder="Type your response here..."
      />
    </div>
    
    <button
      onClick={sendResponse}
      className="w-full py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-lg font-bold uppercase flex items-center justify-center space-x-2"
    >
      <Send className="w-5 h-5" />
      <span>SEND EMAIL</span>
    </button>
  </div>
</Modal>
          </div>
        )}
      </Modal>
    </>
  );
};
