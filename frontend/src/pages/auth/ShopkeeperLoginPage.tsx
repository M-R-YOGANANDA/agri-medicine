import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { RoleLoginLayout } from '../../components/ui/RoleLoginLayout';
import { Store } from 'lucide-react';

export const ShopkeeperLoginPage: React.FC = () => {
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
      await login('shopkeeper', {
        email: isEmail ? identifier : undefined,
        phone: !isEmail ? identifier : undefined,
        password,
      });
      navigate('/shopkeeper/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Login failed. Invalid shopkeeper credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <RoleLoginLayout
      roleTitle="Shopkeeper Login"
      roleSubtitle="Purchase verification, inventory stock & authorized sales"
      identifierLabel="Registered Shop Email or Phone"
      identifierPlaceholder="Enter shop email or phone"
      passwordLabel="Password"
      submitLabel="Sign In as Shopkeeper"
      footerLabel="Authorized Input Retailer"
      roleIcon={Store}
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
