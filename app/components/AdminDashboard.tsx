'use client';

import { Container, Navbar, Card, Button, Row, Col, ProgressBar, Nav } from 'react-bootstrap';
import { useAdmin } from '../contexts/AdminContext';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

interface AdminDashboardProps {
  children?: React.ReactNode;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ children }) => {
  const { adminKey, logout, sessionTimeLeft } = useAdmin();
  const pathname = usePathname();
  const router = useRouter(); // Add useRouter for navigation

  const formatTime = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const sessionProgress = (sessionTimeLeft / (30 * 60 * 1000)) * 100;

  const navigation = [
    { name: 'Staff', href: '/admin', key: 'staff' },
    { name: 'Clients', href: '/admin/clients', key: 'clients' },
    { name: 'Templates', href: '/admin/templates', key: 'templates' },
      { name: 'Groups', href: '/admin/groups', key: 'groups' },
      { name: 'Transactions', href: '/admin/transactions', key: 'transactions' }
  ];

  const isActivePath = (href: string) => {
    if (href === '/admin') {
      return pathname === '/admin';
    }
    return pathname.startsWith(href);
  };

  // Updated logout function with redirect
  const handleLogout = () => {
    logout(); // Call the original logout function
    router.push('/'); // Redirect to home page
  };

  return (
    <div className="min-vh-100 bg-dark text-white">
      {/* Navigation */}
      <Navbar bg="dark" variant="dark" expand="lg" className="border-bottom border-secondary">
        <Container fluid>
          <Navbar.Brand className="fw-bold text-white d-flex align-items-center">
            <div className="bg-primary rounded p-2 me-2">
              <span className="fw-bold ">LOGO</span>
            </div>
            Admin Panel
          </Navbar.Brand>
          
          <Navbar.Toggle aria-controls="basic-navbar-nav" />
          <Navbar.Collapse id="basic-navbar-nav">
            <Nav className="me-auto">
              {navigation.map((item) => (
                <Nav.Link
                  key={item.key}
                  as={Link}
                  href={item.href}
                  className={`mx-2 ${isActivePath(item.href) ? 'text-primary fw-bold' : 'text-light'}`}
                >
                  {item.name}
                </Nav.Link>
              ))}
            </Nav>
            
            <div className="d-flex align-items-center">
              <div className="me-4 text-end">
                <small className="text-muted d-block">Session expires in</small>
                <div className="d-flex align-items-center">
                  <ProgressBar 
                    now={sessionProgress} 
                    variant={sessionProgress > 20 ? 'success' : 'danger'}
                    className="me-2"
                    style={{ width: '100px', height: '6px' }}
                  />
                  <small className="fw-semibold">{formatTime(sessionTimeLeft)}</small>
                </div>
              </div>
              <Button variant="outline-light" size="sm" onClick={handleLogout}>
                Logout
              </Button>
            </div>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      {/* Dashboard Content */}
      <Container fluid className="py-4">
        {children}
      </Container>

      <style jsx>{`
        .bg-gray-800 {
          background-color: #1f2937 !important;
        }
        .text-gradient {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
      `}</style>
    </div>
  );
};

export default AdminDashboard;