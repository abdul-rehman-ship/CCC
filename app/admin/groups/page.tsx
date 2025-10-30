'use client';

import { useEffect, useState } from 'react';
import { AdminProvider, useAdmin } from '../../contexts/AdminContext';
import AdminDashboard from '../../components/AdminDashboard';
import GroupsManagement from '../../components/GroupsManagement';

function GroupsContent() {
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
      <GroupsManagement />
    </AdminDashboard>
  ) : null;
}

export default function GroupsPage() {
  return (
    <AdminProvider>
      <GroupsContent />
    </AdminProvider>
  );
}