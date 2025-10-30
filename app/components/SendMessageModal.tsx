'use client';

import { useState, useEffect } from 'react';
import { Modal, Form, Button, Row, Col, Card, Alert } from 'react-bootstrap';
import { ref, push, set, onValue } from 'firebase/database';
import { database } from '../lib/firebase';
import toast from 'react-hot-toast';
import { FaPaperPlane, FaUsers, FaFileAlt, FaUser } from 'react-icons/fa';

interface Group {
  id: string;
  name: string;
  clients: string[];
}

interface Template {
  id: string;
  name: string;
  content: string;
  category: string;
}

interface Staff {
  id: string;
  username: string;
  status: string;
}

interface SendMessageModalProps {
  show: boolean;
  onHide: () => void;
  group: Group | null;
}

const SendMessageModal: React.FC<SendMessageModalProps> = ({ show, onHide, group }) => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [staffs, setStaffs] = useState<Staff[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [selectedStaff, setSelectedStaff] = useState<string>('');
  const [messageContent, setMessageContent] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const templatesRef = ref(database, 'templates');
    const staffsRef = ref(database, 'staffs');

    const unsubscribeTemplates = onValue(templatesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setTemplates(Object.keys(data).map(key => ({ id: key, ...data[key] })));
      }
    });

    const unsubscribeStaffs = onValue(staffsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setStaffs(Object.keys(data).map(key => ({ id: key, ...data[key] })));
      }
    });

    return () => {
      unsubscribeTemplates();
      unsubscribeStaffs();
    };
  }, []);

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId);
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setMessageContent(template.content);
    }
  };

  const handleSendMessage = async () => {
    if (!group || !selectedStaff || !messageContent.trim()) {
      toast.error('Please fill all required fields');
      return;
    }

    setLoading(true);

    try {
      const selectedStaffData = staffs.find(s => s.id === selectedStaff);
      
      const transactionData = {
        groupId: group.id,
        groupName: group.name,
        staffId: selectedStaff,
        staffName: selectedStaffData?.username || 'Unknown',
        message: messageContent,
        clientCount: group.clients?.length || 0,
        clientNumbers: group.clients || [], // Store actual phone numbers
        status: 'pending',
        createdAt: new Date().toISOString(),
        scheduledFor: new Date().toISOString(),
        templateUsed: selectedTemplate || 'custom',
        id: ''
      };

      const newTransactionRef = push(ref(database, 'transactions'));
      const newTransactionId = newTransactionRef.key;
      
      await set(newTransactionRef, {
        ...transactionData,
        id: newTransactionId
      });

      toast.success(`Message scheduled for ${group.clients?.length || 0} clients!`);
      onHide();
      resetForm();
    } catch (error) {
      toast.error('Error sending message');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedTemplate('');
    setSelectedStaff('');
    setMessageContent('');
  };

  const handleClose = () => {
    onHide();
    resetForm();
  };

  return (
    <Modal show={show} onHide={handleClose} centered className="dark-modal" size="lg">
      <Modal.Header closeButton className="bg-gray-800 border-secondary text-white">
        <Modal.Title className="text-white">
          <FaPaperPlane className="me-2" />
          Send Message to {group?.name}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="bg-gray-800 text-white" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
        <Row>
          <Col md={6}>
            {/* Group Info */}
            <Card className="bg-gray-700 border-dark mb-3">
              <Card.Body>
                <h6 className="text-white">
                  <FaUsers className="me-2" />
                  Group Information
                </h6>
                <div className="text-white">
                  <strong>Group:</strong> {group?.name}<br />
                  <strong>Clients:</strong> {group?.clients?.length || 0}<br />
                  <strong>Status:</strong> Ready to send
                </div>
                {group?.clients && group.clients.length > 0 && (
                  <div className="mt-2">
                    <strong className="text-white">Client Numbers:</strong>
                    <div style={{ maxHeight: '100px', overflowY: 'auto' }} className="mt-1">
                      {group.clients.map((phone, index) => (
                        <div key={index} className="text-white small">
                          {phone}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card.Body>
            </Card>

            {/* Staff Selection */}
            <Card className="bg-gray-700 border-dark mb-3">
              <Card.Body>
                <h6 className="text-white">
                  <FaUser className="me-2" />
                  Select Staff *
                </h6>
                <Form.Select
                  value={selectedStaff}
                  onChange={(e) => setSelectedStaff(e.target.value)}
                  required
                  className="bg-gray-600 border-dark text-white"
                >
                  <option value="">Choose staff member...</option>
                  {staffs.map((staff) => (
                  staff.status==="online" &&  <option key={staff.id} value={staff.id}>
                      {staff.username} ({staff.status})
                    </option>
                  ))}
                </Form.Select>
                <Form.Text className="text-white">
                  Select which staff member will handle this message
                </Form.Text>
              </Card.Body>
            </Card>

            {/* Template Selection */}
            <Card className="bg-gray-700 border-dark">
              <Card.Body>
                <h6 className="text-white">
                  <FaFileAlt className="me-2" />
                  Message Templates
                </h6>
                <Form.Select
                  value={selectedTemplate}
                  onChange={(e) => handleTemplateSelect(e.target.value)}
                  className="bg-gray-600 border-dark text-white"
                >
                  <option value="">Choose a template...</option>
                  {templates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name} ({template.category})
                    </option>
                  ))}
                </Form.Select>
                <Form.Text className="text-white">
                  Select a template or write custom message below
                </Form.Text>
              </Card.Body>
            </Card>
          </Col>

          <Col md={6}>
            {/* Message Content */}
            <Card className="bg-gray-700 border-dark h-100">
              <Card.Body>
                <h6 className="text-white">Message Content *</h6>
                <Form.Control
                  as="textarea"
                  rows={12}
                  value={messageContent}
                  onChange={(e) => setMessageContent(e.target.value)}
                  required
                  className="bg-gray-600 border-dark text-white"
                  placeholder="Enter your message content or select a template..."
                />
                <Form.Text className="text-white">
                  This message will be sent to {group?.clients?.length || 0} clients
                </Form.Text>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Preview */}
        {messageContent && (
          <Card className="bg-gray-700 border-dark mt-3">
            <Card.Body>
              <h6 className="text-white">Message Preview</h6>
              <div className="bg-gray-600 p-3 rounded border">
                <p className="text-white mb-0">{messageContent}</p>
              </div>
            </Card.Body>
          </Card>
        )}
      </Modal.Body>
      <Modal.Footer className="bg-gray-800 border-secondary">
        <Button variant="secondary" onClick={handleClose}>
          Cancel
        </Button>
        <Button 
          variant="primary" 
          onClick={handleSendMessage}
          disabled={loading || !selectedStaff || !messageContent.trim()}
        >
          {loading ? 'Sending...' : `Send to ${group?.clients?.length || 0} Clients`}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default SendMessageModal;