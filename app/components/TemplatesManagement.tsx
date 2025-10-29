'use client';

import { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Form, Modal, Badge, Alert } from 'react-bootstrap';
import { ref, push, set, onValue, remove, update } from 'firebase/database';
import { database } from '../lib/firebase';
import toast from 'react-hot-toast';
import { FaPlusCircle, FaEdit, FaTrash, FaFileAlt, FaCode } from 'react-icons/fa';

interface Template {
  id: string;
  name: string;
  content: string;
  category: string;
  createdAt: string;
  updatedAt: string;
  variables?: string[];
}

const TemplatesManagement: React.FC = () => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    content: '',
    category: 'general'
  });
  const [loading, setLoading] = useState(false);
  const [detectedVariables, setDetectedVariables] = useState<string[]>([]);

  // Load templates from Firebase
  useEffect(() => {
    const templatesRef = ref(database, 'templates');
    
    const unsubscribe = onValue(templatesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const templatesArray: Template[] = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        setTemplates(templatesArray);
      } else {
        setTemplates([]);
      }
    });

    return () => unsubscribe();
  }, []);

  // Detect variables in template content (words wrapped in {{}})
  const detectVariables = (content: string) => {
    const variableRegex = /{{(\w+)}}/g;
    const matches = content.match(variableRegex);
    if (matches) {
      return matches.map(match => match.replace(/{{|}}/g, ''));
    }
    return [];
  };

  const handleContentChange = (content: string) => {
    setFormData({ ...formData, content });
    const variables = detectVariables(content);
    setDetectedVariables(variables);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const timestamp = new Date().toISOString();
      const variables = detectVariables(formData.content);
      
      if (editingTemplate) {
        // Update existing template
        const templateData = {
          name: formData.name,
          content: formData.content,
          category: formData.category,
          variables: variables,
          createdAt: editingTemplate.createdAt,
          updatedAt: timestamp,
          id: editingTemplate.id
        };

        await update(ref(database, `templates/${editingTemplate.id}`), templateData);
        toast.success('Template updated successfully!');
      } else {
        // Create new template
        const templateData = {
          name: formData.name,
          content: formData.content,
          category: formData.category,
          variables: variables,
          createdAt: timestamp,
          updatedAt: timestamp,
          id: '' // Will be set by Firebase
        };

        const newTemplateRef = push(ref(database, 'templates'));
        const newTemplateId = newTemplateRef.key;
        
        await set(newTemplateRef, {
          ...templateData,
          id: newTemplateId
        });
        
        toast.success('Template created successfully!');
      }

      setShowModal(false);
      resetForm();
    } catch (error) {
      toast.error('Error saving template');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (template: Template) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      content: template.content,
      category: template.category
    });
    setDetectedVariables(template.variables || []);
    setShowModal(true);
  };

  const handleDelete = async (templateId: string) => {
    if (window.confirm('Are you sure you want to delete this template?')) {
      try {
        await remove(ref(database, `templates/${templateId}`));
        toast.success('Template deleted successfully!');
      } catch (error) {
        toast.error('Error deleting template');
        console.error(error);
      }
    }
  };

  const resetForm = () => {
    setFormData({ name: '', content: '', category: 'general' });
    setEditingTemplate(null);
    setDetectedVariables([]);
  };

  const handleModalClose = () => {
    setShowModal(false);
    resetForm();
  };

  const totalTemplates = templates.length;
  const generalTemplates = templates.filter(template => template.category === 'general').length;
  const marketingTemplates = templates.filter(template => template.category === 'marketing').length;
  const notificationTemplates = templates.filter(template => template.category === 'notification').length;

  const categories = [
    { value: 'general', label: 'General', color: 'primary' },
    { value: 'marketing', label: 'Marketing', color: 'success' },
    { value: 'notification', label: 'Notification', color: 'info' },
    { value: 'reminder', label: 'Reminder', color: 'warning' },
    { value: 'alert', label: 'Alert', color: 'danger' }
  ];

  return (
    <Container fluid>
      {/* Stats Overview */}
      <Row className="mb-4">
        <Col lg={3}>
          <Card className="border-0 bg-gray-800 text-white">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-white">Total Templates</h6>
                  <h3 className="fw-bold text-primary">{totalTemplates}</h3>
                </div>
                <div className="bg-primary bg-opacity-25 p-3 rounded">
                  <FaFileAlt className="fs-4 text-primary" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={3}>
          <Card className="border-0 bg-gray-800 text-white">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-white">General</h6>
                  <h3 className="fw-bold text-info">{generalTemplates}</h3>
                </div>
                <div className="bg-info bg-opacity-25 p-3 rounded">
                  <FaFileAlt className="fs-4 text-info" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={3}>
          <Card className="border-0 bg-gray-800 text-white">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-white">Marketing</h6>
                  <h3 className="fw-bold text-success">{marketingTemplates}</h3>
                </div>
                <div className="bg-success bg-opacity-25 p-3 rounded">
                  <FaFileAlt className="fs-4 text-success" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={3}>
          <Card className="border-0 bg-gray-800 text-white">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-white">Notifications</h6>
                  <h3 className="fw-bold text-warning">{notificationTemplates}</h3>
                </div>
                <div className="bg-warning bg-opacity-25 p-3 rounded">
                  <FaFileAlt className="fs-4 text-warning" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Templates List */}
      <Card className="border-0 bg-gray-800 text-white">
        <Card.Header className="bg-gray-700 border-0 d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Message Templates</h5>
          <Button 
            variant="primary" 
            onClick={() => setShowModal(true)}
          >
            <FaPlusCircle className="me-2" />
            New Template
          </Button>
        </Card.Header>
        <Card.Body>
          {templates.length === 0 ? (
            <Alert variant="info" className="text-center">
              No templates found. Create your first message template!
            </Alert>
          ) : (
            <div className="table-responsive">
              <Table hover variant="dark" className="mb-0">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Content Preview</th>
                    <th>Last Updated</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {templates.map((template) => (
                    <tr key={template.id}>
                      <td className="fw-semibold">{template.name}</td>
                      <td>
                        <Badge 
                          bg={
                            categories.find(cat => cat.value === template.category)?.color || 'secondary'
                          }
                        >
                          {template.category}
                        </Badge>
                      </td>
                      <td>
                        <small className="text-white">
                          {template.content.length > 50 
                            ? `${template.content.substring(0, 50)}...` 
                            : template.content
                          }
                        </small>
                      </td>
                     
                      <td>{new Date(template.updatedAt).toLocaleDateString()}</td>
                      <td>
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="me-2"
                          onClick={() => handleEdit(template)}
                          title="Edit template"
                        >
                          <FaEdit />
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleDelete(template.id)}
                          title="Delete template"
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

      {/* Add/Edit Template Modal */}
    <Modal show={showModal} onHide={handleModalClose} centered className="dark-modal">
  <Modal.Header closeButton className="bg-gray-800 border-secondary text-white">
    <Modal.Title>
      {editingTemplate ? 'Edit Template' : 'Create New Template'}
    </Modal.Title>
  </Modal.Header>
  <Form onSubmit={handleSubmit}>
    <Modal.Body className="bg-gray-800 text-white" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
      <Row>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Template Name *</Form.Label>
            <Form.Control
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required
              className="bg-gray-700 border-dark text-white"
              placeholder="Enter template name"
            />
          </Form.Group>
        </Col>
        <Col md={6}>
          <Form.Group className="mb-3">
            <Form.Label>Category *</Form.Label>
            <Form.Select
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value})}
              required
              className="bg-gray-700 border-dark text-white"
            >
              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
        </Col>
      </Row>

      <Form.Group className="mb-3">
        <Form.Label>
          Template Content * 
          <small className="text-muted ms-2">
            Use {"{{variable}}"} for dynamic content
          </small>
        </Form.Label>
        <Form.Control
          as="textarea"
          rows={6}
          value={formData.content}
          onChange={(e) => handleContentChange(e.target.value)}
          required
          className="bg-gray-700 border-dark text-white"
          placeholder='Enter your message template content... Example: "Hello {{name}}, your order {{orderId}} is ready!"'
        />
        <Form.Text className="text-muted">
          You can use variables like {"{{name}}"}, {"{{date}}"}, {"{{amount}}"} etc.
        </Form.Text>
      </Form.Group>

      {detectedVariables.length > 0 && (
        <Form.Group className="mb-3">
          <Form.Label>
            <FaCode className="me-2" />
            Detected Variables
          </Form.Label>
          <div>
            {detectedVariables.map((variable, index) => (
              <Badge key={index} bg="info" className="me-2 mb-2">
                {variable}
              </Badge>
            ))}
          </div>
          <Form.Text className="text-muted">
            These variables will be replaced with actual values when sending messages.
          </Form.Text>
        </Form.Group>
      )}

      {editingTemplate && (
        <Form.Group className="mb-3">
          <Form.Label>Template ID</Form.Label>
          <Form.Control
            type="text"
            value={editingTemplate.id}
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
        {loading ? 'Saving...' : editingTemplate ? 'Update Template' : 'Create Template'}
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

export default TemplatesManagement;