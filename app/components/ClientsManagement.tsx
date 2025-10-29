'use client';

import { useState, useEffect, useRef } from 'react';
import { Container, Row, Col, Card, Button, Table, Form, Modal, Badge, Alert } from 'react-bootstrap';
import { ref, push, set, onValue, remove, update, query, orderByChild, equalTo } from 'firebase/database';
import { database } from '../lib/firebase';
import toast from 'react-hot-toast';
import { FaPlusCircle, FaUsers, FaUpload, FaEdit, FaTrash, FaPhone } from 'react-icons/fa';

interface Client {
  id: string;
  phoneNumber: string;
  createdAt: string;
  status: 'active' | 'inactive';
}

const ClientsManagement: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [formData, setFormData] = useState({
    phoneNumber: ''
  });
  const [fileContent, setFileContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load clients from Firebase
  useEffect(() => {
    const clientsRef = ref(database, 'clients');
    
    const unsubscribe = onValue(clientsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const clientsArray: Client[] = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        setClients(clientsArray);
      } else {
        setClients([]);
      }
    });

    return () => unsubscribe();
  }, []);

  // Check if phone number already exists
  const checkPhoneNumberExists = async (phoneNumber: string): Promise<boolean> => {
    try {
      const clientsRef = ref(database, 'clients');
      const phoneQuery = query(clientsRef, orderByChild('phoneNumber'), equalTo(phoneNumber));
      
      return new Promise((resolve) => {
        onValue(phoneQuery, (snapshot) => {
          resolve(snapshot.exists());
        }, { onlyOnce: true });
      });
    } catch (error) {
      console.error('Error checking phone number:', error);
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const phoneNumber = formData.phoneNumber.trim();
      
      // Validate phone number
      if (!phoneNumber) {
        toast.error('Please enter a phone number');
        return;
      }

      // Check for duplicates
      const exists = await checkPhoneNumberExists(phoneNumber);
      if (exists && (!editingClient || editingClient.phoneNumber !== phoneNumber)) {
        toast.error('Phone number already exists!');
        return;
      }

      const timestamp = new Date().toISOString();
      
      if (editingClient) {
        // Update existing client
        const clientData = {
          phoneNumber: phoneNumber,
          createdAt: editingClient.createdAt,
          status: editingClient.status,
          id: editingClient.id
        };

        await update(ref(database, `clients/${editingClient.id}`), clientData);
        toast.success('Client updated successfully!');
      } else {
        // Create new client
        const clientData = {
          phoneNumber: phoneNumber,
          createdAt: timestamp,
          status: 'active',
          id: '' // Will be set by Firebase
        };

        const newClientRef = push(ref(database, 'clients'));
        const newClientId = newClientRef.key;
        
        await set(newClientRef, {
          ...clientData,
          id: newClientId
        });
        
        toast.success('Client added successfully!');
      }

      setShowModal(false);
      resetForm();
    } catch (error) {
      toast.error('Error saving client');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (client: Client) => {
    setEditingClient(client);
    setFormData({
      phoneNumber: client.phoneNumber
    });
    setShowModal(true);
  };

  const handleDelete = async (clientId: string) => {
    if (window.confirm('Are you sure you want to delete this client?')) {
      try {
        await remove(ref(database, `clients/${clientId}`));
        toast.success('Client deleted successfully!');
      } catch (error) {
        toast.error('Error deleting client');
        console.error(error);
      }
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setFileContent(content);
    };
    reader.readAsText(file);
  };

  const processFileContent = async () => {
    if (!fileContent.trim()) {
      toast.error('No content to process');
      return;
    }

    setUploading(true);

    try {
      const phoneNumbers = fileContent
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .filter((phone, index, self) => self.indexOf(phone) === index); // Remove duplicates in file

      let addedCount = 0;
      let duplicateCount = 0;

      for (const phoneNumber of phoneNumbers) {
        // Check if phone number already exists in database
        const exists = await checkPhoneNumberExists(phoneNumber);
        
        if (!exists) {
          const clientData = {
            phoneNumber: phoneNumber,
            createdAt: new Date().toISOString(),
            status: 'active',
            id: ''
          };

          const newClientRef = push(ref(database, 'clients'));
          const newClientId = newClientRef.key;
          
          await set(newClientRef, {
            ...clientData,
            id: newClientId
          });
          
          addedCount++;
        } else {
          duplicateCount++;
        }
      }

      toast.success(
        `File processed successfully! Added: ${addedCount}, Duplicates skipped: ${duplicateCount}`
      );
      
      setShowUploadModal(false);
      setFileContent('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      toast.error('Error processing file');
      console.error(error);
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setFormData({ phoneNumber: '' });
    setEditingClient(null);
  };

  const handleModalClose = () => {
    setShowModal(false);
    resetForm();
  };

  const handleUploadModalClose = () => {
    setShowUploadModal(false);
    setFileContent('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const totalClients = clients.length;
  const activeClients = clients.filter(client => client.status === 'active').length;
  const inactiveClients = clients.filter(client => client.status === 'inactive').length;

  return (
    <Container fluid>
      {/* Stats Overview */}
      <Row className="mb-4">
        <Col lg={4}>
          <Card className="border-0 bg-gray-800 text-white">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-white">Total Clients</h6>
                  <h3 className="fw-bold text-primary">{totalClients}</h3>
                </div>
                <div className="bg-primary bg-opacity-25 p-3 rounded">
                  <FaUsers className="fs-4 text-primary" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

     

      
      </Row>

      {/* Clients List */}
      <Card className="border-0 bg-gray-800 text-white">
        <Card.Header className="bg-gray-700 border-0 d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Clients Management</h5>
          <div>
            <Button 
              variant="outline-info"
              className="me-2"
              onClick={() => setShowUploadModal(true)}
            >
              <FaUpload className="me-2" />
              Upload File
            </Button>
            <Button 
              variant="primary" 
              onClick={() => setShowModal(true)}
            >
              <FaPlusCircle className="me-2" />
              Add Client
            </Button>
          </div>
        </Card.Header>
        <Card.Body>
          {clients.length === 0 ? (
            <Alert variant="info" className="text-center">
              No clients found. Add your first client or upload a file!
            </Alert>
          ) : (
            <div className="table-responsive">
              <Table hover variant="dark" className="mb-0">
                <thead>
                  <tr>
                    
                    <th>Phone Number</th>
                    
                    <th>Created At</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client) => (
                    <tr key={client.id}>
                      
                      <td className="fw-semibold">
                        <FaPhone className="me-2 text-white" />
                        {client.phoneNumber}
                      </td>
                      
                      <td>{new Date(client.createdAt).toLocaleDateString()}</td>
                      <td>
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="me-2"
                          onClick={() => handleEdit(client)}
                          title="Edit client"
                        >
                          <FaEdit />
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleDelete(client.id)}
                          title="Delete client"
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

      {/* Add/Edit Client Modal */}
      <Modal show={showModal} onHide={handleModalClose} centered className="dark-modal">
        <Modal.Header closeButton className="bg-gray-800 border-secondary text-white">
          <Modal.Title>
            {editingClient ? 'Edit Client' : 'Add New Client'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body className="bg-gray-800 text-white">
            <Form.Group className="mb-3">
              <Form.Label>Phone Number *</Form.Label>
              <Form.Control
                type="tel"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})}
                required
                className="bg-gray-700 border-dark text-white"
                placeholder="Enter phone number"
                pattern="[0-9+]{10,15}"
                title="Please enter a valid phone number"
              />
              <Form.Text className="text-muted">
                Enter phone number without spaces. Must be unique.
              </Form.Text>
            </Form.Group>

            {editingClient && (
              <Form.Group className="mb-3">
                <Form.Label>Client ID</Form.Label>
                <Form.Control
                  type="text"
                  value={editingClient.id}
                  disabled
                  className="bg-gray-600 border-dark text-muted"
                />
              </Form.Group>
            )}
          </Modal.Body>
          <Modal.Footer className="bg-gray-800 border-secondary">
            <Button variant="secondary" onClick={handleModalClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? 'Saving...' : editingClient ? 'Update Client' : 'Add Client'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Upload File Modal */}
      <Modal show={showUploadModal} onHide={handleUploadModalClose} centered className="dark-modal" size="lg">
        <Modal.Header closeButton className="bg-gray-800 border-secondary text-white">
          <Modal.Title>
            Upload Clients from File
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-gray-800 text-white">
          <Form.Group className="mb-3">
            <Form.Label>Select .txt File</Form.Label>
            <Form.Control
              ref={fileInputRef}
              type="file"
              accept=".txt"
              onChange={handleFileUpload}
              className="bg-gray-700 border-dark text-white"
            />
            <Form.Text className="text-muted">
              Upload a .txt file with phone numbers (one per line). Duplicates will be automatically skipped.
            </Form.Text>
          </Form.Group>

          {fileContent && (
            <Form.Group className="mb-3">
              <Form.Label>File Preview</Form.Label>
              <Form.Control
                as="textarea"
                rows={6}
                value={fileContent}
                readOnly
                className="bg-gray-700 border-dark text-white"
                placeholder="File content will appear here..."
              />
              <Form.Text className="text-muted">
                Found {fileContent.split('\n').filter(line => line.trim().length > 0).length} phone numbers in file.
              </Form.Text>
            </Form.Group>
          )}

          <Alert variant="info" className="mb-0">
            <strong>Format:</strong> Each line should contain one phone number. Example:
            <br />
            <code className="d-block mt-2">
              +1234567890<br />
              1234567890<br />
              0987654321
            </code>
          </Alert>
        </Modal.Body>
        <Modal.Footer className="bg-gray-800 border-secondary">
          <Button variant="secondary" onClick={handleUploadModalClose}>
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={processFileContent}
            disabled={uploading || !fileContent.trim()}
          >
            {uploading ? 'Processing...' : 'Upload Numbers'}
          </Button>
        </Modal.Footer>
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

export default ClientsManagement;