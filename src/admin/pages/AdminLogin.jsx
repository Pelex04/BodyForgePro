import { useRef, useState } from 'react';
import {
  Shield,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { LoadingSpinner } from '../components/LoadingSpinner';
import Turnstile from '../../components/Turnstile';
import { turnstileEnabled } from '../../lib/captcha';

export const AdminLogin = ({ onLoginSuccess, showToast }) => {
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const captchaRef = useRef(null);

 

 const handleLogin = async (e) => {
  e.preventDefault();

  if (turnstileEnabled && !captchaRef.current?.getToken()) {
    showToast('Please complete the security check', 'warning');
    return;
  }

  setLoading(true);

  try {
    
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password,
      options: { captchaToken: captchaRef.current?.getToken() },
    });
    
    if (authError) throw authError;

    const userId = authData.user.id;

    
    const { data: adminData, error: adminError } = await supabase
      .from('admin_users')
      .select('id')
      .eq('id', userId)
      .maybeSingle(); 

    if (adminError) throw adminError;
    
    if (!adminData) {
     
      await supabase.auth.signOut();
      throw new Error('Unauthorized: Admin access only');
    }

   
    showToast('Admin login successful!', 'success');
    onLoginSuccess(authData.user);

  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(false);
    captchaRef.current?.reset();
  }
};


  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="bg-gradient-to-br from-zinc-900 to-black rounded-2xl p-8 max-w-md w-full border border-zinc-800 shadow-2xl">
        <div className="flex items-center justify-center mb-8">
          <div className="bg-red-500/20 p-4 rounded-xl">
            <Shield className="w-12 h-12 text-red-500" />
          </div>
        </div>
        <h1 className="text-3xl font-black text-center mb-2 uppercase text-white">Admin Access</h1>
        <p className="text-gray-400 text-center mb-8 text-sm">BodyForge Management Portal</p>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2 uppercase">Email</label>
            <input
              type="email"
              value={credentials.email}
              onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
              className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none"
              placeholder="admin@bodyforge.com"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 mb-2 uppercase">Password</label>
            <input
              type="password"
              value={credentials.password}
              onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
              className="w-full px-4 py-3 bg-black border-2 border-zinc-700 rounded-lg text-white focus:border-red-500 focus:outline-none"
              placeholder="••••••••"
              required
            />
          </div>

          <div className="flex justify-center">
            <Turnstile ref={captchaRef} />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white py-3 rounded-lg font-bold uppercase tracking-wider disabled:opacity-50 flex items-center justify-center space-x-2"
          >
            {loading ? <LoadingSpinner size="sm" /> : <Shield className="w-5 h-5" />}
            <span>{loading ? 'AUTHENTICATING...' : 'LOGIN'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
