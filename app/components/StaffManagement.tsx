'use client';

import { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Form, Modal, Badge, Alert } from 'react-bootstrap';
import { ref, push, set, onValue, remove, update } from 'firebase/database';
import { database } from '../lib/firebase';
import toast from 'react-hot-toast';
import { FaEdit, FaTrash, FaPlusCircle, FaUsers, FaCheckCircle, FaClock } from 'react-icons/fa';

interface Staff {
  id: string;
  username: string;
  password: string;
  note: string;
  status: 'online' | 'offline';
  lastActive: string;
  createdAt: string;
  fcmToken: string;
}

const StaffManagement: React.FC = () => {
  const [staffs, setStaffs] = useState<Staff[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    note: ''
  });
  const [loading, setLoading] = useState(false);

  // Load staffs from Firebase
  useEffect(() => {
    const staffRef = ref(database, 'staffs');
    
    const unsubscribe = onValue(staffRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const staffsArray: Staff[] = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        setStaffs(staffsArray);
      } else {
        setStaffs([]);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const timestamp = new Date().toISOString();
      
      if (editingStaff) {
        // Update existing staff
        const staffData = {
          username: formData.username,
          password: formData.password,
          note: formData.note,
          status: editingStaff.status,
          lastActive: editingStaff.lastActive,
          createdAt: editingStaff.createdAt,
          fcmToken: editingStaff.fcmToken,
          id: editingStaff.id // Ensure ID is preserved
        };

        await update(ref(database, `staffs/${editingStaff.id}`), staffData);
        toast.success('Staff updated successfully!');
      } else {
        // Create new staff
        const staffData = {
          username: formData.username,
          password: formData.password,
          note: formData.note,
          status: 'offline',
          lastActive: timestamp,
          createdAt: timestamp,
          fcmToken: '', // Empty FCM token initially
          id: '' // Will be set by Firebase push
        };

        const newStaffRef = push(ref(database, 'staffs'));
        const newStaffId = newStaffRef.key;
        
        // Set the data with the generated ID
        await set(newStaffRef, {
          ...staffData,
          id: newStaffId // Store the ID as a field
        });
        
        toast.success('Staff created successfully!');
      }

      setShowModal(false);
      resetForm();
    } catch (error) {
      toast.error('Error saving staff');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (staff: Staff) => {
    setEditingStaff(staff);
    setFormData({
      username: staff.username,
      password: staff.password,
      note: staff.note || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (staffId: string) => {
    if (window.confirm('Are you sure you want to delete this staff member?')) {
      try {
        await remove(ref(database, `staffs/${staffId}`));
        toast.success('Staff deleted successfully!');
      } catch (error) {
        toast.error('Error deleting staff');
        console.error(error);
      }
    }
  };

  const resetForm = () => {
    setFormData({ username: '', password: '', note: '' });
    setEditingStaff(null);
  };

  const handleModalClose = () => {
    setShowModal(false);
    resetForm();
  };

  const totalStaff = staffs.length;
  const activeStaff = staffs.filter(staff => staff.status === 'online').length;
  const offlineStaff = staffs.filter(staff => staff.status === 'offline').length;

  return (
    <Container fluid>
      {/* Stats Overview */}
      <Row className="mb-4">
        <Col lg={4}>
          <Card className="border-0 bg-gray-800 text-white">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-white">Total Staff</h6>
                  <h3 className="fw-bold text-primary">{totalStaff}</h3>
                </div>
                <div className="bg-primary bg-opacity-25 p-3 rounded">
                  <FaUsers className="fs-4 text-primary" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col lg={4}>
          <Card className="border-0 bg-gray-800 text-white">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-white">Active Staff</h6>
                  <h3 className="fw-bold text-success">{activeStaff}</h3>
                </div>
                <div className="bg-success bg-opacity-25 p-3 rounded">
                  <FaCheckCircle className="fs-4 text-success" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col lg={4}>
          <Card className="border-0 bg-gray-800 text-white">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-white">Offline Staff</h6>
                  <h3 className="fw-bold text-warning">{offlineStaff}</h3>
                </div>
                <div className="bg-warning bg-opacity-25 p-3 rounded">
                  <FaClock className="fs-4 text-warning" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Staff List */}
      <Card className="border-0 bg-gray-800 text-white">
        <Card.Header className="bg-gray-700 border-0 d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Staff Members</h5>
          <Button 
            variant="primary" 
            onClick={() => setShowModal(true)}
          >
            <FaPlusCircle className="me-2" />
            Add New Staff
          </Button>
        </Card.Header>
        <Card.Body>
          {staffs.length === 0 ? (
            <Alert variant="info" className="text-center">
              No staff members found. Add your first staff member!
            </Alert>
          ) : (
            <div className="table-responsive">
              <Table hover variant="dark" className="mb-0">
                <thead>
                  <tr>
                    
                    <th>Username</th>
                      <th>Password</th>
                    <th>Note</th>
                    <th>Status</th>
                    <th>Last Active</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {staffs.map((staff) => (
                    <tr key={staff.id}>
                      
                      <td className="fw-semibold">{staff.username}</td>
                      <td className="fw-semibold ">{staff.password}</td>
                      <td>{staff.note || '-'}</td>
                      <td>
                        <Badge bg={staff.status === 'online' ? 'success' : 'secondary'}>
                          {staff.status}
                        </Badge>
                      </td>
                      <td>{new Date(staff.lastActive).toLocaleString()}</td>
                   
                      <td>
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="me-2"
                          onClick={() => handleEdit(staff)}
                          title="Edit staff"
                        >
                          <FaEdit />
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleDelete(staff.id)}
                          title="Delete staff"
                        >
                          <FaTrash />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Add/Edit Staff Modal */}
      <Modal show={showModal} onHide={handleModalClose} centered className="dark-modal">
        <Modal.Header closeButton className="bg-gray-800 border-secondary text-white">
          <Modal.Title>
            {editingStaff ? 'Edit Staff Member' : 'Add New Staff'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body className="bg-gray-800 text-white">
            <Form.Group className="mb-3">
              <Form.Label>Username *</Form.Label>
              <Form.Control
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({...formData, username: e.target.value})}
                required
                className="bg-gray-700 border-dark "
                placeholder="Enter username"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Password *</Form.Label>
              <Form.Control
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required
                className="bg-gray-700 border-dark "
                placeholder="Enter password"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Note</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={formData.note}
                onChange={(e) => setFormData({...formData, note: e.target.value})}
                className="bg-gray-700 border-dark "
                placeholder="Add any notes about this staff member..."
              />
              <Form.Text className="text-muted">
                Optional: Add additional information about this staff member.
              </Form.Text>
            </Form.Group>

            {editingStaff && (
              <Form.Group className="mb-3">
                <Form.Label>Staff ID</Form.Label>
                <Form.Control
                  type="text"
                  value={editingStaff.id}
                  disabled
                  className="bg-gray-600 border-dark text-muted"
                />
                <Form.Text className="text-muted">
                  This ID is automatically generated and cannot be changed.
                </Form.Text>
              </Form.Group>
            )}
          </Modal.Body>
          <Modal.Footer className="bg-gray-800 border-secondary">
            <Button variant="secondary" onClick={handleModalClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? 'Saving...' : editingStaff ? 'Update Staff' : 'Create Staff'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <style jsx>{`
        .bg-gray-800 {
          background-color: #1f2937 !important;
        }
        .bg-gray-700 {
          background-color: #374151 !important;
        }
        .bg-gray-600 {
          background-color: #4b5563 !important;
        }
        .dark-modal .modal-content {
          background-color: #1f2937;
          border: 1px solid #374151;
        }
      `}</style>
    </Container>
  );
};

export default StaffManagement;