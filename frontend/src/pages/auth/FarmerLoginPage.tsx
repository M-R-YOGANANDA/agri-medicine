import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { RoleLoginLayout } from '../../components/ui/RoleLoginLayout';
import { Sprout } from 'lucide-react';

export const FarmerLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const isEmail = identifier.includes('@');
      await login('farmer', {
        email: isEmail ? identifier : undefined,
        phone: !isEmail ? identifier : undefined,
        password,
      });
      navigate('/farmer/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <RoleLoginLayout
      roleTitle="Farmer Portal Login"
      roleSubtitle="Access your fields, application timing, purchases & harvest records"
      identifierLabel="Registered Email or Phone Number"
      identifierPlaceholder="Enter your email or phone number"
      passwordLabel="Password"
      submitLabel="Sign In as Farmer"
      footerLabel="Farmer Portal"
      roleIcon={Sprout}
      identifier={identifier}
      password={password}
      error={error}
      loading={loading}
      onIdentifierChange={setIdentifier}
      onPasswordChange={setPassword}
      onSubmit={handleSubmit}
      showRegisterLink
    />
  );
};
