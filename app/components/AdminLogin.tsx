'use client';

import { useState } from 'react';
import { Container, Form, Button, Card, Spinner } from 'react-bootstrap';
import { useAdmin } from '../contexts/AdminContext';
import toast from 'react-hot-toast';
import { useRouter as Router } from 'next/navigation';

const AdminLogin: React.FC = () => {
  const router = Router();
  const [adminKey, setAdminKey] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAdmin();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!adminKey.trim()) {
      toast.error('Please enter an admin key');
      return;
    }

    setIsLoading(true);
    
    try {
      const success = await login(adminKey);
      if (success) {
        router.push('/admin');
        toast.success('Login successful!');
      } else {
        toast.error('Invalid admin key');
      }
    } catch (error) {
      toast.error('Login failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-dark">
      <Container fluid className="px-3">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-4">
            <Card className="border-0 shadow-lg bg-gray-800 text-white">
              <Card.Body className="p-4 p-md-5">
                <div className="text-center mb-4">
                  <h2 className="fw-bold text-gradient">Admin Portal</h2>
                  <p className="text-muted">Enter your admin key to continue</p>
                </div>

                <Form onSubmit={handleSubmit}>
                  <Form.Group className="mb-4">
                    <Form.Label className="text-light">Admin Key</Form.Label>
                    <Form.Control
                      type="password"
                      value={adminKey}
                      onChange={(e) => setAdminKey(e.target.value)}
                      placeholder="Enter admin key..."
                      className="bg-gray-700 border-dark  py-3"
                      disabled={isLoading}
                      
                    />
                  </Form.Group>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-100 py-3 fw-semibold border-0"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Spinner animation="border" size="sm" className="me-2" />
                        Verifying...
                      </>
                    ) : (
                      'Access Dashboard'
                    )}
                  </Button>
                </Form>

                <div className="text-center mt-4">
                  <small className="text-muted">
                    Secure admin access • Session: 30 minutes
                  </small>
                </div>
              </Card.Body>
            </Card>
          </div>
        </div>
      </Container>

      <style jsx>{`
        .bg-gray-800 {
          background-color: #1f2937 !important;
        }
        .bg-gray-700 {
          background-color: #374151 !important;
        }
        .text-gradient {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .min-vh-100 {
          min-height: 100vh;
        }
      `}</style>
    </div>
  );
};

export default AdminLogin;