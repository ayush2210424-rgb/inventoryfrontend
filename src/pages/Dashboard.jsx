import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardAPI } from '../services/api';
import { SalesChart, CategoryChart, RevenueChart, LowStockChart } from '../components/Charts';
import { 
  Package, 
  TrendingUp, 
  AlertTriangle, 
  ShoppingCart,
  DollarSign,
  BarChart3,
  RefreshCw
} from 'lucide-react';

const Dashboard = () => {
  const { isOwner } = useAuth();
  const location = useLocation();
  const [stats, setStats] = useState(null);
  const [salesChart, setSalesChart] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [lowStockAlerts, setLowStockAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = useCallback(async (showRefreshing = false) => {
    try {
      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      
      if (isOwner()) {
        // Fetch all dashboard data for owner
        const [statsRes, chartRes, categoryRes, alertsRes] = await Promise.all([
          dashboardAPI.getStats(),
          dashboardAPI.getSalesChart(),
          dashboardAPI.getCategoryDistribution(),
          dashboardAPI.getLowStockAlerts()
        ]);
        
        setStats(statsRes.data);
        setSalesChart(chartRes.data);
        setCategoryData(categoryRes.data);
        setLowStockAlerts(alertsRes.data);
      } else {
        // Fetch limited data for cashier
        const statsRes = await dashboardAPI.getStats();
        setStats(statsRes.data);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isOwner]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Refresh when navigating to dashboard
  useEffect(() => {
    if (location.pathname === '/') {
      fetchDashboardData();
    }
  }, [location.pathname, fetchDashboardData]);

  // Auto-refresh on window focus
  useEffect(() => {
    const handleFocus = () => {
      if (location.pathname === '/') {
        fetchDashboardData(true);
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [location.pathname, fetchDashboardData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const statCards = [
    {
      name: 'Total Products',
      value: stats?.totalProducts || 0,
      icon: Package,
      color: 'bg-blue-500'
    },
    {
      name: 'Today\'s Sales',
      value: stats?.todayStats?.sales || 0,
      icon: ShoppingCart,
      color: 'bg-green-500'
    },
    {
      name: 'Today\'s Revenue',
      value: `₹${stats?.todayStats?.revenue?.toFixed(2) || 0}`,
      icon: DollarSign,
      color: 'bg-purple-500'
    },
    {
      name: 'Low Stock Items',
      value: stats?.lowStockProducts || 0,
      icon: AlertTriangle,
      color: 'bg-red-500'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">
            Welcome to SmartMart Inventory Management System
          </p>
        </div>
        <button
          onClick={() => fetchDashboardData(true)}
          disabled={refreshing || loading}
          className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          title="Refresh dashboard data"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.name} className="card">
              <div className="flex items-center">
                <div className={`flex-shrink-0 p-3 rounded-lg ${card.color}`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">{card.name}</p>
                  <p className="text-2xl font-semibold text-gray-900">{card.value}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts and Additional Info - Owner Only */}
      {isOwner() && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sales Chart */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Sales Trend (Last 7 Days)</h3>
            {salesChart.length > 0 ? (
              <SalesChart data={salesChart} />
            ) : (
              <div className="h-64 flex items-center justify-center">
                <BarChart3 className="h-12 w-12 text-gray-400" />
                <p className="ml-2 text-gray-500">No sales data available</p>
              </div>
            )}
          </div>

          {/* Category Distribution */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Stock by Category</h3>
            {categoryData.length > 0 ? (
              <CategoryChart data={categoryData} />
            ) : (
              <div className="h-64 flex items-center justify-center">
                <BarChart3 className="h-12 w-12 text-gray-400" />
                <p className="ml-2 text-gray-500">No category data available</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Additional Charts - Owner Only */}
      {isOwner() && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Chart */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Daily Revenue</h3>
            {salesChart.length > 0 ? (
              <RevenueChart data={salesChart} />
            ) : (
              <div className="h-64 flex items-center justify-center">
                <BarChart3 className="h-12 w-12 text-gray-400" />
                <p className="ml-2 text-gray-500">No revenue data available</p>
              </div>
            )}
          </div>

          {/* Low Stock Chart */}
          <div className="card">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Low Stock Items</h3>
            {lowStockAlerts.length > 0 ? (
              <LowStockChart data={lowStockAlerts} />
            ) : (
              <div className="h-64 flex items-center justify-center">
                <BarChart3 className="h-12 w-12 text-gray-400" />
                <p className="ml-2 text-gray-500">No low stock items</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Low Stock Alerts - Owner Only */}
      {isOwner() && lowStockAlerts.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Low Stock Alerts</h3>
          <div className="space-y-3">
            {lowStockAlerts.slice(0, 5).map((product) => (
              <div key={product._id} className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{product.name}</p>
                  <p className="text-sm text-gray-500">{product.category}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-red-600">
                    {product.quantity === 0 ? 'Out of Stock' : `${product.quantity} left`}
                  </p>
                </div>
              </div>
            ))}
            {lowStockAlerts.length > 5 && (
              <p className="text-sm text-gray-500 text-center">
                And {lowStockAlerts.length - 5} more items...
              </p>
            )}
          </div>
        </div>
      )}

      {/* Recent Sales - Owner Only */}
      {isOwner() && stats?.recentSales && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Sales</h3>
          <div className="space-y-3">
            {stats.recentSales.map((sale) => (
              <div key={sale._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">Bill #{sale.billNumber}</p>
                  <p className="text-sm text-gray-500">{sale.customerName}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900">₹{sale.finalAmount.toFixed(2)}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(sale.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
