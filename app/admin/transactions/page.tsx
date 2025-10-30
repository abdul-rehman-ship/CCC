'use client';

import { useEffect, useState } from 'react';
import { AdminProvider, useAdmin } from '../../contexts/AdminContext';
import AdminDashboard from '../../components/AdminDashboard';
import TransactionsManagement from '../../components/TransactionsManagement';

function TransactionsContent() {
  const { isAuthenticated } = useAdmin();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center bg-dark">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return isAuthenticated ? (
    <AdminDashboard>
      <TransactionsManagement />
    </AdminDashboard>
  ) : null;
}

export default function TransactionsPage() {
  return (
    <AdminProvider>
      <TransactionsContent />
    </AdminProvider>
  );
}