import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import InputField from '../../components/common/InputField';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import API from '../../api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await API.post('/auth/login', { email, password });
      login(res.data.token, res.data.user);
    } catch (err) {
      const message = err.response?.data?.message || 'Invalid credentials';
      setError(message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="bg-white p-8 rounded-[16px] shadow-sm w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="w-12 h-12 bg-[#7C3AED] text-white font-bold rounded-[12px] flex items-center justify-center mx-auto mb-4 text-xl">
            C
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Welcome Back</h2>
          <p className="text-gray-500 text-sm mt-1">Sign in to your CampusSync account</p>
        </div>

        {error && <div className="mb-4 bg-red-50 text-red-500 p-3 rounded-md text-sm text-center">{error}</div>}

        <form onSubmit={handleLogin}>
          <InputField 
            label="Email Address" 
            type="email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            placeholder="you@campus.edu" 
            required 
          />
          <InputField 
            label="Password" 
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            placeholder="••••••••" 
            required 
          />
          
          <div className="flex justify-end mb-6">
            <Link to="/forgot-password" className="text-sm text-[#7C3AED] hover:underline">Forgot password?</Link>
          </div>

          <Button type="submit" variant="primary" fullWidth disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Don't have an account? <Link to="/signup" className="text-[#7C3AED] font-medium hover:underline">Sign up</Link>
        </p>
      </div>
    </div>
  );
}
