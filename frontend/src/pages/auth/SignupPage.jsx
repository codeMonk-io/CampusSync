import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import InputField from '../../components/common/InputField';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import API from '../../api';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleSignup = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await API.post('/auth/register', { name, email, password, role });
      login(res.data.token, res.data.user);
    } catch (err) {
      const message = err.response?.data?.message || 'Registration failed';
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
          <h2 className="text-2xl font-bold text-gray-900">Create Account</h2>
          <p className="text-gray-500 text-sm mt-1">Join CampusSync today</p>
        </div>

        {error && <div className="mb-4 bg-red-50 text-red-500 p-3 rounded-md text-sm text-center">{error}</div>}

        <form onSubmit={handleSignup}>
          <InputField 
            label="Full Name" 
            type="text" 
            value={name} 
            onChange={(e) => setName(e.target.value)} 
            placeholder="John Doe" 
            required 
          />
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

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:border-transparent bg-white text-gray-900"
            >
              <option value="student">Student</option>
              <option value="organizer">Organizer</option>
            </select>
          </div>
          
          <div className="mt-6">
            <Button type="submit" variant="primary" fullWidth disabled={loading}>
              {loading ? 'Creating Account...' : 'Create Account'}
            </Button>
          </div>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account? <Link to="/login" className="text-[#7C3AED] font-medium hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
