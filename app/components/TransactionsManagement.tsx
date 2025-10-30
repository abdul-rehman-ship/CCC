'use client';

import { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Badge, Alert, Modal } from 'react-bootstrap';
import { ref, onValue, remove } from 'firebase/database';
import { database } from '../lib/firebase';
import toast from 'react-hot-toast';
import { FaTrash, FaEye, FaHistory, FaCheckCircle, FaClock, FaTimesCircle, FaPhone } from 'react-icons/fa';

interface Transaction {
  id: string;
  groupId: string;
  groupName: string;
  staffId: string;
  staffName: string;
  message: string;
  clientCount: number;
  clientNumbers: string[]; // Add client numbers array
  status: 'pending' | 'sent' | 'failed';
  createdAt: string;
  scheduledFor: string;
  templateUsed: string;
}

const TransactionsManagement: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  useEffect(() => {
    const transactionsRef = ref(database, 'transactions');
    
    const unsubscribe = onValue(transactionsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const transactionsArray: Transaction[] = Object.keys(data).map(key => ({
          id: key,
          ...data[key],
          clientNumbers: data[key].clientNumbers || [] // Ensure clientNumbers exists
        }));
        // Sort by creation date, newest first
        transactionsArray.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setTransactions(transactionsArray);
      } else {
        setTransactions([]);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleViewDetails = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setShowDetailsModal(true);
  };

  const handleDelete = async (transactionId: string) => {
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      try {
        await remove(ref(database, `transactions/${transactionId}`));
        toast.success('Transaction deleted successfully!');
      } catch (error) {
        toast.error('Error deleting transaction');
        console.error(error);
      }
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'sent':
        return <Badge bg="success"><FaCheckCircle className="me-1" /> Sent</Badge>;
      case 'pending':
        return <Badge bg="warning"><FaClock className="me-1" /> Pending</Badge>;
      case 'failed':
        return <Badge bg="danger"><FaTimesCircle className="me-1" /> Failed</Badge>;
      default:
        return <Badge bg="secondary">{status}</Badge>;
    }
  };

  const totalTransactions = transactions.length;
  const pendingTransactions = transactions.filter(t => t.status === 'pending').length;
  const sentTransactions = transactions.filter(t => t.status === 'sent').length;
  const failedTransactions = transactions.filter(t => t.status === 'failed').length;

  return (
    <Container fluid>
      {/* Stats Overview */}
      <Row className="mb-4">
        <Col lg={3}>
          <Card className="border-0 bg-gray-800 text-white">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="text-white">Total Transactions</h6>
                  <h3 className="fw-bold text-primary">{totalTransactions}</h3>
                </div>
                <div className="bg-primary bg-opacity-25 p-3 rounded">
                  <FaHistory className="fs-4 text-primary" />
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
                  <h6 className="text-white">Pending</h6>
                  <h3 className="fw-bold text-warning">{pendingTransactions}</h3>
                </div>
                <div className="bg-warning bg-opacity-25 p-3 rounded">
                  <FaClock className="fs-4 text-warning" />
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
                  <h6 className="text-white">Sent</h6>
                  <h3 className="fw-bold text-success">{sentTransactions}</h3>
                </div>
                <div className="bg-success bg-opacity-25 p-3 rounded">
                  <FaCheckCircle className="fs-4 text-success" />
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
                  <h6 className="text-white">Failed</h6>
                  <h3 className="fw-bold text-danger">{failedTransactions}</h3>
                </div>
                <div className="bg-danger bg-opacity-25 p-3 rounded">
                  <FaTimesCircle className="fs-4 text-danger" />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Transactions List */}
      <Card className="border-0 bg-gray-800 text-white">
        <Card.Header className="bg-gray-700 border-0 d-flex justify-content-between align-items-center">
          <h5 className="mb-0 text-white">Message Transactions</h5>
        </Card.Header>
        <Card.Body>
          {transactions.length === 0 ? (
            <Alert variant="info" className="text-center">
              No transactions found. Send your first message to see transactions here!
            </Alert>
          ) : (
            <div className="table-responsive">
              <Table hover variant="dark" className="mb-0">
                <thead>
                  <tr>
                    <th className="text-white">Group</th>
                    <th className="text-white">Staff</th>
                    <th className="text-white">Message Preview</th>
                    <th className="text-white">Clients</th>
                    <th className="text-white">Client Numbers</th>
                    <th className="text-white">Status</th>
                    <th className="text-white">Created</th>
                    <th className="text-white">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr key={transaction.id}>
                      <td className="fw-semibold text-white">{transaction.groupName}</td>
                      <td className="text-white">{transaction.staffName}</td>
                      <td>
                        <span className="text-white">
                          {transaction.message.length > 50 
                            ? `${transaction.message.substring(0, 50)}...` 
                            : transaction.message
                          }
                        </span>
                      </td>
                      <td>
                        <Badge bg="info">{transaction.clientCount}</Badge>
                      </td>
                      <td>
                        <div style={{ maxWidth: '200px' }}>
                          {transaction.clientNumbers && transaction.clientNumbers.slice(0, 2).map((phone, index) => (
                            <div key={index} className="text-white small">
                              <FaPhone className="me-1" size={10} />
                              {phone}
                            </div>
                          ))}
                          {transaction.clientNumbers && transaction.clientNumbers.length > 2 && (
                            <div className="text-white small">
                              +{transaction.clientNumbers.length - 2} more...
                            </div>
                          )}
                        </div>
                      </td>
                      <td>{getStatusBadge(transaction.status)}</td>
                      <td className="text-white">{new Date(transaction.createdAt).toLocaleString()}</td>
                      <td>
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="me-2"
                          onClick={() => handleViewDetails(transaction)}
                          title="View details"
                        >
                          <FaEye />
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleDelete(transaction.id)}
                          title="Delete transaction"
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

      {/* Transaction Details Modal */}
      <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} centered className="dark-modal" size="lg">
        <Modal.Header closeButton className="bg-gray-800 border-secondary text-white">
          <Modal.Title className="text-white">
            Transaction Details
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-gray-800 text-white" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
          {selectedTransaction && (
            <Row>
              <Col md={6}>
                <div className="mb-3">
                  <strong className="text-white">Group:</strong>
                  <div className="text-white">{selectedTransaction.groupName}</div>
                </div>
                <div className="mb-3">
                  <strong className="text-white">Staff:</strong>
                  <div className="text-white">{selectedTransaction.staffName}</div>
                </div>
                <div className="mb-3">
                  <strong className="text-white">Total Clients:</strong>
                  <div className="text-white">{selectedTransaction.clientCount}</div>
                </div>
                <div className="mb-3">
                  <strong className="text-white">Status:</strong>
                  <div>{getStatusBadge(selectedTransaction.status)}</div>
                </div>
              </Col>
              <Col md={6}>
                <div className="mb-3">
                  <strong className="text-white">Created:</strong>
                  <div className="text-white">{new Date(selectedTransaction.createdAt).toLocaleString()}</div>
                </div>
                <div className="mb-3">
                  <strong className="text-white">Scheduled For:</strong>
                  <div className="text-white">{new Date(selectedTransaction.scheduledFor).toLocaleString()}</div>
                </div>
                <div className="mb-3">
                  <strong className="text-white">Template Used:</strong>
                  <div className="text-white">{selectedTransaction.templateUsed === 'custom' ? 'Custom Message' : 'Template'}</div>
                </div>
              </Col>
              <Col md={12}>
                <div className="mb-3">
                  <strong className="text-white">Message Content:</strong>
                  <div className="bg-gray-700 p-3 rounded mt-2">
                    <p className="text-white mb-0">{selectedTransaction.message}</p>
                  </div>
                </div>
              </Col>
              <Col md={12}>
                <div className="mb-3">
                  <strong className="text-white">Client Phone Numbers ({selectedTransaction.clientNumbers?.length || 0}):</strong>
                  <div className="bg-gray-700 p-3 rounded mt-2">
                    <div className="row">
                      {selectedTransaction.clientNumbers && selectedTransaction.clientNumbers.map((phone, index) => (
                        <div key={index} className="col-md-6 col-lg-4 mb-2">
                          <div className="text-white d-flex align-items-center">
                            <FaPhone className="me-2 text-success" size={12} />
                            {phone}
                          </div>
                        </div>
                      ))}
                    </div>
                    {(!selectedTransaction.clientNumbers || selectedTransaction.clientNumbers.length === 0) && (
                      <div className="text-white text-center">No client numbers available</div>
                    )}
                  </div>
                </div>
              </Col>
            </Row>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-gray-800 border-secondary">
          <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
            Close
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
        .dark-modal .modal-content {
          background-color: #1f2937;
          border: 1px solid #374151;
        }
      `}</style>
    </Container>
  );
};

export default TransactionsManagement;