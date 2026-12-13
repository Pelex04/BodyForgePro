import { useState, useEffect } from 'react';
import {
  Activity,
  Plus,
  Trash2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Modal } from '../components/Modal';
import { useConfirm } from '../../hooks/useConfirm';

export const TrainersManagement = ({ showToast }) => {
  const confirm = useConfirm();
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddTrainer, setShowAddTrainer] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    specialty: '',
    description: '',
    experience_years: '',
    image_url: ''
  });

  useEffect(() => {
    loadTrainers();
  }, []);

  const loadTrainers = async () => {
    try {
      const { data, error } = await supabase
        .from('trainers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTrainers(data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTrainer = async (e) => {
    e.preventDefault();
    try {
      const { error } = await supabase
        .from('trainers')
        .insert([formData]);

      if (error) throw error;
      showToast('Trainer added successfully! 🎉', 'success');
      setShowAddTrainer(false);
      setFormData({ name: '', specialty: '', description: '', experience_years: '', image_url: '' });
      loadTrainers();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteTrainer = async (id) => {
    const ok = await confirm({
      title: 'Delete trainer',
      message: 'Are you sure you want to delete this trainer?',
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;

    try {
      const { error } = await supabase
        .from('trainers')
        .delete()
        .eq('id', id);

      if (error) throw error;
      showToast('Trainer deleted successfully', 'success');
      loadTrainers();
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
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-black text-white uppercase">Trainers Management</h2>
        <button
          onClick={() => setShowAddTrainer(true)}
          className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg font-bold text-sm uppercase flex items-center space-x-2"
        >
          <Plus className="w-5 h-5" />
          <span>ADD TRAINER</span>
        </button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {trainers.map((trainer) => (
          <div key={trainer.id} className="bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800 hover:border-red-500/50 transition-all">
            <img src={trainer.image_url} alt={trainer.name} className="w-full h-64 object-cover" />
            <div className="p-4">
              <h3 className="text-lg font-black text-white uppercase mb-1">{trainer.name}</h3>
              <p className="text-red-500 font-bold text-sm mb-3">{trainer.specialty}</p>
              <p className="text-gray-400 text-sm mb-4">{trainer.description}</p>
              <div className="flex items-center text-xs text-gray-500 mb-4">
                <Activity className="w-4 h-4 mr-2" />
                <span>{trainer.experience_years} years experience</span>
              </div>
              <button
                onClick={() => handleDeleteTrainer(trainer.id)}
                className="w-full py-2 bg-red-500/20 hover:bg-red-500 text-red-500 hover:text-white rounded-lg font-bold text-xs uppercase transition-all flex items-center justify-center space-x-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>DELETE</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Trainer Modal */}
      <Modal isOpen={showAddTrainer} onClose={() => setShowAddTrainer(false)} title="Add New Trainer">
        <form onSubmit={handleAddTrainer} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2 uppercase">Trainer Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2 uppercase">Specialty</label>
            <input
              type="text"
              value={formData.specialty}
              onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
              className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none"
              placeholder="e.g., Strength Coach, HIIT Specialist"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2 uppercase">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none resize-none"
              rows="3"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2 uppercase">Years of Experience</label>
            <input
              type="number"
              value={formData.experience_years}
              onChange={(e) => setFormData({ ...formData, experience_years: e.target.value })}
              className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2 uppercase">Image URL</label>
            <input
              type="url"
              value={formData.image_url}
              onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
              className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none"
              placeholder="https://images.unsplash.com/..."
              required
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg font-bold uppercase"
          >
            ADD TRAINER
          </button>
        </form>
      </Modal>
    </>
  );
};
