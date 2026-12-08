import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { RoleLoginLayout } from '../../components/ui/RoleLoginLayout';
import { Shield } from 'lucide-react';

export const AdminLoginPage: React.FC = () => {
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
      await login('admin', {
        email: isEmail ? identifier : undefined,
        phone: !isEmail ? identifier : undefined,
        password,
      });
      navigate('/admin/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Login failed. Invalid administrator credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <RoleLoginLayout
      roleTitle="Administrator Login"
      roleSubtitle="User roles, verifications, standards & system audit logs"
      identifierLabel="Administrator Email or Phone"
      identifierPlaceholder="Enter administrator email or phone"
      passwordLabel="Password"
      submitLabel="Sign In as Administrator"
      footerLabel="Administrator Access"
      roleIcon={Shield}
      identifier={identifier}
      password={password}
      error={error}
      loading={loading}
      onIdentifierChange={setIdentifier}
      onPasswordChange={setPassword}
      onSubmit={handleSubmit}
    />
  );
};
