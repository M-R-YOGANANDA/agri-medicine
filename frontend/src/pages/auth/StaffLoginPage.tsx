import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { RoleLoginLayout } from '../../components/ui/RoleLoginLayout';
import { Briefcase } from 'lucide-react';

export const StaffLoginPage: React.FC = () => {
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
      await login('staff', {
        email: isEmail ? identifier : undefined,
        phone: !isEmail ? identifier : undefined,
        password,
      });
      navigate('/staff/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Login failed. Invalid staff credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <RoleLoginLayout
      roleTitle="Agricultural Officer Login"
      roleSubtitle="Field inspections, failure reviews & spray guidance"
      identifierLabel="Officer Email or Phone"
      identifierPlaceholder="Enter officer email or phone"
      passwordLabel="Password"
      submitLabel="Sign In as Officer"
      footerLabel="Agricultural Officer Portal"
      roleIcon={Briefcase}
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
