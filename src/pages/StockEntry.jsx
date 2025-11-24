import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { stockEntriesAPI, productsAPI } from '../services/api';
import { 
  Plus, 
  Search, 
  Package, 
  Receipt,
  Trash2,
  Save,
  Eye,
  Download
} from 'lucide-react';

const StockEntry = () => {
  const { isOwner } = useAuth();
  const [stockEntries, setStockEntries] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [downloadingPDF, setDownloadingPDF] = useState(null);
  const [formData, setFormData] = useState({
    supplierName: '',
    supplierPhone: '',
    notes: '',
    items: []
  });
  const [newItem, setNewItem] = useState({
    productId: '',
    name: '',
    quantity: '',
    costPrice: ''
  });

  useEffect(() => {
    fetchStockEntries();
    fetchProducts();
  }, []);

  const fetchStockEntries = async () => {
    try {
      setLoading(true);
      const response = await stockEntriesAPI.getAll();
      setStockEntries(response.data.stockEntries);
    } catch (error) {
      console.error('Error fetching stock entries:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await productsAPI.getAll({ limit: 100 });
      setProducts(response.data.products);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const handleAddItem = () => {
    if (!newItem.productId || !newItem.name || !newItem.quantity || !newItem.costPrice) {
      alert('Please fill all item fields');
      return;
    }

    const item = {
      ...newItem,
      quantity: parseInt(newItem.quantity),
      costPrice: parseFloat(newItem.costPrice),
      total: parseInt(newItem.quantity) * parseFloat(newItem.costPrice)
    };

    setFormData({
      ...formData,
      items: [...formData.items, item]
    });

    setNewItem({
      productId: '',
      name: '',
      quantity: '',
      costPrice: ''
    });
  };

  const removeItem = (index) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.items.length === 0) {
      alert('Please add at least one item');
      return;
    }

    if (!formData.supplierName || !formData.supplierPhone) {
      alert('Please fill supplier information');
      return;
    }

    try {
      if (process.env.NODE_ENV !== 'production') {
        console.debug('Submitting stock entry payload', formData);
      }
      await stockEntriesAPI.create(formData);
      setShowAddModal(false);
      resetForm();
      fetchStockEntries();
      alert('Stock entry created successfully!');
    } catch (error) {
      const serverMessage = error?.response?.data?.message || error?.message || 'Unknown error';
      console.error('Error creating stock entry:', serverMessage, error?.response?.data);
      alert(`Error creating stock entry: ${serverMessage}`);
    }
  };

  const resetForm = () => {
    setFormData({
      supplierName: '',
      supplierPhone: '',
      notes: '',
      items: []
    });
    setNewItem({
      productId: '',
      name: '',
      quantity: '',
      costPrice: ''
    });
  };

  const getTotalAmount = () => {
    return formData.items.reduce((total, item) => total + item.total, 0);
  };

  const handleViewDetails = (entry) => {
    setSelectedEntry(entry);
    setShowDetailsModal(true);
  };

  const handleDownloadPDF = async (entryId, entryNumber) => {
    try {
      setDownloadingPDF(entryId);
      const token = localStorage.getItem('token');
      const API_BASE_URL = 'http://localhost:5000/api';
      
      const response = await fetch(`${API_BASE_URL}/stock-entries/${entryId}/pdf`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Failed to download PDF' }));
        throw new Error(errorData.message || 'Failed to download PDF');
      }

      // Get the PDF blob
      const blob = await response.blob();
      
      // Create a download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `receipt-${entryNumber || entryId}.pdf`;
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 100);
    } catch (error) {
      console.error('Error downloading PDF:', error);
      alert(`Failed to download PDF: ${error.message}`);
    } finally {
      setDownloadingPDF(null);
    }
  };

  if (!isOwner()) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-600">Only owners can access stock entry.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Stock Entry</h1>
          <p className="mt-1 text-sm text-gray-500">
            Add new stock to inventory
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn-primary flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Stock Entry
        </button>
      </div>

      {/* Stock Entries List */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Stock Entries</h3>
        
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : stockEntries.length === 0 ? (
          <div className="text-center py-8">
            <Package className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No stock entries</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by creating a new stock entry.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {stockEntries.map((entry) => (
              <div key={entry._id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-medium text-gray-900">Entry #{entry.entryNumber}</h4>
                    <p className="text-sm text-gray-500">Supplier: {entry.supplierName}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(entry.createdAt).toLocaleDateString()} - {entry.items.length} items
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">₹{entry.totalAmount.toFixed(2)}</p>
                    <div className="flex space-x-2 mt-2">
                      <button
                        onClick={() => handleViewDetails(entry)}
                        className="text-primary-600 hover:text-primary-700 text-sm flex items-center"
                        title="View Entry Details"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </button>
                      <button
                        onClick={() => handleDownloadPDF(entry._id, entry.entryNumber)}
                        disabled={downloadingPDF === entry._id}
                        className="text-green-600 hover:text-green-700 text-sm flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Download PDF Receipt"
                      >
                        {downloadingPDF === entry._id ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600 mr-1"></div>
                        ) : (
                          <Download className="h-4 w-4 mr-1" />
                        )}
                        PDF
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Stock Entry Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Add Stock Entry</h3>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Supplier Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Supplier Name</label>
                    <input
                      type="text"
                      value={formData.supplierName}
                      onChange={(e) => setFormData({...formData, supplierName: e.target.value})}
                      className="input-field mt-1"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Supplier Phone</label>
                    <input
                      type="text"
                      value={formData.supplierPhone}
                      onChange={(e) => setFormData({...formData, supplierPhone: e.target.value})}
                      className="input-field mt-1"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Notes (Optional)</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    className="input-field mt-1"
                    rows="3"
                  />
                </div>

                {/* Add Items */}
                <div className="border-t pt-6">
                  <h4 className="text-md font-medium text-gray-900 mb-4">Add Items</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Select Product</label>
                      <select
                        value={newItem.productId}
                        onChange={(e) => {
                          const selectedProduct = products.find(p => p.productId === e.target.value);
                          setNewItem({
                            ...newItem, 
                            productId: e.target.value,
                            name: selectedProduct ? selectedProduct.name : ''
                          });
                        }}
                        className="input-field mt-1"
                      >
                        <option value="">Choose a product...</option>
                        {products.map(product => (
                          <option key={product._id} value={product.productId}>
                            {product.productId} - {product.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Product Name</label>
                      <input
                        type="text"
                        value={newItem.name}
                        className="input-field mt-1 bg-gray-50"
                        placeholder="Auto-filled when product is selected"
                        readOnly
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Quantity</label>
                      <input
                        type="number"
                        value={newItem.quantity}
                        onChange={(e) => setNewItem({...newItem, quantity: e.target.value})}
                        className="input-field mt-1"
                        min="1"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Cost Price</label>
                      <input
                        type="number"
                        value={newItem.costPrice}
                        onChange={(e) => setNewItem({...newItem, costPrice: e.target.value})}
                        className="input-field mt-1"
                        min="0"
                        step="0.01"
                      />
                    </div>
                  </div>
                  
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="btn-secondary flex items-center"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Item
                  </button>
                </div>

                {/* Items List */}
                {formData.items.length > 0 && (
                  <div className="border-t pt-6">
                    <h4 className="text-md font-medium text-gray-900 mb-4">Items ({formData.items.length})</h4>
                    <div className="space-y-2">
                      {formData.items.map((item, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">{item.name}</p>
                            <p className="text-sm text-gray-500">ID: {item.productId}</p>
                          </div>
                          <div className="flex items-center space-x-4">
                            <span className="text-sm text-gray-500">Qty: {item.quantity}</span>
                            <span className="text-sm text-gray-500">₹{item.costPrice}</span>
                            <span className="font-medium">₹{item.total.toFixed(2)}</span>
                            <button
                              type="button"
                              onClick={() => removeItem(index)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    <div className="mt-4 pt-4 border-t">
                      <div className="flex justify-between text-lg font-bold">
                        <span>Total Amount:</span>
                        <span>₹{getTotalAmount().toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Form Actions */}
                <div className="flex justify-end space-x-3 pt-6 border-t">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddModal(false);
                      resetForm();
                    }}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary flex items-center"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Create Stock Entry
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Stock Entry Details Modal */}
      {showDetailsModal && selectedEntry && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Entry #{selectedEntry.entryNumber}
                </h3>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Date:</span>
                    <span className="ml-2 font-medium">
                      {new Date(selectedEntry.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Time:</span>
                    <span className="ml-2 font-medium">
                      {new Date(selectedEntry.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">Supplier Name:</span>
                    <span className="ml-2 font-medium">{selectedEntry.supplierName}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Supplier Phone:</span>
                    <span className="ml-2 font-medium">{selectedEntry.supplierPhone}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Created by:</span>
                    <span className="ml-2 font-medium">{selectedEntry.createdBy?.email}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Status:</span>
                    <span className="ml-2 font-medium capitalize">{selectedEntry.status}</span>
                  </div>
                </div>

                {selectedEntry.notes && (
                  <div>
                    <span className="text-gray-500 text-sm">Notes:</span>
                    <p className="mt-1 text-sm text-gray-900">{selectedEntry.notes}</p>
                  </div>
                )}

                <div className="border-t pt-4">
                  <h4 className="font-medium text-gray-900 mb-3">Items</h4>
                  <div className="space-y-2">
                    {selectedEntry.items.map((item, index) => (
                      <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <div>
                          <p className="font-medium text-gray-900">{item.name}</p>
                          <p className="text-sm text-gray-500">ID: {item.productId} | Qty: {item.quantity} × ₹{item.costPrice}</p>
                        </div>
                        <p className="font-medium">₹{item.total.toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t pt-4">
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total Amount:</span>
                    <span>₹{selectedEntry.totalAmount.toFixed(2)}</span>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    onClick={() => setShowDetailsModal(false)}
                    className="btn-secondary"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => handleDownloadPDF(selectedEntry._id, selectedEntry.entryNumber)}
                    disabled={downloadingPDF === selectedEntry._id}
                    className="btn-primary flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {downloadingPDF === selectedEntry._id ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Downloading...
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4 mr-2" />
                        Download PDF
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StockEntry;
