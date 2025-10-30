'use client';

import { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Form, Modal, Badge, Alert, ListGroup } from 'react-bootstrap';
import { ref, push, set, onValue, remove, update, get } from 'firebase/database';
import { database } from '../lib/firebase';
import toast from 'react-hot-toast';
import { FaPlusCircle, FaEdit, FaTrash, FaUsers, FaUserPlus, FaUserMinus, FaPaperPlane } from 'react-icons/fa';
import SendMessageModal from './SendMessageModal';

interface Group {
  id: string;
  name: string;
  description: string;
  clientCount: number;
  createdAt: string;
  updatedAt: string;
  clients: string[];
}

interface Client {
  id: string;
  phoneNumber: string;
  status: string;
}

const GroupsManagement: React.FC = () => {
  const [groups, setGroups] = useState<Group[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showClientsModal, setShowClientsModal] = useState(false);
  const [showSendMessageModal, setShowSendMessageModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });
  const [loading, setLoading] = useState(false);
  const [availableClients, setAvailableClients] = useState<Client[]>([]);

  // Load groups and clients from Firebase
  useEffect(() => {
    const groupsRef = ref(database, 'groups');
    const clientsRef = ref(database, 'clients');
    
    const unsubscribeGroups = onValue(groupsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const groupsArray: Group[] = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        setGroups(groupsArray);
      } else {
        setGroups([]);
      }
    });

    const unsubscribeClients = onValue(clientsRef, (snapshot) => {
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

    return () => {
      unsubscribeGroups();
      unsubscribeClients();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const timestamp = new Date().toISOString();
      
      if (editingGroup) {
        const groupData = {
          name: formData.name,
          description: formData.description,
          clientCount: editingGroup.clientCount,
          clients: editingGroup.clients || [],
          createdAt: editingGroup.createdAt,
          updatedAt: timestamp,
          id: editingGroup.id
        };

        await update(ref(database, `groups/${editingGroup.id}`), groupData);
        toast.success('Group updated successfully!');
      } else {
        const groupData = {
          name: formData.name,
          description: formData.description,
          clientCount: 0,
          clients: [],
          createdAt: timestamp,
          updatedAt: timestamp,
          id: ''
        };

        const newGroupRef = push(ref(database, 'groups'));
        const newGroupId = newGroupRef.key;
        
        await set(newGroupRef, {
          ...groupData,
          id: newGroupId
        });
        
        toast.success('Group created successfully!');
      }

      setShowModal(false);
      resetForm();
    } catch (error) {
      toast.error('Error saving group');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (group: Group) => {
    setEditingGroup(group);
    setFormData({
      name: group.name,
      description: group.description || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (groupId: string) => {
    if (window.confirm('Are you sure you want to delete this group? All client associations will be lost.')) {
      try {
        await remove(ref(database, `groups/${groupId}`));
        toast.success('Group deleted successfully!');
      } catch (error) {
        toast.error('Error deleting group');
        console.error(error);
      }
    }
  };

  const handleManageClients = (group: Group) => {
    setSelectedGroup(group);
    
    const groupClientNumbers = group.clients || [];
    const available = clients.filter(client => 
      !groupClientNumbers.includes(client.phoneNumber)
    );
    setAvailableClients(available);
    
    setShowClientsModal(true);
  };

  const handleSendMessage = (group: Group) => {
    setSelectedGroup(group);
    setShowSendMessageModal(true);
  };

  const addClientToGroup = async (client: Client) => {
    if (!selectedGroup) return;

    try {
      const updatedClients = [...(selectedGroup.clients || []), client.phoneNumber];
      const updatedClientCount = updatedClients.length;

      await update(ref(database, `groups/${selectedGroup.id}`), {
        clients: updatedClients,
        clientCount: updatedClientCount,
        updatedAt: new Date().toISOString()
      });

      setSelectedGroup({
        ...selectedGroup,
        clients: updatedClients,
        clientCount: updatedClientCount
      });

      setAvailableClients(availableClients.filter(av => av.id !== client.id));
      
      toast.success('Client added to group!');
    } catch (error) {
      toast.error('Error adding client to group');
      console.error(error);
    }
  };

  const removeClientFromGroup = async (clientPhoneNumber: string) => {
    if (!selectedGroup) return;

    try {
      const updatedClients = (selectedGroup.clients || []).filter(
        phone => phone !== clientPhoneNumber
      );
      const updatedClientCount = updatedClients.length;

      await update(ref(database, `groups/${selectedGroup.id}`), {
        clients: updatedClients,
        clientCount: updatedClientCount,
        updatedAt: new Date().toISOString()
      });

      setSelectedGroup({
        ...selectedGroup,
        clients: updatedClients,
        clientCount: updatedClientCount
      });

      const removedClient = clients.find(c => c.phoneNumber === clientPhoneNumber);
      if (removedClient) {
        setAvailableClients([...availableClients, removedClient]);
      }
      
      toast.success('Client removed from group!');
    } catch (error) {
      toast.error('Error removing client from group');
      console.error(error);
    }
  };

  const resetForm = () => {
    setFormData({ name: '', description: '' });
    setEditingGroup(null);
  };

  const handleModalClose = () => {
    setShowModal(false);
    resetForm();
  };

  const handleClientsModalClose = () => {
    setShowClientsModal(false);
    setSelectedGroup(null);
    setAvailableClients([]);
  };

  const handleSendMessageModalClose = () => {
    setShowSendMessageModal(false);
    setSelectedGroup(null);
  };

  const totalGroups = groups.length;
  const totalClientsInGroups = groups.reduce((sum, group) => sum + (group.clientCount || 0), 0);
  const averageClientsPerGroup = totalGroups > 0 ? (totalClientsInGroups / totalGroups).toFixed(1) : 0;

  return (
    <Container fluid>
      {/* Stats Overview */}
      <Row className="mb-4">
        <Col lg={4}>
          <Card className="border-0 bg-gray-800 text-white">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-white">Total Groups</h6>
                  <h3 className="fw-bold text-primary">{totalGroups}</h3>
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
                  <h6 className="text-white">Total Clients in Groups</h6>
                  <h3 className="fw-bold text-success">{totalClientsInGroups}</h3>
                </div>
                <div className="bg-success bg-opacity-25 p-3 rounded">
                  <FaUserPlus className="fs-4 text-success" />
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
                  <h6 className="text-white">Avg. Clients/Group</h6>
                  <h3 className="fw-bold text-info">{averageClientsPerGroup}</h3>
                </div>
                <div className="bg-info bg-opacity-25 p-3 rounded">
                  <FaUsers className="fs-4 text-info" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Groups List */}
      <Card className="border-0 bg-gray-800 text-white">
        <Card.Header className="bg-gray-700 border-0 d-flex justify-content-between align-items-center">
          <h5 className="mb-0 text-white">Groups Management</h5>
          <Button 
            variant="primary" 
            onClick={() => setShowModal(true)}
          >
            <FaPlusCircle className="me-2" />
            New Group
          </Button>
        </Card.Header>
        <Card.Body>
          {groups.length === 0 ? (
            <Alert variant="info" className="text-center">
              No groups found. Create your first group to organize clients!
            </Alert>
          ) : (
            <div className="table-responsive">
              <Table hover variant="dark" className="mb-0">
                <thead>
                  <tr>
                    <th className="text-white">Group Name</th>
                    <th className="text-white">Description</th>
                    <th className="text-white">Clients</th>
                    <th className="text-white">Created</th>
                    <th className="text-white">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map((group) => (
                    <tr key={group.id}>
                      <td className="fw-semibold text-white">{group.name}</td>
                      <td>
                        <span className="text-white">
                          {group.description || 'No description'}
                        </span>
                      </td>
                      <td>
                        <Badge bg={group.clientCount > 0 ? 'success' : 'secondary'}>
                          {group.clientCount} clients
                        </Badge>
                      </td>
                      <td className="text-white">{new Date(group.createdAt).toLocaleDateString()}</td>
                      <td>
                        <Button
                          variant="outline-warning"
                          size="sm"
                          className="me-2"
                          onClick={() => handleSendMessage(group)}
                          title="Send message to group"
                        >
                          <FaPaperPlane />
                        </Button>
                        <Button
                          variant="outline-info"
                          size="sm"
                          className="me-2"
                          onClick={() => handleManageClients(group)}
                          title="Manage clients"
                        >
                          <FaUserPlus />
                        </Button>
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="me-2"
                          onClick={() => handleEdit(group)}
                          title="Edit group"
                        >
                          <FaEdit />
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleDelete(group.id)}
                          title="Delete group"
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

      {/* Add/Edit Group Modal */}
      <Modal show={showModal} onHide={handleModalClose} centered className="dark-modal">
        <Modal.Header closeButton className="bg-gray-800 border-secondary text-white">
          <Modal.Title className="text-white">
            {editingGroup ? 'Edit Group' : 'Create New Group'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body className="bg-gray-800 text-white">
            <Form.Group className="mb-3">
              <Form.Label className="text-white">Group Name *</Form.Label>
              <Form.Control
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                required
                className="bg-gray-700 border-dark text-white"
                placeholder="Enter group name"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="text-white">Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="bg-gray-700 border-dark text-white"
                placeholder="Enter group description (optional)"
              />
            </Form.Group>

            {editingGroup && (
              <Form.Group className="mb-3">
                <Form.Label className="text-white">Group Statistics</Form.Label>
                <div className="d-flex gap-3">
                  <Badge bg="info" className="p-2">
                    Clients: {editingGroup.clientCount}
                  </Badge>
                  <Badge bg="secondary" className="p-2">
                    Created: {new Date(editingGroup.createdAt).toLocaleDateString()}
                  </Badge>
                </div>
              </Form.Group>
            )}
          </Modal.Body>
          <Modal.Footer className="bg-gray-800 border-secondary">
            <Button variant="secondary" onClick={handleModalClose}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? 'Saving...' : editingGroup ? 'Update Group' : 'Create Group'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Manage Clients Modal */}
      <Modal show={showClientsModal} onHide={handleClientsModalClose} centered className="dark-modal" size="lg">
        <Modal.Header closeButton className="bg-gray-800 border-secondary text-white">
          <Modal.Title className="text-white">
            Manage Clients - {selectedGroup?.name}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-gray-800 text-white">
          <Row>
            <Col md={6}>
              <h6 className="text-white mb-3">
                <FaUserPlus className="me-2" />
                Available Clients ({availableClients.length})
              </h6>
              <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                {availableClients.length === 0 ? (
                  <Alert variant="info" className="text-center py-2">
                    No available clients to add
                  </Alert>
                ) : (
                  <ListGroup>
                    {availableClients.map((client) => (
                      <ListGroup.Item
                        key={client.id}
                        className="bg-gray-700 text-white border-dark d-flex justify-content-between align-items-center"
                      >
                        <div>
                          <strong className="text-white">{client.phoneNumber}</strong>
                          <br />
                          <span className="text-white">Status: {client.status}</span>
                        </div>
                        <Button
                          variant="outline-success"
                          size="sm"
                          onClick={() => addClientToGroup(client)}
                        >
                          <FaUserPlus />
                        </Button>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                )}
              </div>
            </Col>

            <Col md={6}>
              <h6 className="text-white mb-3">
                <FaUsers className="me-2" />
                Group Members ({selectedGroup?.clientCount || 0})
              </h6>
              <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                {(!selectedGroup?.clients || selectedGroup.clients.length === 0) ? (
                  <Alert variant="warning" className="text-center py-2">
                    No clients in this group
                  </Alert>
                ) : (
                  <ListGroup>
                    {selectedGroup.clients.map((phoneNumber, index) => (
                      <ListGroup.Item
                        key={index}
                        className="bg-gray-700 text-white border-dark d-flex justify-content-between align-items-center"
                      >
                        <div>
                          <strong className="text-white">{phoneNumber}</strong>
                        </div>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => removeClientFromGroup(phoneNumber)}
                        >
                          <FaUserMinus />
                        </Button>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                )}
              </div>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="bg-gray-800 border-secondary">
          <Button variant="secondary" onClick={handleClientsModalClose}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Send Message Modal */}
      <SendMessageModal
        show={showSendMessageModal}
        onHide={handleSendMessageModalClose}
        group={selectedGroup}
      />

      <style jsx>{`
        .bg-gray-800 {
          background-color: #1f2937 !important;
        }
        .bg-gray-700 {
          background-color: #374151 !important;
        }
        .dark-modal .modal-content {
          background-color: #1f2937;
          border: 1px solid #374151;
        }
      `}</style>
    </Container>
  );
};

export default GroupsManagement;