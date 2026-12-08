import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { RoleLoginLayout } from '../../components/ui/RoleLoginLayout';
import { FlaskConical } from 'lucide-react';

export const LabLoginPage: React.FC = () => {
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
      await login('laboratory', {
        email: isEmail ? identifier : undefined,
        phone: !isEmail ? identifier : undefined,
        password,
      });
      navigate('/laboratory/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Login failed. Please verify laboratory credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <RoleLoginLayout
      roleTitle="Laboratory Personnel Login"
      roleSubtitle="Sample custody, residue analysis & certified test reports"
      identifierLabel="Authorized Laboratory Email or Phone"
      identifierPlaceholder="Enter laboratory email or phone"
      passwordLabel="Password"
      submitLabel="Sign In to Laboratory"
      footerLabel="Accredited Testing Laboratory"
      roleIcon={FlaskConical}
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
