import { supabase } from './supabaseClient';

const EMAILJS_PUBLIC_KEY = 'dtO4WFuI4FCeqhwR_';
const EMAILJS_SERVICE_ID = 'service_n5rdi6t';
import React, { useState, useEffect } from 'react';
import {
  HashRouter as BrowserRouter,
  Routes,
  Route,
  Link,
  useNavigate,
  useParams,
} from 'react-router-dom';
import {
  Search,
  Plus,
  FileText,
  Users,
  TrendingUp,
  Video,
  Bell,
  Settings,
  Lock,
  CreditCard,
  X,
  XCircle,
  CheckCircle,
  Share2,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Download,
  Tag,
  Edit2,
  Trash2,
  ShoppingBasket,
  ShoppingBag,
  Send,
  BarChart3,
  BarChart2,
  DollarSign,
  ShoppingCart as ShoppingCartIcon,
  Target,
  Package,
  LogOut,
  UserCircle,
  Phone,
  Camera,
  Music,
  MessageSquare,
  Calendar,
  Briefcase,
  Truck,
  Mail,
  Eye,
  Award,
  RefreshCw,
  Save,
  AlertTriangle,
  Clock,
  Clipboard,
  MapPin,
  HelpCircle,
  Info,
  ClipboardList,
  Menu,
} from 'lucide-react';
import jsPDF from 'jspdf';
import rhyaLogo from './assets/rhyalogo.png'; // Import logo
import whatsappIcon from './assets/whatsapp.svg';
import instagramIcon from './assets/instagram.svg';
import tiktokIcon from './assets/tiktok.svg';


// ===== ANALYTICS COMPONENT =====
const AnalyticsDashboard = ({ products, customers, leads }) => {
  const [timeRange, setTimeRange] = useState('30days');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [showCustomerRanking, setShowCustomerRanking] = useState(false);
  const [showPlatformRanking, setShowPlatformRanking] = useState(false);
  const [showProductRanking, setShowProductRanking] = useState(false);
  const [productRankingMode, setProductRankingMode] = useState('sales');
  const [showAllCustomersModal, setShowAllCustomersModal] = useState(false);
  const [showAllProductsModal, setShowAllProductsModal] = useState(false);
  const [platformRankingMode, setPlatformRankingMode] = useState('revenue');
  const [viewingProductDetail, setViewingProductDetail] = useState(null); 
  const [purchaseSelectedProducts, setPurchaseSelectedProducts] = useState([]);
  const [theyBoughtLeadTarget, setTheyBoughtLeadTarget] = useState(null);
  
  const [duplicatePhoneWarning, setDuplicatePhoneWarning] = useState(null);
  const [pendingCustomerData, setPendingCustomerData] = useState(null);

  const calculateAnalytics = () => {
    const now = new Date();
    let startDate;

    switch (timeRange) {
      case '7days':
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case '30days':
        startDate = new Date(now.setDate(now.getDate() - 30));
        break;
      case '90days':
        startDate = new Date(now.setDate(now.getDate() - 90));
        break;
      default:
        startDate = new Date(0);
    }

    let filteredCustomers = customers.filter((c) => {
      if (!c.createdAt) return true;
      const matchesDate = new Date(c.createdAt) >= startDate;
      const matchesPlatform =
        platformFilter === 'all' || c.contactType === platformFilter;
      return matchesDate && matchesPlatform;
    });

    const filteredLeads = leads.filter((l) => {
      if (!l.createdAt) return true;
      return new Date(l.createdAt) >= startDate;
    });

    const totalRevenue = filteredCustomers.reduce(
      (sum, c) => sum + (c.totalPurchased || 0),
      0
    );
    const totalCustomers = filteredCustomers.length;
    const paidCustomers = filteredCustomers.filter(
      (c) => c.status === 'closed'
    ).length;
    const conversionRate =
      totalCustomers > 0
        ? ((paidCustomers / totalCustomers) * 100).toFixed(1)
        : 0;

    const productSales = {};
    filteredCustomers.forEach((customer) => {
      if (customer.purchasedProducts && customer.purchasedProducts.length > 0) {
        customer.purchasedProducts.forEach((item) => {
          productSales[item.productId] =
            (productSales[item.productId] || 0) + item.quantity;
        });
      }
    });

    const topProducts = Object.entries(productSales)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([productId, count]) => {
        const product = products.find((p) => p.id === productId);
        return {
          name: product?.name || 'Unknown',
          count,
          revenue: (product?.price || 0) * count,
        };
      });

    const avgOrderValue =
      paidCustomers > 0 ? (totalRevenue / paidCustomers).toFixed(2) : 0;
    const openLeads = filteredLeads.filter((l) => l.status === 'open').length;

    // Calculate platform performance (customers + leads)
    const platformStats = {};
    ['whatsapp', 'whatsapp_business', 'instagram', 'tiktok'].forEach(
      (platform) => {
        const platformCustomers = filteredCustomers.filter(
          (c) => c.contactType === platform || c.preferredPlatform === platform
        );
        const platformLeads = filteredLeads.filter(
          (l) => l.contactType === platform || l.preferredPlatform === platform
        );
        const platformRevenue = platformCustomers.reduce(
          (sum, c) => sum + (c.totalPurchased || 0),
          0
        );
        const platformPaid = platformCustomers.filter(
          (c) => c.status === 'closed'
        ).length;
         const total = platformCustomers.length + platformLeads.length;
        platformStats[platform] = {
          name:
            platform === 'whatsapp'
              ? 'WhatsApp'
              : platform === 'whatsapp_business'
              ? 'WhatsApp Business'
              : platform === 'instagram'
              ? 'Instagram'
              : 'TikTok',
          revenue: platformRevenue,
          customers: platformCustomers.length,
          leads: platformLeads.length,
          conversions: platformPaid,
          conversionRate: total > 0 ? ((platformPaid / total) * 100).toFixed(1) : 0,
        };
      }
    );

    const platformRankings = Object.values(platformStats)
      .filter((p) => p.customers > 0 || p.leads > 0);

    // Top 20 customers by spending
    const top20Customers = filteredCustomers
      .filter((c) => c.totalPurchased > 0)
      .sort((a, b) => (b.totalPurchased || 0) - (a.totalPurchased || 0))
      .slice(0, 20)
      .map((c) => ({
        name: c.name,
        spent: c.totalPurchased,
        platform: c.contactType,
      }));

    // Product rankings by sales
    const productSalesCounts = {};
    filteredCustomers.forEach(customer => {
      customer.purchasedProducts?.forEach(item => {
        productSalesCounts[item.productId] = (productSalesCounts[item.productId] || 0) + item.quantity;
      });
    });
    
    const productRankingsBySales = Object.entries(productSalesCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([productId, count]) => {
        const product = products.find(p => p.id === productId);
        return {
          name: product?.name || 'Unknown',
          sales: count,
          revenue: (product?.price || 0) * count
        };
      })
      .filter(p => p.sales > 0);
    
    // Product rankings by enquiries (interested products from customers + leads)
    const productEnquiryCounts = {};
    filteredCustomers.forEach(customer => {
      customer.interestedProducts?.forEach(productId => {
        productEnquiryCounts[productId] = (productEnquiryCounts[productId] || 0) + 1;
      });
    });
    filteredLeads.forEach(lead => {
      lead.interestedProducts?.forEach(productId => {
        productEnquiryCounts[productId] = (productEnquiryCounts[productId] || 0) + 1;
      });
    });
    
    const productRankingsByEnquiries = Object.entries(productEnquiryCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([productId, count]) => {
        const product = products.find(p => p.id === productId);
        return {
          name: product?.name || 'Unknown',
          enquiries: count
        };
      })
      .filter(p => p.enquiries > 0);
    
    // All customers ranked
    const allCustomersRanked = filteredCustomers
      .filter(c => c.totalPurchased > 0)
      .sort((a, b) => (b.totalPurchased || 0) - (a.totalPurchased || 0))
      .map(c => ({
        name: c.name,
        spent: c.totalPurchased,
        platform: c.contactType
      }));

    return {
      totalRevenue,
      totalCustomers,
      paidCustomers,
      conversionRate,
      topProducts,
      avgOrderValue,
      openLeads,
      platformRankings,
      top20Customers,
      allCustomersRanked,
      productRankingsBySales,
      productRankingsByEnquiries,
    };
  };

  const stats = calculateAnalytics();

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
        <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
        <div className="flex gap-2">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-4 py-2 border rounded-lg"
          >
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="90days">Last 90 Days</option>
            <option value="all">All Time</option>
          </select>
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="px-4 py-2 border rounded-lg"
          >
            <option value="all">All Platforms</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="whatsapp_business">WhatsApp Business</option>
            <option value="instagram">Instagram</option>
            <option value="tiktok">TikTok</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-green-500 to-green-600 text-gray-900 p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">
                Total Revenue
              </p>
              <p className="text-3xl font-bold mt-1">
                ₦{stats.totalRevenue.toLocaleString()}
              </p>
            </div>
            <DollarSign size={40} className="opacity-20" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-gray-900 p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">
                Total Customers
              </p>
              <p className="text-3xl font-bold mt-1">{stats.totalCustomers}</p>
            </div>
            <Users size={40} className="opacity-20" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-gray-900 p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">
                Conversion Rate
              </p>
              <p className="text-3xl font-bold mt-1">{stats.conversionRate}%</p>
            </div>
            <TrendingUp size={40} className="opacity-20" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-yellow-300 text-gray-900 p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-300 text-sm font-medium">Open Leads</p>
              <p className="text-3xl font-bold mt-1">{stats.openLeads}</p>
            </div>
            <Target size={40} className="opacity-20" />
          </div>
        </div>
        {/* Platform Rankings */}
{/* RANKINGS SECTION - COLLAPSIBLE */}
<div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-xl font-bold mb-4">Rankings</h3>
          
          <div className="space-y-3">
            {/* 1. PLATFORM RANKING */}
            <div>
              <button
                onClick={() => setShowPlatformRanking(!showPlatformRanking)}
                className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-yellow-50 to-teal-50 rounded-lg hover:from-teal-100 hover:to-yellow-100 transition"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl"> </span>
                  <div className="text-left">
                    <p className="font-bold text-lg">Platform Performance</p>
                    <p className="text-sm text-gray-600">Best to worst performing platforms</p>
                  </div>
                </div>
                <ChevronRight size={24} className={`transform transition-transform ${showPlatformRanking ? 'rotate-90' : ''}`} />
              </button>
              
              {showPlatformRanking && (
                <div className="mt-3 pl-4 pr-4 pb-4">
                  <div className="flex gap-2 mb-4">
                    <button
                      onClick={() => setPlatformRankingMode('revenue')}
                      className={`flex-1 py-2 px-3 rounded-lg font-medium text-sm transition ${platformRankingMode === 'revenue' ? 'bg-teal-400 text-gray-900' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                    >By Revenue</button>
                    <button
                      onClick={() => setPlatformRankingMode('conversion')}
                      className={`flex-1 py-2 px-3 rounded-lg font-medium text-sm transition ${platformRankingMode === 'conversion' ? 'bg-teal-400 text-gray-900' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                    >By Conversion</button>
                    <button
                      onClick={() => setPlatformRankingMode('leads')}
                      className={`flex-1 py-2 px-3 rounded-lg font-medium text-sm transition ${platformRankingMode === 'leads' ? 'bg-teal-400 text-gray-900' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                    >By Leads</button>
                  </div>
                  {stats.platformRankings && stats.platformRankings.length > 0 ? (
                    <div className="space-y-3">
                      {[...stats.platformRankings]
                        .sort((a, b) =>
                          platformRankingMode === 'revenue' ? b.revenue - a.revenue :
                          platformRankingMode === 'conversion' ? b.conversionRate - a.conversionRate :
                          (b.leads + b.customers) - (a.leads + a.customers)
                        )
                        .map((platform, index) => (
                        <div key={platform.name} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="text-xl font-bold text-gray-400">#{index + 1}</div>
                            <p className="font-bold text-base">{platform.name}</p>
                          </div>
                          <p className="text-2xl font-bold text-green-600 mb-2">₦{platform.revenue.toLocaleString()}</p>
                          <div className="flex flex-wrap gap-3 text-sm text-gray-600">
                            <span>{platform.customers} customers</span>
                            <span>•</span>
                            <span>{platform.leads} leads</span>
                            <span>•</span>
                            <span>{platform.conversions} sales</span>
                            <span>•</span>
                            <span className="text-teal-600 font-medium">{platform.conversionRate}% conversion</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-gray-400 py-6 text-sm">No platform data yet. Send some catalogs to get started.</p>
                  )}
                </div>
              )}
            </div>

            {/* 2. CUSTOMER RANKING */}
            <div>
              <button
                onClick={() => setShowCustomerRanking(!showCustomerRanking)}
                className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-yellow-50 to-teal-50 rounded-lg hover:from-teal-100 hover:to-yellow-100 transition"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl"> </span>
                  <div className="text-left">
                    <p className="font-bold text-lg">Customer Rankings</p>
                    <p className="text-sm text-gray-600">Top 20 customers by spending</p>
                  </div>
                </div>
                <ChevronRight size={24} className={`transform transition-transform ${showCustomerRanking ? 'rotate-90' : ''}`} />
              </button>
              
              {showCustomerRanking && stats.top20Customers && stats.top20Customers.length > 0 && (
                <div className="mt-3 pl-4 pr-4 pb-4">
                  <div className="space-y-2">
                    {stats.top20Customers.map((customer, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center font-bold text-sm ${
                            index === 0 ? 'bg-yellow-400 text-yellow-900' :
                            index === 1 ? 'bg-gray-300 text-gray-700' :
                            index === 2 ? 'bg-orange-300 text-orange-900' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {index + 1}
                          </div>
                          <div>
                            <p className="font-semibold text-sm">{customer.name}</p>
                            <p className="text-xs text-gray-500 capitalize">{customer.platform?.replace('_', ' ') || 'N/A'}</p>
                          </div>
                        </div>
                        <p className="font-bold text-green-600 flex-shrink-0">₦{customer.spent.toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                  
                  {stats.allCustomersRanked && stats.allCustomersRanked.length > 20 && (
                    <button
                      onClick={() => setShowAllCustomersModal(true)}
                      className="w-full mt-3 px-4 py-2 bg-teal-400 text-gray-900 rounded-lg hover:bg-teal-700 font-medium"
                    >
                      View All {stats.allCustomersRanked.length} Customers
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 3. PRODUCT RANKING */}
            <div>
              <button
                onClick={() => setShowProductRanking(!showProductRanking)}
                className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-yellow-50 to-teal-50 rounded-lg hover:from-teal-100 hover:to-yellow-100 transition"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl"> </span>
                  <div className="text-left">
                    <p className="font-bold text-lg">Product Rankings</p>
                    <p className="text-sm text-gray-600">Top 20 products by sales/enquiries</p>
                  </div>
                </div>
                <ChevronRight size={24} className={`transform transition-transform ${showProductRanking ? 'rotate-90' : ''}`} />
              </button>
              
              {showProductRanking && (
                <div className="mt-3 pl-4 pr-4 pb-4">
                  <div className="flex gap-2 mb-4">
                    <button
                      onClick={() => setProductRankingMode('sales')}
                      className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
                        productRankingMode === 'sales'
                          ? 'bg-teal-400 text-gray-900'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      By Sales
                    </button>
                    <button
                      onClick={() => setProductRankingMode('enquiries')}
                      className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
                        productRankingMode === 'enquiries'
                          ? 'bg-teal-400 text-gray-900'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      By Enquiries
                    </button>
                  </div>

                  {productRankingMode === 'sales' && stats.productRankingsBySales && stats.productRankingsBySales.length > 0 && (
                    <div>
                      <div className="space-y-2">
                        {stats.productRankingsBySales.slice(0, 20).map((product, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                          >
                            <div className="flex items-center gap-3">
                              <div className="text-lg font-bold text-gray-400">#{index + 1}</div>
                              <div>
                                <p className="font-semibold text-sm">{product.name}</p>
                                <p className="text-xs text-gray-600">{product.sales} units sold</p>
                              </div>
                            </div>
                            <p className="font-bold text-green-600">₦{product.revenue.toLocaleString()}</p>
                          </div>
                        ))}
                      </div>
                      
                      {stats.productRankingsBySales.length > 20 && (
                        <button
                          onClick={() => setShowAllProductsModal(true)}
                          className="w-full mt-3 px-4 py-2 bg-teal-400 text-gray-900 rounded-lg hover:bg-teal-700 font-medium"
                        >
                          View All {stats.productRankingsBySales.length} Products
                        </button>
                      )}
                    </div>
                  )}

                  {productRankingMode === 'enquiries' && stats.productRankingsByEnquiries && stats.productRankingsByEnquiries.length > 0 && (
                    <div>
                      <div className="space-y-2">
                        {stats.productRankingsByEnquiries.slice(0, 20).map((product, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                          >
                            <div className="flex items-center gap-3">
                              <div className="text-lg font-bold text-gray-400">#{index + 1}</div>
                              <p className="font-semibold text-sm">{product.name}</p>
                            </div>
                            <p className="font-bold text-blue-600">{product.enquiries} enquiries</p>
                          </div>
                        ))}
                      </div>
                      
                      {stats.productRankingsByEnquiries.length > 20 && (
                        <button
                          onClick={() => setShowAllProductsModal(true)}
                          className="w-full mt-3 px-4 py-2 bg-teal-400 text-gray-900 rounded-lg hover:bg-teal-700 font-medium"
                        >
                          View All {stats.productRankingsByEnquiries.length} Products
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ALL CUSTOMERS MODAL */}
        {showAllCustomersModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl p-6 max-w-4xl w-full max-h-[80vh] overflow-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">All Customers Ranked</h2>
                <button onClick={() => setShowAllCustomersModal(false)}>
                  <X size={24} />
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {stats.allCustomersRanked.map((customer, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm bg-blue-100 text-blue-700">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{customer.name}</p>
                        <p className="text-xs text-gray-500 capitalize">
                          {customer.platform?.replace('_', ' ') || 'N/A'}
                        </p>
                      </div>
                    </div>
                    <p className="font-bold text-green-600">₦{customer.spent.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ALL PRODUCTS MODAL */}
        {showAllProductsModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl p-6 max-w-4xl w-full max-h-[80vh] overflow-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">
                  📦 All Products Ranked {productRankingMode === 'sales' ? '(By Sales)' : '(By Enquiries)'}
                </h2>
                <button onClick={() => setShowAllProductsModal(false)}>
                  <X size={24} />
                </button>
              </div>
              
              <div className="space-y-2">
                {productRankingMode === 'sales' && stats.productRankingsBySales.map((product, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-lg font-bold text-gray-400">#{index + 1}</div>
                      <div>
                        <p className="font-semibold text-sm">{product.name}</p>
                        <p className="text-xs text-gray-600">{product.sales} units sold</p>
                      </div>
                    </div>
                    <p className="font-bold text-green-600">₦{product.revenue.toLocaleString()}</p>
                  </div>
                ))}
                
                {productRankingMode === 'enquiries' && stats.productRankingsByEnquiries.map((product, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-lg font-bold text-gray-400">#{index + 1}</div>
                      <p className="font-semibold text-sm">{product.name}</p>
                    </div>
                    <p className="font-bold text-blue-600">{product.enquiries} enquiries</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
            </div>
         

      
    </div>
  );
};

// ===== PAYMENT LINKS MODAL =====
const PaymentLinksModal = ({
  customer,
  onClose,
  settings,
  onPaymentLinkCreated,
}) => {
  const [amount, setAmount] = useState(customer?.totalPurchased || 0);
  const [loading, setLoading] = useState(false);
  const [paymentLink, setPaymentLink] = useState('');

  const generatePaymentLink = async () => {
    setLoading(true);

    try {
      const response = await fetch(
        'https://api.paystack.co/transaction/initialize',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${settings.paystackSecretKey || ''}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: customer.email || `${customer.phone}@placeholder.com`,
            amount: amount * 100,
            reference: `ORD-${customer.id}-${Date.now()}`,
            callback_url: window.location.origin + '/payment-success',
            metadata: {
              customer_id: customer.id,
              customer_name: customer.name,
              customer_phone: customer.phone,
            },
          }),
        }
      );

      const data = await response.json();

      if (data.status && data.data.authorization_url) {
        setPaymentLink(data.data.authorization_url);

        if (onPaymentLinkCreated) {
          onPaymentLinkCreated(customer.id, {
            paymentLink: data.data.authorization_url,
            reference: data.data.reference,
            amount: amount,
            createdAt: new Date().toISOString(),
          });
        }
      } else {
        alert(
          'Failed to generate payment link. Please check your Paystack settings.'
        );
      }
    } catch (error) {
      alert('Error generating payment link: ' + error.message);
    }

    setLoading(false);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Payment link copied to clipboard!');
  };

  const sendViaWhatsApp = () => {
    const message = `Hi ${
      customer.name
    }! 👋\n\nYour order total: ₦${amount.toLocaleString()}\n\n💳 Click here to pay securely:\n${paymentLink}\n\nThank you! 😊`;
    const whatsappUrl = `https://wa.me/${
      customer.phone
    }?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const sendViaInstagram = () => {
    const instagramUsername = customer.instagram || customer.phone;
    const instagramUrl = `https://www.instagram.com/direct/t/${instagramUsername}`;
    window.open(instagramUrl, '_blank');
    alert(
      `Payment link copied! Paste it in the Instagram chat:\n${paymentLink}`
    );
    copyToClipboard(paymentLink);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 max-w-md w-full">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Generate Payment Link</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={24} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Customer</label>
            <p className="font-semibold">{customer.name}</p>
            <p className="text-sm text-gray-500">{customer.phone}</p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Amount (₦)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full p-3 border rounded-lg"
              placeholder="Enter amount"
            />
          </div>

          {!paymentLink ? (
            <button
              onClick={generatePaymentLink}
              disabled={loading || !amount}
              className="w-full bg-green-600 text-gray-900 py-3 rounded-lg font-medium hover:bg-green-700 disabled:bg-gray-300"
            >
              {loading ? 'Generating...' : '🔗 Generate Payment Link'}
            </button>
          ) : (
            <div className="space-y-3">
              <div className="bg-green-50 border border-green-200 p-3 rounded-lg">
                <p className="text-sm font-medium text-green-800 mb-2">
                   Payment link generated!
                </p>
                <p className="text-xs text-green-700 break-all">
                  {paymentLink}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => copyToClipboard(paymentLink)}
                  className="bg-blue-600 text-gray-900 py-2 px-4 rounded-lg text-sm hover:bg-blue-700"
                >
                  📋 Copy Link
                </button>
                <button
                  onClick={sendViaWhatsApp}
                  className="bg-green-600 text-gray-900 py-2 px-4 rounded-lg text-sm hover:bg-green-700"
                >
                  <Phone size={14} className="inline mr-1" />WhatsApp
                </button>
              </div>

              <button
                onClick={sendViaInstagram}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-gray-900 py-2 px-4 rounded-lg text-sm hover:opacity-90"
              >
                📷 Instagram DM
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ===== SEND OPTIONS MODAL =====
const SendOptionsModal = ({
  onClose,
  onSendWhatsApp,
  onSendWhatsAppBusiness,
  onSendInstagram,
  onSendTikTok,
  settings = {},
  title = '📤 Send Catalog',
}) => {
  const hasWhatsApp = !!settings.whatsappNumber;
  const hasWhatsAppBusiness = !!settings.whatsappBusinessNumber;
  const hasInstagram = !!settings.instagramHandle;
  const hasTikTok = !!settings.tiktokHandle;
  const hasAny = hasWhatsApp || hasWhatsAppBusiness || hasInstagram || hasTikTok;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 max-w-md w-full">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
        </div>
        {!hasAny && (
          <p className="text-red-500 text-sm mb-4">No contact platforms set up. Add WhatsApp, Instagram or TikTok in Settings first.</p>
        )}
        <div className="space-y-3">
          {hasWhatsApp && (
            <button onClick={onSendWhatsApp}
              className="w-full bg-green-500 text-white p-4 rounded-lg font-medium hover:bg-green-600 flex items-center justify-center gap-3">
              <img src={whatsappIcon} className="inline w-5 h-5 mr-2" />Send via WhatsApp
            </button>
          )}
          {hasWhatsAppBusiness && (
            <button onClick={onSendWhatsAppBusiness}
              className="w-full bg-green-700 text-white p-4 rounded-lg font-medium hover:bg-green-800 flex items-center justify-center gap-3">
              <img src={whatsappIcon} className="inline w-5 h-5 mr-2" />Send via WhatsApp Business
            </button>
          )}
          {hasInstagram && (
            <button onClick={onSendInstagram}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-500 text-white p-4 rounded-lg font-medium hover:opacity-90 flex items-center justify-center gap-3">
              <img src={instagramIcon} className="inline w-5 h-5 mr-2" />Send via Instagram
            </button>
          )}
          {hasTikTok && (
            <button onClick={onSendTikTok}
              className="w-full bg-gray-200 text-gray-800 p-4 rounded-lg font-medium hover:bg-gray-300 flex items-center justify-center gap-3">
              <img src={tiktokIcon} className="inline w-5 h-5 mr-2" />Send via TikTok
            </button>
          )}
        </div>
        <button onClick={onClose} className="w-full mt-4 border-2 border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50">Cancel</button>
      </div>
    </div>
  );
};

// ===== CUSTOMER INPUT MODAL =====
const CustomerInputModal = ({ onClose, onSubmit, platform }) => {
  const [formData, setFormData] = useState({
    name: '',
    whatsappNumber: '',
    instagramHandle: '',
    tiktokHandle: '',
    preferredPlatform: platform || 'whatsapp',
  });

   const handleSubmit = (e) => {
    e.preventDefault();
    const p = formData.preferredPlatform || platform;
    if ((p === 'whatsapp' || p === 'whatsapp_business') && !formData.whatsappNumber) {
      alert('⚠️ You selected WhatsApp but no WhatsApp number was entered. Please add a WhatsApp number or change the preferred platform.');
      return;
    } else if (p === 'instagram' && !formData.instagramHandle) {
      alert('⚠️ You selected Instagram but no Instagram handle was entered. Please add an Instagram handle or change the preferred platform.');
      return;
    } else if (p === 'tiktok' && !formData.tiktokHandle) {
      alert('⚠️ You selected TikTok but no TikTok handle was entered. Please add a TikTok handle or change the preferred platform.');
      return;
    }
    onSubmit(formData);
  };

  const getPlatformName = () => {
    const names = {
      whatsapp: 'WhatsApp',
      whatsapp_business: 'WhatsApp Business',
      instagram: 'Instagram',
      tiktok: 'TikTok',
    };
    return names[platform] || platform;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 max-w-md w-full">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">
            Customer Info - {getPlatformName()}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Customer Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className="w-full p-3 border rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              WhatsApp Number{' '}
              {(platform === 'whatsapp' || platform === 'whatsapp_business') &&
                '*'}
            </label>
            <input
              type="text"
              value={formData.whatsappNumber}
              onChange={(e) =>
                setFormData({ ...formData, whatsappNumber: e.target.value })
              }
              className="w-full p-3 border rounded-lg"
              placeholder="234XXXXXXXXXX"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              Instagram Handle {platform === 'instagram' && '*'}
            </label>
            <input
              type="text"
              value={formData.instagramHandle}
              onChange={(e) =>
                setFormData({ ...formData, instagramHandle: e.target.value })
              }
              className="w-full p-3 border rounded-lg"
              placeholder="@username"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              TikTok Handle {platform === 'tiktok' && '*'}
            </label>
            <input
              type="text"
              value={formData.tiktokHandle}
              onChange={(e) =>
                setFormData({ ...formData, tiktokHandle: e.target.value })
              }
              className="w-full p-3 border rounded-lg"
              placeholder="@username"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Preferred Platform *</label>
            <select
              value={formData.preferredPlatform}
              onChange={(e) => setFormData({ ...formData, preferredPlatform: e.target.value })}
              className="w-full p-3 border rounded-lg"
            >
              <option value="whatsapp"><Phone size={14} className="inline mr-1" />WhatsApp</option>
              <option value="instagram">📷 Instagram</option>
              <option value="tiktok"><img src={tiktokIcon} className="inline w-4 h-4 mr-1" />TikTok</option>
            </select>
          </div>
          <div className="flex gap-2 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border-2 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-3 bg-teal-400 text-gray-900 rounded-lg font-medium"
            >
              Send Catalog
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ===== NOTIFY CUSTOMER MODAL =====
const NotifyCustomerModal = ({ order, settings, onClose }) => {
  const statusMessages = {
    dispatched: `Hi ${order.customerName}! Your order ${order.id} has been dispatched and is on its way to you.`,
    delivered: `Hi ${order.customerName}! Your order ${order.id} has been delivered. Thank you for shopping with us!`,
    cancelled: `Hi ${order.customerName}! Unfortunately your order ${order.id} has been cancelled. Please contact us for more information.`,
  };
  const message = statusMessages[order.newStatus] || '';

  const sendEmail = async () => {
    if (!order.customerEmail) return alert('No email address for this customer.');
    if (EMAILJS_PUBLIC_KEY && EMAILJS_PUBLIC_KEY !== 'YOUR_PUBLIC_KEY_HERE') {
      try {
        const trackingUrl = `${window.location.origin}/track-order?id=${order.id}&phone=${encodeURIComponent(order.customerPhone || '')}`;
        await window.emailjs.send(
          EMAILJS_SERVICE_ID,
          'customer_order_update',
          {
            order_id: order.id,
            customer_name: order.customerName,
            subject_line: 'has been ' + order.newStatus,
            main_message: statusMessages[order.newStatus] || '',
            items_section: '',
            total_section: '',
            tracking_url: trackingUrl,
            to_email: order.customerEmail,
          },
          EMAILJS_PUBLIC_KEY
        );
        alert('Email sent!');
        onClose();
      } catch (e) {
        alert('Email failed. Check EmailJS setup.');
        console.error(e);
      }
    } else {
      const subject = `Your order ${order.id} update`;
      window.open(`mailto:${order.customerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`, '_blank');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 max-w-md w-full">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold">Notify Customer</h2>
          <button onClick={onClose}><X size={24} /></button>
        </div>
        <p className="text-sm text-gray-600 mb-4">
          Order <strong>{order.id}</strong> marked as <strong className="capitalize">{order.newStatus}</strong>.
          Notify <strong>{order.customerName}</strong>?
        </p>
        <div className="bg-gray-50 rounded-lg p-3 mb-4 text-sm text-gray-700 whitespace-pre-wrap">{message}</div>
        <div className="space-y-2">
          {order.customerEmail && (
            <button onClick={sendEmail}
              className="w-full flex items-center gap-3 p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
              <Mail size={18} /> Send Email Automatically
            </button>
          )}
          {order.customerPhone && (
            <button onClick={() => {
              window.open(`https://wa.me/${order.customerPhone.replace(/\D/g,'')}?text=${encodeURIComponent(message)}`, '_blank');
              onClose();
            }}
              className="w-full flex items-center gap-3 p-3 bg-green-500 text-white rounded-lg hover:bg-green-600 font-medium">
              <img src={whatsappIcon} className="w-5 h-5" /> Send via WhatsApp
            </button>
          )}
          {order.customerInstagram && (
            <button onClick={() => {
              window.open(`https://instagram.com/${order.customerInstagram.replace('@','')}`, '_blank');
              onClose();
            }}
              className="w-full flex items-center gap-3 p-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium">
              <img src={instagramIcon} className="w-5 h-5" /> Open Instagram DM
            </button>
          )}
          {order.customerTiktok && (
            <button onClick={() => {
              window.open(`https://tiktok.com/@${order.customerTiktok.replace('@','')}`, '_blank');
              onClose();
            }}
              className="w-full flex items-center gap-3 p-3 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 font-medium">
              <img src={tiktokIcon} className="w-5 h-5" /> Open TikTok DM
            </button>
          )}
          <button onClick={onClose} className="w-full p-3 border rounded-lg text-gray-600 hover:bg-gray-50">
            Skip — notify later
          </button>
        </div>
      </div>
    </div>
  );
};

// ===== ORDERS VIEW COMPONENT =====
const OrdersView = ({ orders, setOrders, user, settings, products }) => {
  const [activeTab, setActiveTab] = useState('storefront');
  const [statusFilter, setStatusFilter] = useState('all');
  const [notifyOrder, setNotifyOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const storefrontOrders = orders.filter(o => o.source === 'storefront');
  const socialOrders = orders.filter(o => o.source === 'social');
  const filtered = (list) => statusFilter === 'all' ? list : list.filter(o => o.status === statusFilter);

  const statusColors = {
    confirmed: 'bg-blue-100 text-blue-800',
    dispatched: 'bg-yellow-100 text-yellow-800',
    delivered: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
  };
  const nextStatus = { confirmed: 'dispatched', dispatched: 'delivered' };

  const updateOrderStatus = async (order, newStatus) => {
    setUpdatingId(order.id);
    const updatedOrder = { ...order, status: newStatus, [`${newStatus}At`]: new Date().toISOString() };
    setOrders(prev => prev.map(o => o.id === order.id ? updatedOrder : o));
    if (user?.authId) {
      await supabase.from('orders').upsert([{ id: order.id, user_id: user.authId, data: updatedOrder }], { onConflict: 'id' });
    }
    setUpdatingId(null);
    setNotifyOrder({ ...updatedOrder, newStatus });
  };

  const OrderCard = ({ order }) => (
    <div className="bg-white rounded-xl shadow-sm p-5 space-y-3">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <p className="font-bold text-base">{order.customerName}</p>
          <p className="text-xs text-gray-500">{order.id} · {new Date(order.orderDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${statusColors[order.status] || 'bg-gray-100 text-gray-700'}`}>
          {order.status}
        </span>
      </div>
      <div className="text-sm text-gray-600 space-y-1">
        {order.customerPhone && <p className="flex items-center gap-1"><img src={whatsappIcon} className="w-4 h-4" />{order.customerPhone}</p>}
        {order.customerEmail && <p className="flex items-center gap-1"><Mail size={14} />{order.customerEmail}</p>}
        {order.customerInstagram && <p className="flex items-center gap-1"><img src={instagramIcon} className="w-4 h-4" />{order.customerInstagram}</p>}
        {order.customerTiktok && <p className="flex items-center gap-1"><img src={tiktokIcon} className="w-4 h-4" />{order.customerTiktok}</p>}
        {order.deliveryAddress && <p className="flex items-center gap-1"><MapPin size={14} />{order.deliveryAddress}{order.zone ? ` · ${order.zone}` : ''}</p>}
      </div>
      <div className="space-y-1">
        {order.items?.map((item, i) => (
          <div key={i} className="flex items-center gap-2 text-sm">
            {item.image && <img src={item.image} className="w-8 h-8 object-cover rounded" />}
            <span className="flex-1 truncate">{item.name}{item.selectedVariant ? ` (${item.selectedVariant})` : ''}</span>
            <span className="text-gray-500">×{item.quantity}</span>
            <span className="font-medium">₦{(item.price * item.quantity).toLocaleString()}</span>
          </div>
        ))}
      </div>
      <div className="flex justify-between items-center pt-2 border-t">
        <div>
          <p className="font-bold text-green-600">₦{order.total?.toLocaleString()}</p>
          {order.deliveryFee > 0 && <p className="text-xs text-gray-500">incl. ₦{order.deliveryFee?.toLocaleString()} delivery</p>}
        </div>
        <div className="flex gap-2">
          {nextStatus[order.status] && (
            <button
              disabled={updatingId === order.id}
              onClick={() => updateOrderStatus(order, nextStatus[order.status])}
              className="px-3 py-2 bg-black text-white rounded-lg text-sm font-medium hover:bg-gray-800 disabled:opacity-50 capitalize"
            >
              Mark {nextStatus[order.status]}
            </button>
          )}
          {order.status !== 'cancelled' && order.status !== 'delivered' && (
            <button
              onClick={() => updateOrderStatus(order, 'cancelled')}
              className="px-3 py-2 bg-red-100 text-red-700 rounded-lg text-sm hover:bg-red-200"
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const displayList = activeTab === 'storefront' ? filtered(storefrontOrders) : filtered(socialOrders);

  return (
    <div className="space-y-4">
      {notifyOrder && (
        <NotifyCustomerModal order={notifyOrder} settings={settings} onClose={() => setNotifyOrder(null)} />
      )}
      <div className="bg-white rounded-xl shadow-md p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-2">
          <button onClick={() => setActiveTab('storefront')}
            className={`px-4 py-2 rounded-lg font-medium text-sm ${activeTab === 'storefront' ? 'bg-black text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
            Storefront ({storefrontOrders.length})
          </button>
          <button onClick={() => setActiveTab('social')}
            className={`px-4 py-2 rounded-lg font-medium text-sm ${activeTab === 'social' ? 'bg-black text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
            Social ({socialOrders.length})
          </button>
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="p-2 border rounded-lg text-sm">
          <option value="all">All Statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="dispatched">Dispatched</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>
      {displayList.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-12 text-center text-gray-400">
          <ShoppingBag size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No {statusFilter !== 'all' ? statusFilter + ' ' : ''}{activeTab} orders yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayList.map(order => <OrderCard key={order.id} order={order} />)}
        </div>
      )}
    </div>
  );
};

const FaqItem = ({ question, answer }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b pb-3 last:border-0">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center justify-between text-left py-1">
        <span className="text-sm font-semibold text-gray-800">{question}</span>
        {open ? <ChevronUp size={16} className="text-gray-400 flex-shrink-0" /> : <ChevronDown size={16} className="text-gray-400 flex-shrink-0" />}
      </button>
      {open && <p className="text-sm text-gray-600 mt-2 whitespace-pre-line">{answer}</p>}
    </div>
  );
};

const StorefrontFooter = ({ settings, deliveryZones }) => {
  const [open, setOpen] = useState({});
  const toggle = (key) => setOpen(prev => ({ ...prev, [key]: !prev[key] }));
  const Section = ({ id, icon, title, children }) => (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <button onClick={() => toggle(id)} className="w-full flex items-center justify-between p-5 text-left">
        <h2 className="text-base font-bold flex items-center gap-2">{icon}{title}</h2>
        {open[id] ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>
      {open[id] && <div className="px-5 pb-5">{children}</div>}
    </div>
  );
  return (
    <div className="max-w-7xl mx-auto px-4 pb-12 space-y-3 mt-8">
      {settings?.aboutUs && <Section id="about" icon={<Info size={18} />} title="About Us"><p className="text-gray-600 whitespace-pre-line text-sm">{settings.aboutUs}</p></Section>}
      {(settings?.shippingPolicy || deliveryZones?.length > 0) && (
        <Section id="shipping" icon={<Truck size={18} />} title="Shipping Policy">
          {settings?.shippingPolicy && (
            <p className="text-gray-600 whitespace-pre-line text-sm mb-4">{settings.shippingPolicy}</p>
          )}
          {deliveryZones?.length > 0 && (
            <>
              {settings?.shippingPolicy && (
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Delivery Rates</p>
              )}
              <div className="space-y-0">
                {deliveryZones.map((zone, i) => (
                  <div key={i} className="flex justify-between text-sm py-2 border-b last:border-0">
                    <span className="text-gray-700">{zone.name}</span>
                    <span className="font-semibold">₦{Number(zone.fee).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Section>
      )}
      {settings?.returnPolicy && <Section id="returns" icon={<RefreshCw size={18} />} title="Return Policy"><p className="text-gray-600 whitespace-pre-line text-sm">{settings.returnPolicy}</p></Section>}
      {(settings?.bankAccountNumber || settings?.bankName) && (
        <Section id="payment" icon={<CreditCard size={18} />} title="Payment Details">
          <div className="space-y-2 text-sm">
            {settings.bankName && <p><span className="text-gray-500">Bank: </span><strong>{settings.bankName}</strong></p>}
            {settings.bankAccountName && <p><span className="text-gray-500">Account Name: </span><strong>{settings.bankAccountName}</strong></p>}
            {settings.bankAccountNumber && <p><span className="text-gray-500">Account Number: </span><strong>{settings.bankAccountNumber}</strong></p>}
          </div>
        </Section>
      )}
      {(settings?.whatsappNumber || settings?.instagramHandle || settings?.tiktokHandle || settings?.sellerEmail) && (
        <Section id="contact" icon={<Phone size={18} />} title="Contact Us">
          <div className="flex flex-wrap gap-3">
            {settings.whatsappNumber && (
              <a href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g,'')}`} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600">
                <img src={whatsappIcon} className="w-5 h-5" /> WhatsApp
              </a>
            )}
            {settings.instagramHandle && (
              <a href={`https://instagram.com/${settings.instagramHandle.replace('@','')}`} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl font-semibold hover:opacity-90">
                <img src={instagramIcon} className="w-5 h-5" /> Instagram
              </a>
            )}
            {settings.tiktokHandle && (
              <a href={`https://tiktok.com/@${settings.tiktokHandle.replace('@','')}`} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 bg-gray-200 text-gray-800 rounded-xl font-semibold hover:bg-gray-300">
                <img src={tiktokIcon} className="w-5 h-5" /> TikTok
              </a>
            )}
            {settings.sellerEmail && (
              <a href={`mailto:${settings.sellerEmail}`}
                className="inline-flex items-center gap-2 px-5 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700">
                <Mail size={18} /> Email
              </a>
            )}
          </div>
        </Section>
      )}
      {settings?.faq?.length > 0 && (
        <Section id="faq" icon={<HelpCircle size={18} />} title="FAQ">
          <div className="space-y-3">
            {settings.faq.map((item, idx) => (
              item.question && item.answer ? (
                <FaqItem key={idx} question={item.question} answer={item.answer} />
              ) : null
            ))}
          </div>
        </Section>
      )}
      <div className="text-center py-2">
        <a href="/#/track-order" className="text-sm text-gray-500 underline hover:text-gray-700">Track your order</a>
      </div>
    </div>
  );
};

// ===== STOREFRONT: PUBLIC PRODUCT GRID =====
const StorefrontHome = ({ products, collections = [], onAddToCart, cart, settings = {}, deliveryZones = [] }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCollection, setActiveCollection] = useState('all');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickAddProduct, setQuickAddProduct] = useState(null);
  const [quickAddQty, setQuickAddQty] = useState(1);
  const [quickAddVariant, setQuickAddVariant] = useState('');
  const navigate = useNavigate();

  const brandColor = settings?.brandColor || '#14b8a6';

  // Collections that actually have products assigned
  const visibleCollections = collections.filter(c =>
    c.name && c.productIds && c.productIds.length > 0
  );

  // Filter by active collection, then by search
  const collectionFiltered = activeCollection === 'all'
    ? products
    : products.filter(p => {
        const col = collections.find(c => c.id === activeCollection);
        return col?.productIds?.includes(p.id) || col?.productIds?.includes(String(p.id));
      });

  const filteredProducts = collectionFiltered.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Header */}
      <div className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex justify-between items-center gap-3">

            {/* Left: hamburger (mobile only) + logo + store name */}
            <div className="flex items-center gap-3 min-w-0">
              {visibleCollections.length > 0 && (
                <button
                  onClick={() => setSidebarOpen(o => !o)}
                  className="md:hidden p-2 rounded-lg hover:bg-gray-100 flex-shrink-0"
                  aria-label="Toggle collections"
                >
                  <Menu size={22} />
                </button>
              )}
              {/* Only show store name in header when there is no banner (banner already shows it) */}
              {!settings?.bannerUrl && (
                <h1
                  className="text-xl font-bold flex items-center gap-2 truncate"
                  style={{ color: brandColor }}
                >
                  {settings?.logoUrl && (
                    <img src={settings.logoUrl} alt="Logo" className="h-8 w-8 object-contain rounded flex-shrink-0" />
                  )}
                  <span className="truncate">{settings?.storeName || 'Shop'}</span>
                </h1>
              )}
              {/* When banner is showing, just show the logo as a small anchor */}
              {settings?.bannerUrl && settings?.logoUrl && (
                <img src={settings.logoUrl} alt="Logo" className="h-8 w-8 object-contain rounded flex-shrink-0" />
              )}
            </div>

            {/* Right: search + track + cart */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="px-3 py-2 border rounded-lg text-sm w-28 sm:w-44 focus:outline-none focus:ring-2"
                style={{ '--tw-ring-color': brandColor }}
              />
              <a
                href="/#/track-order"
                className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50 hidden sm:block whitespace-nowrap"
              >
                Track Order
              </a>
              <button
                onClick={() => navigate('/cart')}
                className="relative px-3 py-2 bg-black text-white rounded-lg font-medium flex items-center gap-2 text-sm whitespace-nowrap"
              >
                <ShoppingCartIcon size={16} />
                <span>Cart</span>
                {cart.length > 0 && (
                  <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                    {cart.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {settings?.tagline && !settings?.bannerUrl && (
            <p className="text-xs text-gray-500 mt-1">{settings.tagline}</p>
          )}
        </div>
      </div>

      {/* Banner — shown below sticky header */}
      {settings?.bannerUrl && (
        <div className="w-full h-52 md:h-72 overflow-hidden relative">
          <img
            src={settings.bannerUrl}
            alt="Shop banner"
            className="w-full h-full object-cover"
          />
          {settings?.bannerOverlay !== false && (
            <>
              <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/50" />
              <div className="absolute bottom-0 left-0 right-0 px-6 py-5">
                <div className="max-w-7xl mx-auto">
                  <h2 className="text-white text-2xl md:text-3xl font-bold drop-shadow flex items-center gap-2">
                    {settings?.logoUrl && (
                      <img src={settings.logoUrl} alt="Logo" className="h-9 w-9 object-contain rounded" />
                    )}
                    {settings?.storeName}
                  </h2>
                  {settings?.tagline && (
                    <p className="text-white/80 text-sm mt-1 drop-shadow">{settings.tagline}</p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Body: sidebar + grid */}
      <div className="max-w-7xl mx-auto px-4 py-6 flex gap-6">

        {/* Sidebar */}
        {visibleCollections.length > 0 && (
          <>
            {/* Mobile backdrop */}
            {sidebarOpen && (
              <div
                className="fixed inset-0 bg-black bg-opacity-40 z-30 md:hidden"
                onClick={() => setSidebarOpen(false)}
              />
            )}

            {/* Sidebar panel */}
            <aside
              className={`
                fixed top-0 left-0 h-full w-64 bg-white shadow-xl z-40 pt-16 px-4 pb-6 overflow-y-auto
                transition-transform duration-300 ease-in-out
                md:static md:h-auto md:w-52 md:flex-shrink-0 md:shadow-none md:z-auto
                md:pt-0 md:px-0 md:pb-0 md:translate-x-0 md:bg-transparent md:transition-none
                ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
              `}
            >
              {/* Mobile close button */}
              <button
                onClick={() => setSidebarOpen(false)}
                className="absolute top-4 right-4 p-1 rounded-full hover:bg-gray-100 md:hidden"
              >
                <X size={20} />
              </button>

              <div className="bg-white rounded-xl shadow-sm p-4 md:sticky md:top-20">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
                  Collections
                </p>
                <ul className="space-y-1">
                  {/* All Products */}
                  <li>
                    <button
                      onClick={() => { setActiveCollection('all'); setSidebarOpen(false); }}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition flex items-center justify-between"
                      style={activeCollection === 'all'
                        ? { backgroundColor: brandColor, color: '#fff' }
                        : { color: '#374151' }
                      }
                    >
                      <span>All Products</span>
                      <span className="text-xs opacity-70">{products.length}</span>
                    </button>
                  </li>

                  {/* Each collection */}
                  {visibleCollections.map(col => {
                    const isActive = activeCollection === col.id;
                    return (
                      <li key={col.id}>
                        <button
                          onClick={() => { setActiveCollection(col.id); setSidebarOpen(false); }}
                          className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition flex items-center justify-between"
                          style={isActive
                            ? { backgroundColor: brandColor, color: '#fff' }
                            : { color: '#374151' }
                          }
                        >
                          <span className="truncate">{col.name}</span>
                          <span className="text-xs opacity-70 ml-1 flex-shrink-0">{col.productIds?.length || 0}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </aside>
          </>
        )}

        {/* Product grid */}
        <div className="flex-1 min-w-0">

          {/* Active collection heading */}
          {activeCollection !== 'all' && (
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold">
                {collections.find(c => c.id === activeCollection)?.name}
              </h2>
              <button
                onClick={() => setActiveCollection('all')}
                className="text-xs text-gray-400 underline hover:text-gray-600"
              >
                View all
              </button>
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              {searchTerm
                ? `No products match "${searchTerm}"`
                : 'No products in this collection yet'}
            </div>
          ) : (
            <div className={`grid gap-4 ${
              visibleCollections.length > 0
                ? 'grid-cols-2 lg:grid-cols-3'
                : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
            }`}>
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white rounded-xl shadow-sm hover:shadow-md transition cursor-pointer group"
                  onClick={(e) => {
                    if (e.target.closest('button')) return;
                    const hashPath = window.location.hash.replace('#', '');
                    const parts = hashPath.split('/');
                    const shopIdx = parts.indexOf('shop');
                    const slug = shopIdx !== -1 ? parts[shopIdx + 1] : '';
                    window.open(`${window.location.origin}/#/shop/${slug}/product/${product.id}`, '_blank');
                  }}
                >
                  <div className="aspect-square bg-gray-100 rounded-t-xl overflow-hidden">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300 text-sm">
                        No Image
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-semibold text-sm mb-1 truncate">{product.name}</h3>
                    <p className="text-lg font-bold mb-2" style={{ color: brandColor }}>
                      ₦{product.price?.toLocaleString()}
                    </p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setQuickAddProduct(product);
                        setQuickAddQty(1);
                        setQuickAddVariant('');
                      }}
                      className="w-full py-2 bg-black text-white rounded-lg hover:bg-gray-800 font-medium text-sm"
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Add Popup */}
      {quickAddProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">{quickAddProduct.name}</h2>
              <button onClick={() => setQuickAddProduct(null)}><X size={22} /></button>
            </div>
            {quickAddProduct.images?.[0] && (
              <img src={quickAddProduct.images[0]} alt={quickAddProduct.name} className="w-full h-40 object-cover rounded-lg mb-4" />
            )}
            <p className="text-2xl font-bold text-gray-900 mb-4">₦{quickAddProduct.price?.toLocaleString()}</p>
            {quickAddProduct.variants?.length > 0 && (
              <div className="mb-4">
                <label className="block text-sm font-semibold mb-1">Select Variant</label>
                <select
                  value={quickAddVariant}
                  onChange={(e) => setQuickAddVariant(e.target.value)}
                  className="w-full p-3 border rounded-lg"
                >
                  <option value="">Choose...</option>
                  {quickAddProduct.variants.map((v, i) => (
                    <option key={i} value={v.combination} disabled={v.quantity === 0}>
                      {v.combination} {v.quantity === 0 ? '(Out of stock)' : `(${v.quantity} left)`}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="mb-4">
              <label className="block text-sm font-semibold mb-2">Quantity</label>
              <div className="flex items-center gap-3">
                <button onClick={() => setQuickAddQty(q => Math.max(1, q - 1))} className="w-10 h-10 rounded-full border text-xl font-bold hover:bg-gray-100">−</button>
                <span className="text-xl font-semibold w-8 text-center">{quickAddQty}</span>
                <button onClick={() => setQuickAddQty(q => q + 1)} className="w-10 h-10 rounded-full border text-xl font-bold hover:bg-gray-100">+</button>
              </div>
            </div>
            <p className="font-bold text-gray-700 mb-4">Total: ₦{(quickAddProduct.price * quickAddQty).toLocaleString()}</p>
            <button
              onClick={() => {
                if (quickAddProduct.variants?.length > 0 && !quickAddVariant) { alert('Please select a variant'); return; }
                onAddToCart({ ...quickAddProduct, quantity: quickAddQty, selectedVariant: quickAddVariant });
                setQuickAddProduct(null);
              }}
              className="w-full py-3 bg-black text-white rounded-lg font-bold hover:bg-gray-800"
            >
              Add to Cart
            </button>
          </div>
        </div>
      )}

      <StorefrontFooter settings={settings} deliveryZones={deliveryZones} />
    </div>
  );
};

// ===== STOREFRONT: PRODUCT DETAIL =====
const ProductDetail = ({ products: propProducts, onAddToCart, settings: propSettings }) => {
  const { id, storeName } = useParams();
  const navigate = useNavigate();
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState('');
  const [localProducts, setLocalProducts] = useState([]);
  const [localSettings, setLocalSettings] = useState(null);
  const [loading, setLoading] = useState(false);

  // If opened directly in a new tab, products prop will be empty — load them
  useEffect(() => {
    if (propProducts && propProducts.length > 0) return;
    if (!storeName) return;
    setLoading(true);
    const load = async () => {
      const { data: allUsers } = await supabase.from('app_user').select('user_id, data');
      const storeUser = allUsers?.find(u => u.data?.store_name === storeName);
      if (!storeUser) { setLoading(false); return; }
      const userId = storeUser.user_id;
      const { data: prodsData } = await supabase.from('products').select('data').eq('user_id', userId);
      if (prodsData) setLocalProducts(prodsData.map(r => r.data));
      const { data: settingsRow } = await supabase.from('settings').select('data').eq('user_id', userId).single();
      if (settingsRow?.data) setLocalSettings(settingsRow.data);
      setLoading(false);
    };
    load();
  }, [storeName]);

  const products = (propProducts && propProducts.length > 0) ? propProducts : localProducts;
  const settings = propSettings || localSettings;
  const product = products.find((p) => String(p.id) === String(id));

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-gray-400 text-lg">Loading...</div>
    </div>
  );

  if (!product) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <p className="text-gray-500 text-lg mb-4">Product not found</p>
        <button onClick={() => navigate(-1)} className="text-teal-600 underline">Go back</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 flex items-center gap-1 text-teal-600 hover:text-teal-700 font-medium"
        >
          <ChevronLeft size={16} /> Back to {settings?.storeName || 'Shop'}
        </button>
        <div className="bg-white rounded-xl shadow-lg p-6 md:p-8">
          <div className="grid md:grid-cols-2 gap-8">
            {/* Images + Video */}
            <div>
              {product.images?.length > 0 ? (
                <>
                  <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden mb-3">
                    <img src={product.images[selectedImage]} alt={product.name} className="w-full h-full object-cover" />
                  </div>
                  {product.images.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto">
                      {product.images.map((img, idx) => (
                        <div key={idx} onClick={() => setSelectedImage(idx)}
                          className={`w-16 h-16 flex-shrink-0 rounded border-2 cursor-pointer overflow-hidden ${selectedImage === idx ? 'border-teal-500' : 'border-gray-200'}`}>
                          <img src={img} alt="" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">No Image</div>
              )}
              {product.videoUrl && (
                <div className="mt-4">
                  <p className="text-sm font-semibold text-gray-600 mb-1">Product Video</p>
                  <video src={product.videoUrl} controls className="w-full rounded-lg" />
                </div>
              )}
            </div>

            {/* Details */}
            <div className="space-y-4">
              <h1 className="text-3xl font-bold">{product.name}</h1>
              <p className="text-4xl font-bold text-teal-600">₦{product.price?.toLocaleString()}</p>
              {product.description && <p className="text-gray-600">{product.description}</p>}

              {product.variants && product.variants.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold mb-1">Select Variant</label>
                  <select
                    value={selectedVariant}
                    onChange={(e) => setSelectedVariant(e.target.value)}
                    className="w-full p-3 border rounded-lg"
                  >
                    <option value="">Choose...</option>
                    {product.variants.map((v, i) => (
                      <option key={i} value={v.combination} disabled={v.quantity === 0}>
                        {v.combination} {v.quantity === 0 ? '(Out of stock)' : `(${v.quantity} left)`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold mb-1">Quantity</label>
                <div className="flex items-center gap-3">
                  <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-10 h-10 rounded-full border text-xl font-bold hover:bg-gray-100">−</button>
                  <span className="text-xl font-semibold w-8 text-center">{quantity}</span>
                  <button onClick={() => setQuantity(q => q + 1)} className="w-10 h-10 rounded-full border text-xl font-bold hover:bg-gray-100">+</button>
                </div>
              </div>

              <div className="pt-2 border-t">
                <p className="text-lg font-bold text-gray-700 mb-3">Total: ₦{(product.price * quantity).toLocaleString()}</p>
                <button
                  onClick={() => {
                    if (product.variants?.length > 0 && !selectedVariant) { alert('Please select a variant'); return; }
                    onAddToCart({ ...product, quantity, selectedVariant });
                    navigate('/cart');
                  }}
                  className="w-full px-6 py-4 bg-black text-white rounded-lg font-bold text-lg hover:bg-gray-800"
                >
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ===== STOREFRONT: SHOPPING CART =====
const ShoppingCart = ({ cart, onUpdateCart, onRemoveFromCart, onCheckout }) => {
  const navigate = useNavigate();
  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8 flex items-center gap-2"><ShoppingCartIcon size={28} /> Shopping Cart</h1>

        {cart.length === 0 ? (
          <div className="bg-white rounded-lg p-12 text-center">
            <p className="text-gray-500 mb-4">Your cart is empty</p>
            <button
              onClick={() => navigate('/shop')}
              className="px-6 py-2 bg-black text-white rounded-lg"
            >
              Continue Shopping
            </button>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-lg shadow divide-y">
              {cart.map((item) => (
                <div key={item.id} className="p-6 flex gap-4">
                  <img
                    src={item.images?.[0]}
                    alt={item.name}
                    className="w-24 h-24 object-cover rounded"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold">{item.name}</h3>
                    <p className="text-gray-600">
                      ₦{item.price?.toLocaleString()}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() =>
                          onUpdateCart(item.id, Math.max(1, item.quantity - 1))
                        }
                        className="px-3 py-1 border rounded"
                      >
                        -
                      </button>
                      <span className="px-4">{item.quantity}</span>
                      <button
                        onClick={() => onUpdateCart(item.id, item.quantity + 1)}
                        className="px-3 py-1 border rounded"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">
                      ₦{(item.price * item.quantity).toLocaleString()}
                    </p>
                    <button
                      onClick={() => onRemoveFromCart(item.id)}
                      className="text-red-600 text-sm mt-2"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 bg-white rounded-lg shadow p-6">
              <div className="flex justify-between text-xl font-bold mb-4">
                <span>Subtotal:</span>
                <span>₦{subtotal.toLocaleString()}</span>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Delivery fee calculated at checkout
              </p>
              <button
                onClick={() => navigate('/checkout')}
                className="w-full px-6 py-4 bg-black text-white rounded-lg font-bold text-lg hover:bg-gray-800"
              >
                Proceed to Checkout
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ===== STOREFRONT: CHECKOUT =====
const Checkout = ({ cart, deliveryZones, onPlaceOrder }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    zone: '',
  });

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const selectedZone = deliveryZones.find((z) => z.name === formData.zone);
  const deliveryFee = selectedZone?.fee || 0;
  const total = subtotal + deliveryFee;

  const handleSubmit = (e) => {
    e.preventDefault();
    onPlaceOrder({
      ...formData,
      items: cart,
      subtotal,
      deliveryFee,
      total,
      orderDate: new Date().toISOString(),
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">Checkout</h1>

        <form onSubmit={handleSubmit}>
          <div className="grid md:grid-cols-2 gap-8">
            {/* Form */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold mb-4">Delivery Information</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full p-3 border rounded-lg"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="w-full p-3 border rounded-lg"
                    placeholder="234XXXXXXXXXX"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full p-3 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Delivery Address *
                  </label>
                  <textarea
                    value={formData.address}
                    onChange={(e) =>
                      setFormData({ ...formData, address: e.target.value })
                    }
                    className="w-full p-3 border rounded-lg"
                    rows="3"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Delivery Zone *
                  </label>
                  <select
                    value={formData.zone}
                    onChange={(e) =>
                      setFormData({ ...formData, zone: e.target.value })
                    }
                    className="w-full p-3 border rounded-lg"
                    required
                  >
                    <option value="">Select zone...</option>
                    {deliveryZones.map((zone) => (
                      <option key={zone.name} value={zone.name}>
                        {zone.name} - ₦{zone.fee.toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div>
              <div className="bg-white rounded-lg shadow p-6 mb-4">
                <h2 className="text-xl font-bold mb-4">Order Summary</h2>

                <div className="space-y-3 mb-4">
                  {cart.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>
                        {item.name} × {item.quantity}
                      </span>
                      <span>
                        ₦{(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>₦{subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delivery:</span>
                    <span>₦{deliveryFee.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xl font-bold pt-2 border-t">
                    <span>Total:</span>
                    <span>₦{total.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full px-6 py-4 bg-black text-white rounded-lg font-bold text-lg hover:bg-gray-800"
              >
                Place Order
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

// ===== LOGIN PAGE =====
const LoginPage = ({ onLogin }) => {
  const [step, setStep] = useState('signin');
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    storeName: '',
    phone: '',
    instagram: '',
  });

  const handleSignIn = async (e) => {
    e.preventDefault();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: formData.email,
      password: formData.password,
    });
    if (error) {
      alert('Login failed: ' + error.message);
      return;
    }
    // Load user profile from app_user table
    const { data: userData } = await supabase
      .from('app_user')
      .select('data')
      .eq('user_id', data.user.id)
      .single();
    if (userData) {
      onLogin({ ...userData.data, authId: data.user.id });
    } else {
      alert('Account not found. Please sign up.');
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();

    const urlStoreName = formData.storeName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const newUser = {
      id: 'main',
      email: formData.email,
      phone: formData.phone,
      instagram: formData.instagram,
      storeName: formData.storeName,
      store_name: urlStoreName,
      trialStartDate: selectedPlan === 'trial' ? new Date().toISOString() : null,
      subscriptionStatus: selectedPlan === 'trial' ? 'trial' : 'pending',
      subscriptionType: selectedPlan === 'monthly' ? 'monthly' : selectedPlan === 'yearly' ? 'yearly' : null,
      paystackReference: null,
      logoUrl: '',
      deliveryZones: [],
    };


    // If free trial, skip payment
    if (selectedPlan === 'trial') {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
      });
      if (authError) {
        alert('Signup failed: ' + authError.message);
        return;
      }
      const userId = authData.user.id;
      const trialUser = { ...newUser, authId: userId };
      await supabase.from('app_user').insert([{ user_id: userId, data: trialUser }]);
      await supabase.from('settings').insert([{ user_id: userId, data: {
        storeName: formData.storeName,
        whatsappNumber: formData.phone,
        paystackPublicKey: '',
        paystackSecretKey: '',
        brandColor: 'teal-yellow',
        logoUrl: '',
        instagramHandle: '',
        tiktokHandle: '',
        industry: 'General',
        lowStockThreshold: 5,
      }}]);
      onLogin(trialUser);
      return;
    }

    // For paid plans, trigger Paystack first
    if (!window.PaystackPop) {
      alert('Payment system not loaded. Please refresh the page and try again.');
      return;
    }

    const amount = selectedPlan === 'yearly' ? 60000 * 100 : 6000 * 100;

    const handler = window.PaystackPop.setup({
      key: 'pk_live_a4b460a1e73a2f6570dea16030946bdcfda2df5c',
      email: formData.email,
      amount: amount,
      currency: 'NGN',
      ref: 'SUB-' + Math.floor(Math.random() * 1000000000 + 1),
      metadata: {
        custom_fields: [
          {
            display_name: 'Subscription Type',
            variable_name: 'subscription_type',
            value: selectedPlan,
          },
        ],
      },
      callback: function (response) {
        supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
        }).then(({ data: authData, error: authError }) => {
          if (authError) {
            alert('Account creation failed: ' + authError.message);
            return;
          }
          const userId = authData.user.id;
          const paidUser = {
            ...newUser,
            authId: userId,
            subscriptionStatus: 'active',
            paystackReference: response.reference,
            lastPaymentDate: new Date().toISOString(),
          };
          supabase.from('app_user').insert([{ user_id: userId, data: paidUser }]).then(() => {
            supabase.from('settings').insert([{ user_id: userId, data: {
              storeName: formData.storeName,
              whatsappNumber: formData.phone,
              paystackPublicKey: '',
              paystackSecretKey: '',
              brandColor: 'teal-yellow',
              logoUrl: '',
              instagramHandle: '',
              tiktokHandle: '',
              industry: 'General',
              lowStockThreshold: 5,
            }}]).then(() => {
              onLogin(paidUser);
            });
          });
        });
      },
      onClose: function () {
        alert('Payment cancelled. Please complete payment to access your account.');
      },
    });

    handler.openIframe();
  };

  if (step === 'signin') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-400 to-yellow-200 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
          <div className="text-center mb-8">
            <img src={rhyaLogo} alt="RHYA" className="w-24 h-24 mx-auto mb-4" />
            <h1 className="text-3xl font-bold mb-2">Welcome Back</h1>
          </div>
          <form onSubmit={handleSignIn} className="space-y-4">
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              placeholder="Email"
              className="w-full p-3 border rounded-lg"
            />
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              placeholder="Password"
              className="w-full p-3 border rounded-lg"
            />
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-teal-400 to-yellow-200 text-gray-900 py-3 rounded-lg font-semibold"
            >
              Login
            </button>
          </form>
          <div className="mt-6 text-center">
            <button
              onClick={() => setStep('plans')}
              className="text-gray-600 font-semibold hover:underline"
            >
              Sign up
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'plans') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-400 to-yellow-200 flex items-center justify-center p-4">
        <div className="w-full max-w-4xl p-8">
          <h1 className="text-3xl font-bold mb-8 text-center text-black">
            Choose Your Plan
          </h1>
          <div className="grid md:grid-cols-3 gap-6">
            <div
              onClick={() => {
                setSelectedPlan('trial');
                setStep('signup');
              }}
              className="cursor-pointer border-2 border-teal-400  rounded-xl p-6 bg-teal-50"
            >
              <div className="text-center">
                <div className="text-4xl mb-3"> </div>
                <h3 className="text-xl font-bold mb-2">Free Trial</h3>
                <div className="text-3xl font-bold mb-3">7 Days</div>
                <button className="w-full bg-yellow-200 text-black py-2 rounded-lg font-semibold">
                  Start Free
                </button>
              </div>
            </div>
            <div
              onClick={() => {
                setSelectedPlan('monthly');
                setStep('signup');
              }}
              className="cursor-pointer border-2 rounded-xl p-6 bg-white"
            >
              <div className="text-center">
                <div className="text-4xl mb-3"> </div>
                <h3 className="text-xl font-bold mb-2">Monthly</h3>
                <div className="text-3xl font-bold mb-3">₦6,000</div>
                <button className="w-full bg-teal-400 text-black py-2 rounded-lg font-semibold">
                  Subscribe
                </button>
              </div>
            </div>
            <div
              onClick={() => {
                setSelectedPlan('yearly');
                setStep('signup');
              }}
              className="cursor-pointer border-2 rounded-xl p-6 bg-white relative"
            >
              <div className="absolute -top-3 right-4 bg-green-500 text-gray-900 text-xs font-bold px-3 py-1 rounded-full">
                SAVE 17%
              </div>
              <div className="text-center">
                <div className="text-4xl mb-3"> </div>
                <h3 className="text-xl font-bold mb-2">Yearly</h3>
                <div className="text-3xl font-bold mb-3">₦60,000</div>
                <button className="w-full bg-teal-400 text-black py-2 rounded-lg font-semibold">
                  Subscribe
                </button>
              </div>
            </div>
          </div>
          <div className="text-center mt-6">
            <button
              onClick={() => setStep('signin')}
              classname="text-gray-900-600 hover:underline"
            >
              <button
                onClick={() => setStep('signin')}
                className="text-black hover:underline"
              >
                Back
              </button>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-400 to-yellow-200 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
        <h1 className="text-3xl font-bold mb-2 text-center">
          {selectedPlan === 'trial' ? 'Start Free Trial' : 'Complete Signup'}
        </h1>
        <form onSubmit={handleSignUp} className="space-y-4 mt-6">
          <input
            type="text"
            required
            value={formData.storeName}
            onChange={(e) =>
              setFormData({ ...formData, storeName: e.target.value })
            }
            placeholder="Store Name"
            className="w-full p-3 border rounded-lg"
          />
          <input
            type="email"
            required
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
            placeholder="Email"
            className="w-full p-3 border rounded-lg"
          />
          <input
            type="tel"
            required
            value={formData.phone}
            onChange={(e) =>
              setFormData({ ...formData, phone: e.target.value })
            }
            placeholder="Phone"
            className="w-full p-3 border rounded-lg"
          />
          <input
            type="password"
            required
            minLength={6}
            value={formData.password}
            onChange={(e) =>
              setFormData({ ...formData, password: e.target.value })
            }
            placeholder="Password"
            className="w-full p-3 border rounded-lg"
          />
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-teal-400 to-yellow-200 text-gray-900 py-3 rounded-lg font-semibold"
          >
            {selectedPlan === 'trial' ? 'Start Trial' : 'Proceed to Payment'}
          </button>
        </form>
        <button
          onClick={() => setStep('plans')}
          className="w-full mt-4 text-gray-600 hover:underline text-sm"
        >
          Change plan
        </button>
      </div>
    </div>
  );
};

// ===== SUBSCRIPTION PAYWALL =====
const SubscriptionPaywall = ({ onClose, onPayment, settings, user }) => {
  const [selectedPlan, setSelectedPlan] = useState('monthly');

  const plans = {
    monthly: { name: 'Monthly', price: 5000, description: '₦5,000/month' },
    quarterly: {
      name: 'Quarterly',
      price: 13500,
      description: '₦13,500/3 months (Save ₦1,500)',
    },
    yearly: {
      name: 'Yearly',
      price: 50000,
      description: '₦50,000/year (Save ₦10,000)',
    },
  };

  const handlePayment = () => {
    if (!window.PaystackPop) {
      alert('Payment system not loaded. Please refresh the page and try again.');
      return;
    }
    if (!settings.paystackPublicKey) {
      alert('Paystack public key is missing. Please check your Settings.');
      return;
    }
    const email = user.email || (user.phone ? user.phone + '@seller.app' : null);
    if (!email) {
      alert('Please add your email or phone number in Settings before subscribing.');
      return;
    }
    try {
      const handler = window.PaystackPop.setup({
        key: settings.paystackPublicKey,
        email: email,
        amount: plans[selectedPlan].price * 100,
        currency: 'NGN',
        ref: 'SUB-' + Math.floor(Math.random() * 1000000000 + 1),
        metadata: {
          custom_fields: [
            {
              display_name: 'Subscription Type',
              variable_name: 'subscription_type',
              value: selectedPlan,
            },
          ],
        },
        callback: function (response) {
          onPayment(response.reference, selectedPlan);
        },
        onClose: function () {
          alert('Payment cancelled. You can try again anytime.');
        },
      });
      handler.openIframe();
    } catch (error) {
      console.error('Paystack error:', error);
      alert('Payment error: ' + error.message + '. Please refresh and try again.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-8 max-w-2xl w-full">
        <div className="text-center mb-6">
          <Lock size={48} className="mx-auto text-yellow-300 mb-4" />
          <h2 className="text-2xl font-bold mb-2">🔒 Subscription Required</h2>
          <p className="text-gray-600">
            Your free trial has ended. Choose a plan to continue using all
            features.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {Object.entries(plans).map(([key, plan]) => (
            <div
              key={key}
              onClick={() => setSelectedPlan(key)}
              className={`p-6 border-2 rounded-xl cursor-pointer transition ${
                selectedPlan === key
                  ? 'border-teal-400 bg-teal-50'
                  : 'border-gray-200 hover:border-teal-300'
              }`}
            >
              <h3 className="font-bold text-lg mb-2">{plan.name}</h3>
              <p className="text-2xl font-bold text-teal-600 mb-2">
                ₦{plan.price.toLocaleString()}
              </p>
              <p className="text-sm text-gray-600">{plan.description}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 border-2 rounded-lg font-medium hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handlePayment}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-teal-400 to-yellow-200 text-gray-900 rounded-lg font-medium hover:opacity-90"
          >
            💳 Pay ₦{plans[selectedPlan].price.toLocaleString()}
          </button>
        </div>
      </div>
    </div>
  );
};

// ===== MAIN APP =====
const SellerCatalogApp = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [leads, setLeads] = useState([]);
  const [cart, setCart] = useState([]);
  const [customerInfo, setCustomerInfo] = useState(null);
  const [deliveryZones, setDeliveryZones] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [currentView, setCurrentView] = useState('products');
  const [orders, setOrders] = useState([]);
  const [newOrderCount, setNewOrderCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({});
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [showAddLead, setShowAddLead] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [showImportOptions, setShowImportOptions] = useState(false);
  const [addingPurchaseForCustomer, setAddingPurchaseForCustomer] = useState(null);
  const [purchaseForm, setPurchaseForm] = useState({ productId: '', quantity: 1, customPrice: '' });
  const [instagramUrls, setInstagramUrls] = useState('');
  const [importingInstagram, setImportingInstagram] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [showSendOptions, setShowSendOptions] = useState(false);
  const [pendingSendData, setPendingSendData] = useState(null);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [followUpTarget, setFollowUpTarget] = useState(null);
  const [viewingLead, setViewingLead] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [showClosedLeads, setShowClosedLeads] = useState(false);
  const [showClosedCustomers, setShowClosedCustomers] = useState(false);
  const [theyBoughtLead, setTheyBoughtLead] = useState(null);
  const [theyBoughtForm, setTheyBoughtForm] = useState({ productName: '', price: '' });
  const [showLeadCatalogPicker, setShowLeadCatalogPicker] = useState(false);
  const [showInterestedProductsPicker, setShowInterestedProductsPicker] = useState(false);
  const [interestedProductsSearch, setInterestedProductsSearch] = useState('');
  const [leadCatalogTarget, setLeadCatalogTarget] = useState(null);
  const [leadCatalogSelected, setLeadCatalogSelected] = useState([]);
  const [selectedPlatform, setSelectedPlatform] = useState(null);
  const [showCustomerInput, setShowCustomerInput] = useState(false);
  const [selectedExistingCustomer, setSelectedExistingCustomer] = useState(null);
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [customerChoice, setCustomerChoice] = useState(null); // 'new' or 'existing'
  const [duplicatePhoneWarning, setDuplicatePhoneWarning] = useState(null);
  const [pendingCustomerData, setPendingCustomerData] = useState(null);
  const [viewingProductDetail, setViewingProductDetail] = useState(null); 
  const [purchaseSelectedProducts, setPurchaseSelectedProducts] = useState([]);
  const [purchaseSearch, setPurchaseSearch] = useState('');
const [theyBoughtSearch, setTheyBoughtSearch] = useState('');
  const [theyBoughtLeadTarget, setTheyBoughtLeadTarget] = useState(null); 


  const [viewingProduct, setViewingProduct] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingCollection, setEditingCollection] = useState(null);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [showNewCollectionModal, setShowNewCollectionModal] = useState(false);
  const [addingProductToCollection, setAddingProductToCollection] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedCustomerForPayment, setSelectedCustomerForPayment] =
    useState(null);

  const [productOptions, setProductOptions] = useState([
    { name: 'Size', values: [''] },
  ]);
  const [previewImages, setPreviewImages] = useState([]);
  const [previewVideo, setPreviewVideo] = useState('');
  const [newTag, setNewTag] = useState('');
  const [productTags, setProductTags] = useState([]);

  const [collections, setCollections] = useState([
    { id: '1', name: 'General', description: '', productIds: [] },
  ]);
  const [tags, setTags] = useState([]);
  const [attributes, setAttributes] = useState([]);

  const [user, setUser] = useState({
    id: 'main',
    email: '',
    phone: '',
    instagram: '',
    storeName: '',
    trialStartDate: null,
    subscriptionStatus: 'active',
    paystackReference: null,
    subscriptionType: 'monthly',
    lastPaymentDate: null,
  });

  const [settingsSaved, setSettingsSaved] = useState(true);
  const [settings, setSettingsRaw] = useState({
    storeName: '',
    whatsappNumber: '',
    whatsappBusinessNumber: '',
    instagramHandle: '',
    tiktokHandle: '',
    sellerEmail: '',
    emailNotifications: true,
    logoUrl: '',
    bannerUrl: '',
    bannerHeadline: '',
    bannerSubtext: '',
    bannerButtonText: '',
    bannerButtonUrl: '',
    brandColor: '#14b8a6',
    tagline: '',
    aboutUs: '',
    shippingPolicy: '',
    returnPolicy: '',
    bankName: '',
    bankAccountName: '',
    bankAccountNumber: '',
    paystackPublicKey: '',
    paystackSecretKey: '',
    industry: 'General',
    lowStockThreshold: 5,
    faq: [],
    bannerOverlay: true,
  });

  const setSettings = (val) => {
    setSettingsRaw(val);
    setSettingsSaved(false);
  };

  useEffect(() => {
    const loadData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const userId = session.user.id;

      const { data: userData } = await supabase
        .from('app_user')
        .select('data')
        .eq('user_id', userId)
        .single();

      if (userData) {
        setUser({ ...userData.data, authId: userId });
        setIsLoggedIn(true);

        const { data: productsData } = await supabase
          .from('products')
          .select('data')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });
        if (productsData && productsData.length > 0) {
          setProducts(productsData.map((p) => p.data));
        }

        const { data: customersData } = await supabase
          .from('customers')
          .select('data')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });
        if (customersData && customersData.length > 0) {
          setCustomers(customersData.map((c) => c.data));
        }

        const { data: ordersData } = await supabase
          .from('orders')
          .select('data')
          .eq('user_id', userId);
        if (ordersData && ordersData.length > 0) {
          const loadedOrders = ordersData.map(o => o.data);
          setOrders(loadedOrders);
          const unseen = loadedOrders.filter(o => !o.seenBySeller && o.source === 'storefront').length;
          setNewOrderCount(unseen);
        }

        const { data: leadsData } = await supabase
          .from('leads')
          .select('data')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });
        if (leadsData && leadsData.length > 0) {
          setLeads(leadsData.map((l) => l.data));
        }

        const { data: settingsData } = await supabase
          .from('settings')
          .select('data')
          .eq('user_id', userId)
          .single();
        if (settingsData) {
          setSettingsRaw(prev => ({ ...prev, ...settingsData.data }));
          if (settingsData.data?.deliveryZones?.length > 0) {
            setDeliveryZones(settingsData.data.deliveryZones);
          }
        }

        const { data: collectionsData } = await supabase
          .from('collections')
          .select('data')
          .eq('user_id', userId)
          .maybeSingle();
        if (collectionsData) {
          const parsed = collectionsData.data;
          let loaded = [];
          if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'string') {
            loaded = parsed.map((name, idx) => ({ id: String(idx + 1), name, description: '', productIds: [] }));
          } else if (Array.isArray(parsed)) {
            loaded = parsed;
          }
          const hasGeneral = loaded.some(c => c.name === 'General');
          if (!hasGeneral) loaded = [{ id: '1', name: 'General', description: '', productIds: [] }, ...loaded];
          setCollections(loaded);
        } else {
          setCollections([{ id: '1', name: 'General', description: '', productIds: [] }]);
        }

        const { data: tagsData } = await supabase
          .from('tags')
          .select('data')
          .eq('user_id', userId)
          .maybeSingle();
        if (tagsData) setTags(tagsData.data);

        const { data: attributesData } = await supabase
          .from('attributes')
          .select('data')
          .eq('user_id', userId)
          .maybeSingle();
        if (attributesData) setAttributes(attributesData.data);
      }
    };

    loadData();
  }, [isLoggedIn]);

  // Products are saved individually — see saveProduct() and deleteProduct()

  useEffect(() => {
    if (isLoggedIn && user && user.authId) {
      const customerRecords = customers.map((c) => ({
        id: String(c.id),
        user_id: user.authId,
        data: c,
      }));
      if (customerRecords.length > 0) {
        supabase.from('customers').upsert(customerRecords, { onConflict: 'id' }).then(({ error }) => {
          if (error) console.error('Customers save failed:', error.message);
        });
      }
    }
  }, [customers, isLoggedIn]);

  useEffect(() => {
    if (isLoggedIn && user && user.authId) {
      const leadRecords = leads.map((l) => ({
        id: String(l.id),
        user_id: user.authId,
        data: l,
      }));
      if (leadRecords.length > 0) {
        supabase.from('leads').upsert(leadRecords, { onConflict: 'id' }).then(({ error }) => {
          if (error) console.error('Leads save failed:', error.message);
        });
      }
    }
  }, [leads, isLoggedIn]);

  // Settings are saved manually via the Save Settings button only

  useEffect(() => {
    if (isLoggedIn && user && user.authId) {
      supabase.from('app_user').upsert([{ user_id: user.authId, data: user }], { onConflict: 'user_id' });
    }
  }, [user, isLoggedIn]);

  useEffect(() => {
    if (isLoggedIn && user && user.authId && collections.length > 0) {
      supabase.from('collections').upsert([{ user_id: user.authId, data: collections }], { onConflict: 'user_id' }).then(({ error }) => {
        if (error) console.error('Collections save failed:', error.message);
      });
    }
  }, [collections]);

  useEffect(() => {
    if (isLoggedIn && user && user.authId) {
      supabase.from('tags').upsert([{ user_id: user.authId, data: tags }], { onConflict: 'user_id' });
    }
  }, [tags, isLoggedIn]);

  useEffect(() => {
    if (isLoggedIn && user && user.authId) {
      supabase.from('attributes').upsert([{ user_id: user.authId, data: attributes }], { onConflict: 'user_id' });
    }
  }, [attributes, isLoggedIn]);

  const checkAccess = () => {
    if (user.subscriptionStatus === 'active') return true;
    if (user.subscriptionStatus === 'trial' && user.trialStartDate) {
      const trialEnd = new Date(user.trialStartDate);
      trialEnd.setDate(trialEnd.getDate() + 7);
      if (new Date() < trialEnd) return true;
    }
    setShowPaywall(true);
    return false;
  };

  const handleFileUpload = (file, maxSizeMB) => {
    return new Promise((resolve, reject) => {
      if (file.size > maxSizeMB * 1024 * 1024) {
        reject(`File size must be less than ${maxSizeMB}MB`);
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = () => reject('Failed to read file');
      reader.readAsDataURL(file);
    });
  };

  const generateVariants = (options) => {
    const validOptions = options.filter(
      (opt) => opt.name && opt.values.some((v) => v)
    );
    if (validOptions.length === 0) return [];

    const combinations = [];
    const generate = (current, depth) => {
      if (depth === validOptions.length) {
        combinations.push({
          combination: current.join(' / '),
          quantity: 0,
        });
        return;
      }

      const option = validOptions[depth];
      option.values
        .filter((v) => v)
        .forEach((value) => {
          generate([...current, value], depth + 1);
        });
    };

    generate([], 0);
    return combinations;
  };

  const addOption = () => {
    setProductOptions([...productOptions, { name: '', values: [''] }]);
  };

  const removeOption = (index) => {
    setProductOptions(productOptions.filter((_, i) => i !== index));
  };

  const updateOptionName = (index, name) => {
    const updated = [...productOptions];
    updated[index].name = name;
    setProductOptions(updated);
  };

  const updateOptionValue = (optIndex, valIndex, value) => {
    const updated = [...productOptions];
    updated[optIndex].values[valIndex] = value;
    setProductOptions(updated);
  };

  const addOptionValue = (optIndex) => {
    const updated = [...productOptions];
    updated[optIndex].values.push('');
    setProductOptions(updated);
  };

  const removeOptionValue = (optIndex, valIndex) => {
    const updated = [...productOptions];
    updated[optIndex].values = updated[optIndex].values.filter(
      (_, i) => i !== valIndex
    );
    setProductOptions(updated);
  };

  const resetProductForm = () => {
    setProductOptions([{ name: 'Size', values: [''] }]);
    setPreviewImages([]);
    setPreviewVideo('');
    setProductTags([]);
  };

  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    if (!checkAccess()) return;

    const formData = new FormData(e.target);

    const variants = generateVariants(productOptions).map((v) => ({
      combination: v.combination,
      quantity: parseInt(formData.get(`qty-${v.combination}`) || '0'),
    }));

    const attributesObj = {};
    attributes.forEach((attr) => {
      const val = formData.get(attr.name);
      if (val) attributesObj[attr.name] = val;
    });

    const newProduct = {
      id: editingProduct?.id || String(Date.now()),
      name: formData.get('name') || '',
      price: parseFloat(formData.get('price') || '0'),
      description: formData.get('description') || '',
      images:
        previewImages.length > 0 ? previewImages : editingProduct?.images || [],
      videoUrl: previewVideo || editingProduct?.videoUrl || '',
      variants,
      variantOptions: productOptions,
      tags: productTags,
      collection: formData.get('collection') || 'General',
      attributes: {
        ...attributesObj,
        collection: formData.get('collection') || 'General',
      },
      createdAt: editingProduct?.createdAt || new Date().toISOString(),
    };

    if (editingProduct) {
      setProducts(
        products.map((p) => (p.id === editingProduct.id ? newProduct : p))
      );
      saveProduct(newProduct);
    } else {
      setProducts([newProduct, ...products]);
      saveProduct(newProduct);
    }

    setShowAddProduct(false);
    setEditingProduct(null);
    resetProductForm();
  };

  const handleDeleteProduct = (id) => {
    if (!checkAccess()) return;
    if (window.confirm('Delete this product?')) {
      setProducts(products.filter((p) => p.id !== id));
      deleteProductFromDB(id);
      setCollections(
        collections.map((col) => ({
          ...col,
          productIds: col.productIds.filter((pid) => pid !== id),
        }))
      );
    }
  };

  const handleAddCustomer = (e) => {
    e.preventDefault();
    if (!checkAccess()) return;

    const formData = new FormData(e.target);
    const phone = formData.get('phone') || '';
    
    // Check for duplicate phone number
    if (phone && !editingCustomer) {
      const duplicate = customers.find(c => c.phone === phone);
      if (duplicate) {
        setPendingCustomerData({
          name: formData.get('name') || '',
          phone: phone,
          instagram: formData.get('instagram') || '',
          email: formData.get('email') || '',
          interestedProducts: selectedProducts
        });
        setDuplicatePhoneWarning(duplicate);
        return;
      }
    }
    
    const customerData = {
      name: formData.get('name') || '',
      phone: formData.get('phone') || '',
      instagram: formData.get('instagram') || '',
      email: formData.get('email') || '',
      notes: formData.get('customerNotes') || '',
      interestedProducts: selectedProducts,
      purchasedProducts: editingCustomer ? editingCustomer.purchasedProducts : [],
      status: editingCustomer ? editingCustomer.status : 'pending',
      totalPurchased: editingCustomer ? editingCustomer.totalPurchased : 0,
    };

    if (editingCustomer) {
      // Update existing customer
      setCustomers(customers.map(c => c.id === editingCustomer.id ? { ...c, ...customerData } : c));
      setShowAddCustomer(false);
      setEditingCustomer(null);
      setSelectedProducts([]);
    } else {
      // Add new customer
      const newCustomer = {
        ...customerData,
        id: Date.now(),
        createdAt: new Date().toISOString()
      };
      setCustomers([newCustomer, ...customers]);
      setShowAddCustomer(false);
      setSelectedProducts([]);
      
      // Open send options
      setPendingSendData(newCustomer);
      setShowSendOptions(true);
    }
  };

  const handleAddLead = (e) => {
    e.preventDefault();
    if (!checkAccess()) return;

    const formData = new FormData(e.target);
    const leadData = {
      name: formData.get('name') || '',
      phone: formData.get('phone') || '',
      instagram: formData.get('instagram') || '',
      interest: formData.get('interest') || '',
      interestedProducts: selectedProducts,
      status: editingLead ? editingLead.status : 'open',
      followUpDate: formData.get('followUpDate') || '',
      notes: formData.get('notes') || '',
    };

    if (editingLead) {
      // Update existing lead
      setLeads(
        leads.map((l) => (l.id === editingLead.id ? { ...l, ...leadData } : l))
      );
    } else {
      // Add new lead
      setLeads([
        { ...leadData, id: Date.now(), createdAt: new Date().toISOString() },
        ...leads,
      ]);
    }

    setShowAddLead(false);
    setEditingLead(null);
    setSelectedProducts([]);
  };

  const scrapeInstagramPost = async (url) => {
    // Instagram blocks scraping — create a product stub to edit manually
    return {
      id: String(Date.now() + Math.random()),
      name: 'Instagram Product (edit name)',
      price: 0,
      images: [],
      description: `Imported from: ${url}`,
      instagramUrl: url,
      stock: 0,
      variants: [],
      variantOptions: [{ name: 'Size', values: [''] }],
      tags: ['Instagram'],
      collection: 'General',
      attributes: { collection: 'General' },
      createdAt: new Date().toISOString(),
    };
  };

  const handleInstagramImport = async () => {
    if (!instagramUrls.trim()) return alert('Paste URLs');
    setImportingInstagram(true);
    const urlList = instagramUrls
      .split('\n')
      .filter((u) => u.trim() && u.includes('instagram.com'));
    const imported = [];
    for (const url of urlList) {
      const product = await scrapeInstagramPost(url);
      if (product && product.images.length > 0) imported.push(product);
      await new Promise((r) => setTimeout(r, 1000));
    }
    if (imported.length > 0) {
      setProducts([...products, ...imported]);
      imported.forEach(p => saveProduct(p));
      alert(`${imported.length} product(s) created from Instagram links. Instagram blocks image scraping, so please edit each product to add images and correct details.`);
      setShowImportOptions(false);
      setInstagramUrls('');
    }
    setImportingInstagram(false);
  };

  const sendEmail = async (templateId, params) => {
    if (!EMAILJS_PUBLIC_KEY || EMAILJS_PUBLIC_KEY === 'YOUR_PUBLIC_KEY_HERE') return;
    try {
      await window.emailjs.send(EMAILJS_SERVICE_ID, templateId, params, EMAILJS_PUBLIC_KEY);
    } catch (err) {
      console.error('Email failed:', err);
    }
  };

  const deductStock = (productId, variantCombination, quantity = 1) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    let updated;
    if (product.variants && product.variants.length > 0 && variantCombination) {
      updated = {
        ...product,
        variants: product.variants.map(v =>
          v.combination === variantCombination
            ? { ...v, quantity: Math.max(0, (v.quantity || 0) - quantity) }
            : v
        ),
      };
      updated.stock = updated.variants.reduce((sum, v) => sum + (v.quantity || 0), 0);
    } else {
      updated = { ...product, stock: Math.max(0, (product.stock || 0) - quantity) };
    }
    saveProduct(updated);
    setProducts(prev => prev.map(p => p.id === productId ? updated : p));
  };

  const saveProduct = (product) => {
    if (!user?.authId) return;
    supabase.from('products').upsert([{
      id: String(product.id),
      user_id: user.authId,
      data: product,
    }], { onConflict: 'id' }).then(({ error }) => {
      if (error) console.error('Product save failed:', error.message);
    });
  };

  const deleteProductFromDB = (productId) => {
    if (!user?.authId) return;
    supabase.from('products').delete().eq('id', String(productId)).eq('user_id', user.authId)
      .then(({ error }) => {
        if (error) console.error('Product delete failed:', error.message);
      });
  };

  const convertLeadToCustomer = (lead, purchased, overrideName = null, overridePrice = null) => {
    if (purchased && !overrideName) {
      setTheyBoughtLeadTarget(lead);
      setPurchaseSelectedProducts(lead.interestedProducts || []);
      return;
    }

    const linkedProducts = products.filter(p => lead.interestedProducts?.includes(p.id));
    let purchasedProducts = [];
    let totalPurchased = 0;

    if (purchased) {
      if (overrideName && overridePrice) {
        purchasedProducts = [{ productId: null, productName: overrideName, quantity: 1, price: parseFloat(overridePrice) }];
        totalPurchased = parseFloat(overridePrice);
      } else {
        purchasedProducts = linkedProducts.map(p => ({ productId: p.id, quantity: 1, price: p.price }));
        totalPurchased = linkedProducts.reduce((sum, p) => sum + p.price, 0);
      }
    }

    const newCustomer = {
      id: Date.now(),
      name: lead.name,
      phone: lead.phone,
      instagram: lead.instagram || '',
      email: '',
      interestedProducts: lead.interestedProducts,
      purchasedProducts,
      status: purchased ? 'closed' : 'pending',
      totalPurchased,
      notes: lead.notes,
      createdAt: new Date().toISOString(),
    };

    setCustomers([newCustomer, ...customers]);
    setLeads(leads.map(l => l.id === lead.id ? { ...l, status: 'closed' } : l));
    setTheyBoughtLead(null);
  };

  const updateCustomerStatus = (id, status) => {
    if (!checkAccess()) return;
    setCustomers(customers.map((c) => (c.id === id ? { ...c, status } : c)));
  };

  const addPurchaseToCustomer = (customerId, productId, quantity, price) => {
    if (!checkAccess()) return;
    setCustomers(
      customers.map((c) => {
        if (c.id === customerId) {
          const existingPurchase = c.purchasedProducts.find(
            (p) => p.productId === productId
          );
          let updatedPurchases;

          if (existingPurchase) {
            updatedPurchases = c.purchasedProducts.map((p) =>
              p.productId === productId
                ? { ...p, quantity: p.quantity + quantity }
                : p
            );
          } else {
            updatedPurchases = [
              ...c.purchasedProducts,
              { productId, quantity },
            ];
          }

          return {
            ...c,
            purchasedProducts: updatedPurchases,
            totalPurchased: c.totalPurchased + price * quantity,
          };
        }
        return c;
      })
    );
  };

  const handlePaymentLinkCreated = (customerId, paymentData) => {
    setCustomers(
      customers.map((c) =>
        c.id === customerId
          ? {
              ...c,
              paymentLink: paymentData.paymentLink,
              paymentReference: paymentData.reference,
              lastPaymentLinkCreated: paymentData.createdAt,
            }
          : c
      )
    );
  };

  const generatePDF = async (
    customerName = 'Customer',
    interestedProducts = []
  ) => {
    const productsToShow =
      interestedProducts.length > 0 ? interestedProducts : selectedProducts;

    if (productsToShow.length === 0) {
      alert('Please select at least one product');
      return null;
    }

    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    let yPos = 20;

    pdf.setFillColor(20, 184, 166); // Teal
    pdf.rect(0, 0, pageWidth, 30, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(20);
    pdf.text(settings.storeName || 'RHYA POINT', pageWidth / 2, 15, {
      align: 'center',
    });
    pdf.setFontSize(10);
    pdf.text(
      `WhatsApp: ${settings.whatsappNumber} | Instagram: ${settings.instagramHandle}`,
      pageWidth / 2,
      23,
      { align: 'center' }
    );

    yPos = 40;
    pdf.setTextColor(0, 0, 0);
    pdf.setFontSize(14);
    pdf.text(`Catalog for: ${customerName}`, 15, yPos);
    yPos += 10;

    const selectedProductsData = products.filter((p) =>
      productsToShow.includes(p.id)
    );

    for (const product of selectedProductsData) {
      if (yPos > pageHeight - 60) {
        pdf.addPage();
        yPos = 20;
      }

      pdf.setFontSize(12);
      pdf.setFont(undefined, 'bold');
      pdf.text(product.name, 15, yPos);
      yPos += 6;

      pdf.setFont(undefined, 'normal');
      pdf.setFontSize(10);
      pdf.text(`Price: ₦${product.price.toLocaleString()}`, 15, yPos);
      yPos += 5;

      if (product.description) {
        const descLines = pdf.splitTextToSize(
          product.description,
          pageWidth - 30
        );
        pdf.text(descLines, 15, yPos);
        yPos += descLines.length * 5;
      }

      if (product.variants && product.variants.length > 0) {
        pdf.text('Available variants:', 15, yPos);
        yPos += 5;
        product.variants.forEach((v) => {
          pdf.text(`  • ${v.combination}: ${v.quantity} in stock`, 20, yPos);
          yPos += 5;
        });
      }

      yPos += 5;
      pdf.setDrawColor(200, 200, 200);
      pdf.line(15, yPos, pageWidth - 15, yPos);
      yPos += 10;
    }

    const footerY = pageHeight - 20;
    pdf.setFillColor(240, 240, 240);
    pdf.rect(0, footerY - 10, pageWidth, 30, 'F');
    pdf.setFontSize(10);
    pdf.setTextColor(0, 0, 0);
    pdf.text('📱 Order via WhatsApp:', pageWidth / 2, footerY, {
      align: 'center',
    });

    const whatsappLink = `https://wa.me/${settings.whatsappNumber}`;
    pdf.setTextColor(0, 0, 255);
    pdf.textWithLink(
      settings.whatsappNumber || '2348012345678',
      pageWidth / 2,
      footerY + 7,
      {
        align: 'center',
        url: whatsappLink,
      }
    );

    return pdf;
  };

  const sendPDFViaWhatsApp = async (
    customerName,
    customerPhone,
    interestedProducts = []
  ) => {
    const pdf = await generatePDF(customerName, interestedProducts);
    if (!pdf) return;

    const pdfBlob = pdf.output('blob');
    const pdfFile = new File(
      [pdfBlob],
      `${settings.storeName}-Catalog-${customerName}.pdf`,
      { type: 'application/pdf' }
    );

    if (
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({ files: [pdfFile] })
    ) {
      try {
        await navigator.share({
          title: `${settings.storeName} - Product Catalog`,
          text: `Hi ${customerName}! Here's your personalized catalog from ${settings.storeName}`,
          files: [pdfFile],
        });

        alert(' PDF shared via WhatsApp successfully!');
        setSelectedProducts([]);
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Share failed:', error);
          fallbackWhatsAppSend(customerName, customerPhone, pdf);
        }
      }
    } else {
      fallbackWhatsAppSend(customerName, customerPhone, pdf);
    }
  };

  const fallbackWhatsAppSend = (customerName, customerPhone, pdf) => {
    const message = `Hi ${customerName}! 👋\n\nI've prepared a personalized catalog for you from ${settings.storeName}.\n\nPlease check the PDF I'm sending you with all the products and prices.\n\nLet me know if you'd like to order anything! 😊`;

    const whatsappUrl = `https://wa.me/${customerPhone}?text=${encodeURIComponent(
      message
    )}`;
    window.open(whatsappUrl, '_blank');

    if (pdf) {
      pdf.save(`${settings.storeName}-Catalog-${customerName}.pdf`);
    }

    alert('⚠️ WhatsApp opened! Please attach the PDF from your downloads.');
    setSelectedProducts([]);
  };

  const sendPDFViaInstagram = async (
    customerName,
    instagramHandle,
    interestedProducts = []
  ) => {
    const pdf = await generatePDF(customerName, interestedProducts);
    if (!pdf) return;

    // Download PDF
    pdf.save(`${settings.storeName}-Catalog-${customerName}.pdf`);

    // Open Instagram DM
    const cleanHandle = instagramHandle.replace('@', '');
    const instagramUrl = `https://www.instagram.com/direct/t/${cleanHandle}`;
    window.open(instagramUrl, '_blank');

    alert(
      ` PDF downloaded! Instagram DM opened.\n\nAttach the PDF file from your downloads and send to @${cleanHandle}`
    );
    setSelectedProducts([]);
  };

  const downloadPDF = async (
    customerName = 'Customer',
    interestedProducts = []
  ) => {
    const pdf = await generatePDF(customerName, interestedProducts);
    if (pdf) {
      pdf.save(`${settings.storeName}-Catalog-${customerName}.pdf`);
    }
  };

  const handleLogin = (userData) => {
    setUser(userData);
    setSettings({
      ...settings,
      storeName: userData.storeName,
      whatsappNumber: userData.phone,
      instagramHandle: userData.instagram,
    });

    // Set defaults — useEffect will overwrite with saved zones once loaded from settings
    setDeliveryZones([
      { name: 'Lagos Island', fee: 2000 },
      { name: 'Lagos Mainland', fee: 2500 },
      { name: 'Abuja', fee: 4000 },
      { name: 'Port Harcourt', fee: 4500 },
      { name: 'Other States', fee: 5000 },
    ]);
    setIsLoggedIn(true);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    // Clear all data first
    setProducts([]);
    setCustomers([]);
    setLeads([]);
    setCollections([{ id: '1', name: 'General', description: '', productIds: [] }]);
    setTags([]);
    setAttributes([]);
    
    // Then logout
    setIsLoggedIn(false);
    setUser({
      email: '',
      phone: '',
      instagram: '',
      storeName: '',
      trialStartDate: null,
      subscriptionStatus: 'active',
      paystackReference: null,
      subscriptionType: 'monthly',
      lastPaymentDate: null,
    });
    
    // Refresh page to fully reset
    window.location.reload();
  };

  const handlePayment = (reference, planType) => {
    setUser({
      ...user,
      subscriptionStatus: 'active',
      paystackReference: reference,
      subscriptionType: planType,
      lastPaymentDate: new Date().toISOString(),
    });
    setShowPaywall(false);
  };

  const getInterestedCustomers = (productId) => {
    return customers.filter(
      (c) => c.interestedProducts && c.interestedProducts.includes(productId)
    );
  };

  const getTotalStock = (product) => {
    if (!product.variants || product.variants.length === 0) return 0;
    return product.variants.reduce((sum, v) => sum + (v.quantity || 0), 0);
  };

  const isLowStock = (product) => {
    const total = getTotalStock(product);
    return total > 0 && total <= settings.lowStockThreshold;
  };

  const colors = {
    bg: 'bg-gradient-to-r from-teal-400 to-yellow-200',
    text: 'text-gray-900',
    border: 'border-teal-400',
    ring: 'ring-teal-400',
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesCollection =
      !filters.collection || p.attributes?.collection === filters.collection;
    const matchesTag = !filters.tag || (p.tags && p.tags.includes(filters.tag));
    return matchesSearch && matchesCollection && matchesTag;
  });

  const filteredCustomers = customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm);
    const matchesStatus = !filters.status || c.status === filters.status;
    return matchesSearch && matchesStatus;
  });

  const filteredLeads = leads.filter((l) => {
    const matchesSearch =
      l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.phone.includes(searchTerm);
    const matchesStatus = !filters.status || l.status === filters.status;
    return matchesSearch && matchesStatus;
  });

  if (!isLoggedIn) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav
        className={`${colors.bg} text-gray-600 p-4 shadow-lg sticky top-0 z-40`}
      >
        <div className="max-w-7xl mx-auto flex items-center gap-4">
          <div className="flex items-center gap-2 w-20 flex-shrink-0">
            {settings.logoUrl && (
              <img
                src={settings.logoUrl}
                alt="Store Logo"
                className="h-6 w-6 object-contain rounded flex-shrink-0"
              />
            )}
            <h1 className="text-sm font-bold leading-tight">
              {settings.storeName}
            </h1>
          </div>
          <div className="flex gap-2 overflow-x-auto flex-1 min-w-0">
            <button
              onClick={() => setCurrentView('products')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 whitespace-nowrap ${currentView === 'products' ? 'bg-white bg-opacity-20' : 'hover:bg-white hover:bg-opacity-10'}`}
            >
              <FileText size={20} />
              <span className="hidden sm:inline">Products</span>
            </button>
            <button
              onClick={() => setCurrentView('collections')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 whitespace-nowrap ${currentView === 'collections' ? 'bg-white bg-opacity-20' : 'hover:bg-white hover:bg-opacity-10'}`}
            >
              <Package size={20} />
              <span className="hidden sm:inline">Collections</span>
            </button>
            <button
              onClick={() => setCurrentView('leads')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 whitespace-nowrap ${currentView === 'leads' ? 'bg-white bg-opacity-20' : 'hover:bg-white hover:bg-opacity-10'}`}
            >
              <Target size={20} />
              <span className="hidden sm:inline">Leads</span>
            </button>
            <button
              onClick={() => setCurrentView('customers')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 whitespace-nowrap ${currentView === 'customers' ? 'bg-white bg-opacity-20' : 'hover:bg-white hover:bg-opacity-10'}`}
            >
              <Users size={20} />
              <span className="hidden sm:inline">Customers</span>
            </button>
            <button
              onClick={() => { setCurrentView('orders'); setNewOrderCount(0); }}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 whitespace-nowrap relative ${currentView === 'orders' ? 'bg-white bg-opacity-20' : 'hover:bg-white hover:bg-opacity-10'}`}
            >
              <ShoppingBag size={20} />
              <span className="hidden sm:inline">Orders</span>
              {newOrderCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                  {newOrderCount}
                </span>
              )}
            </button>
<button
              onClick={() => setCurrentView('analytics')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 whitespace-nowrap ${
                currentView === 'analytics'
                  ? 'bg-white bg-opacity-20'
                  : 'hover:bg-white hover:bg-opacity-10'
              }`}
            >
              <BarChart3 size={20} />
              <span className="hidden sm:inline">Analytics</span>
            </button>

            <Link
              to={`/shop/${user.store_name || 'store'}`}
              target="_blank"
              className="px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-white hover:bg-opacity-10"
            >
              <ShoppingBasket size={20} />
              <span className="hidden sm:inline">Shop</span>
            </Link>
            <button
              onClick={() => setCurrentView('settings')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 whitespace-nowrap ${currentView === 'settings' ? 'bg-white bg-opacity-20' : 'hover:bg-white hover:bg-opacity-10'}`}
            >
              <Settings size={20} />
              <span className="hidden sm:inline">Settings</span>
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-white hover:bg-opacity-10 whitespace-nowrap"
            >
              <LogOut size={20} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </nav>

      {currentView === 'settings' && !settingsSaved && (
        <div className="sticky top-[72px] z-30 bg-yellow-400 text-yellow-900 text-sm font-medium px-4 py-2 flex items-center justify-center gap-2 shadow-sm">
          <AlertTriangle size={15} className="flex-shrink-0" />
          You have unsaved changes — scroll down and save before leaving this page.
        </div>
      )}

      <div className="max-w-7xl mx-auto p-4">
        {currentView === 'analytics' && (
          <AnalyticsDashboard
            products={products}
            customers={customers}
            leads={leads}
          />
        )}

        {/* PRODUCTS VIEW */}
        {currentView === 'products' && (
          <>
            <div className="mb-6 space-y-4">
              <div className="relative">
                <Search
                  className="absolute left-3 top-3 text-gray-400"
                  size={20}
                />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                />
              </div>

              <select
                value={filters.collection || ''}
                onChange={(e) =>
                  setFilters({ ...filters, collection: e.target.value })
                }
                className="w-full sm:w-auto px-4 py-3 border rounded-lg bg-white"
              >
                <option value="">All Collections</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>

              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => {
                    setEditingProduct(null);
                    setShowAddProduct(true);
                    resetProductForm();
                  }}
                  className={`${colors.bg} text-gray-600 px-6 py-3 rounded-lg flex items-center gap-2 hover:opacity-90 whitespace-nowrap`}
                >
                  <Plus size={20} />
                  Add Product
                </button>
                
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredProducts.map((product) => {
                const interested = getInterestedCustomers(product.id);
                const totalStock = getTotalStock(product);
                const lowStock = isLowStock(product);

                return (
                  <div
                    key={product.id}
                    className={`border rounded-lg bg-white overflow-hidden transition-all ${
                      selectedProducts.includes(product.id)
                        ? `ring-2 ${colors.ring} shadow-lg`
                        : 'hover:shadow-md'
                    }`}
                  >
                    <div
                      className="relative aspect-square cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        console.log('Clicked!', product);
                        setViewingProduct(product);
                      }}
                    >
                      <img
                        src={
                          product.images && product.images.length > 0
                            ? product.images[0]
                            : 'https://via.placeholder.com/300'
                        }
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />

                      {product.images && product.images.length > 1 && (
                        <div className="absolute top-2 left-2 bg-black/60 text-gray-900 rounded px-2 py-1 text-xs flex items-center gap-1">
                          <ImageIcon size={12} />
                          {product.images.length}
                        </div>
                      )}

                      {product.videoUrl && (
                        <div className="absolute top-2 right-2 bg-blue-600 text-gray-900 rounded px-2 py-1 text-xs flex items-center gap-1">
                          <Video size={12} />
                        </div>
                      )}

                      {lowStock && (
                        <div className="absolute top-10 right-2 bg-yellow-300 text-gray-900 rounded px-2 py-1 text-xs font-bold">
                          Low Stock
                        </div>
                      )}

                      {interested.length > 0 && (
                        <div className="absolute bottom-2 left-2 bg-purple-600 text-gray-900 rounded-full px-2 py-1 text-xs flex items-center gap-1">
                          <UserCircle size={12} />
                          {interested.length}
                        </div>
                      )}
                    </div>

                    <div className="p-3">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold text-sm line-clamp-2 flex-1">
                          {product.name}
                        </h3>
                        <div className="flex gap-1 ml-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingProduct(product);
                              setShowAddProduct(true);
                              setProductOptions(
                                product.variantOptions || [
                                  { name: 'Size', values: [''] },
                                ]
                              );
                              setProductTags(product.tags || []);
                              setPreviewImages(product.images || []);
                              setPreviewVideo(product.videoUrl || '');
                            }}
                            className="p-1 hover:bg-gray-100 rounded"
                          >
                            <Edit2 size={14} className="text-teal-600" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteProduct(product.id);
                            }}
                            className="p-1 hover:bg-gray-100 rounded"
                          >
                            <Trash2 size={14} className="text-yellow-500" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-gray-600 mb-2">
                        {product.attributes?.collection || 'General'}
                      </p>

                      {product.tags && product.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {product.tags.slice(0, 2).map((tag, idx) => (
                            <span
                              key={idx}
                              className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs flex items-center gap-1"
                            >
                              <Tag size={10} />
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <p className="text-black font-bold text-lg mb-2">
                        ₦{product.price.toLocaleString()}
                      </p>

                      {product.variants && product.variants.length > 0 ? (
                        <p
                          className={`text-xs mb-2 ${
                            lowStock
                              ? 'text-teal-500 font-semibold'
                              : 'text-gray-600'
                          }`}
                        >
                          {totalStock} units ({product.variants.length}{' '}
                          variants)
                        </p>
                      ) : (
                        <p
                          className={`text-xs mb-2 ${
                            lowStock
                              ? 'text-yellow-200 font-semibold'
                              : 'text-gray-600'
                          }`}
                        >
                          {totalStock} in stock
                        </p>
                      )}

                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedProducts.includes(product.id)}
                          onChange={(e) => {
                            e.stopPropagation();
                            if (selectedProducts.includes(product.id)) {
                              setSelectedProducts(
                                selectedProducts.filter(
                                  (id) => id !== product.id
                                )
                              );
                            } else {
                              setSelectedProducts([
                                ...selectedProducts,
                                product.id,
                              ]);
                            }
                          }}
                          className="w-4 h-4"
                        />
                        <span className="text-xs text-gray-600">
                          Select to share
                        </span>
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>

            {selectedProducts.length > 0 && (
              <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg p-4 z-30">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                  <p className="font-medium">
                    {selectedProducts.length} products selected
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedProducts([])}
                      className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                    >
                      Clear
                    </button>
                    <button
                      onClick={() => setShowAddLead(true)}
                      className={`${colors.bg} text-gray-600 px-6 py-2 rounded-lg flex items-center gap-2 hover:opacity-90`}
                    >
                      <Target size={20} />
                      Add Lead
                    </button>
                    <button
                      onClick={() => { setShowCustomerInput(true); setCustomerChoice(null); setSelectedPlatform(null); setCustomerSearchTerm(''); }}
                      className={`${colors.bg} text-gray-600 px-6 py-2 rounded-lg flex items-center gap-2 hover:opacity-90`}
                    >
                      <Send size={20} />
                      Send to Customer
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* LEADS VIEW */}
        {currentView === 'leads' && (
          <>
            <div className="mb-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between flex-wrap">
              <div className="flex-1 w-full sm:w-auto">
                <div className="relative">
                  <Search
                    className="absolute left-3 top-3 text-gray-400"
                    size={20}
                  />
                  <input
                    type="text"
                    placeholder="Search leads..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border rounded-lg"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <select
                  value={filters.status || ''}
                  onChange={(e) =>
                    setFilters({ ...filters, status: e.target.value })
                  }
                  className="px-4 py-3 border rounded-lg bg-white"
                >
                  <option value="">All Statuses</option>
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                </select>
                <button
                  onClick={() => {
                    setEditingLead(null);
                    setShowAddLead(true);
                    setSelectedProducts([]);
                  }}
                  className={`${colors.bg} text-gray-600 px-6 py-3 rounded-lg flex items-center gap-2 hover:opacity-90 whitespace-nowrap`}
                >
                  <Plus size={20} />
                  Add Lead
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {filteredLeads.filter(l => l.status === 'open').map(lead => (
                <div
                  key={lead.id}
                  className="bg-white rounded-xl shadow-md p-6"
                >
                  <div className="flex flex-col lg:flex-row justify-between gap-4">
                    <div className="flex-1 cursor-pointer" onClick={() => setViewingLead(lead)}>
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-xl font-bold hover:text-teal-600 transition">{lead.name}</h3>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            lead.status === 'open'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {lead.status === 'open' ? 'Open' : 'Closed'}
                        </span>
                      </div>
                      <p className="text-gray-600 mb-1"><span className="flex items-center gap-1"><img src={whatsappIcon} className="w-4 h-4" />{lead.phone}</span></p>
                      {lead.instagram && (
                        <p className="text-gray-600 mb-1"><span className="flex items-center gap-1"><img src={instagramIcon} className="w-4 h-4" />{lead.instagram}</span></p>
                      )}
                      {lead.followUpDate && (
                        <p className="text-sm text-yellow-600 mb-2">
                          <Calendar size={13} className="inline mr-1" />Follow up: {new Date(lead.followUpDate).toLocaleDateString()}
                        </p>
                      )}
                      {/* Interest preview */}
                      {lead.interest && (
                        <p className="text-sm text-gray-600 mb-2 italic">
                           {lead.interest.length > 80 ? lead.interest.substring(0, 80) + '...' : lead.interest}
                        </p>
                      )}
                      {lead.interestedProducts?.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {products.filter(p => lead.interestedProducts.includes(p.id)).map(p => (
                            <div key={p.id} className="flex items-center gap-1 px-2 py-1 bg-teal-50 text-teal-700 rounded text-xs">
                              {p.images?.[0] && <img src={p.images[0]} className="w-5 h-5 object-cover rounded" />}
                              {p.name}
                            </div>
                          ))}
                        </div>
                      )}
                      {lead.notes && (
                        <p className="text-sm text-gray-500 italic mt-1"> {lead.notes}</p>
                      )}
                      <p className="text-xs text-teal-500 mt-2">Tap to view details →</p>
                    </div>

                    {lead.status === 'open' && (
                      <div className="flex flex-col gap-2 min-w-[160px]">
                        <button
                          onClick={() => { setLeadCatalogTarget(lead); setLeadCatalogSelected(lead.interestedProducts || []); setShowLeadCatalogPicker(true); }}
                          className="w-full bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 flex items-center justify-center gap-2 text-sm font-medium"
                        >
                          <Send size={15} /> Send Catalog
                        </button>
                        <button
                          onClick={() => { setFollowUpTarget(lead); setShowFollowUpModal(true); }}
                          className="w-full bg-yellow-500 text-white px-4 py-2 rounded-lg hover:bg-yellow-600 flex items-center justify-center gap-2 text-sm font-medium"
                        >
                          <Calendar size={15} className="inline mr-1" />Follow Up
                        </button>
                        <button
                          onClick={() => { setTheyBoughtLeadTarget(lead); setPurchaseSelectedProducts([]); }}
                          className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm font-medium"
                        >
                          <CheckCircle size={15} className="inline mr-1" />They Bought
                        </button>
                        <button
                          onClick={() => convertLeadToCustomer(lead, false)}
                          className="w-full bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 text-sm font-medium"
                        >
                          <XCircle size={15} className="inline mr-1" />Didn't Buy
                        </button>
                       
                        <button
                          onClick={() => { setEditingLead(lead); setShowAddLead(true); setSelectedProducts(lead.interestedProducts || []); }}
                          className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 text-sm font-medium"
                        >
                          <Edit2 size={15} /> Edit
                        </button>
                        <button
                          onClick={() => { if (confirm('Delete this lead?')) setLeads(leads.filter((l) => l.id !== lead.id)); }}
                          className="w-full bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 flex items-center justify-center gap-2 text-sm font-medium"
                        >
                          <Trash2 size={15} /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Closed Leads Collapsible */}
            {filteredLeads.filter(l => l.status !== 'open').length > 0 && (
              <div className="mt-4">
                <button
                  onClick={() => setShowClosedLeads(v => !v)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-gray-100 rounded-xl hover:bg-gray-200 transition text-sm font-medium text-gray-600"
                >
                  <span>Closed Leads ({filteredLeads.filter(l => l.status !== 'open').length})</span>
                  {showClosedLeads ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {showClosedLeads && (
                  <div className="space-y-3 mt-3">
                    {filteredLeads.filter(l => l.status !== 'open').map(lead => (
                      <div key={lead.id} className="bg-white rounded-xl shadow-sm p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 cursor-pointer" onClick={() => setViewingLead(lead)}>
                            <h3 className="font-semibold text-gray-700">{lead.name}</h3>
                            <p className="text-xs text-gray-500">{lead.phone}</p>
                            {lead.interest && <p className="text-xs text-gray-400 italic mt-1">{lead.interest.substring(0, 60)}{lead.interest.length > 60 ? '...' : ''}</p>}
                          </div>
                          <div className="flex items-center gap-2 ml-3">
                            <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs"> Closed</span>
                            <button
                              onClick={() => setLeads(leads.map(l => l.id === lead.id ? { ...l, status: 'open' } : l))}
                              className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs hover:bg-gray-200"
                            >
                              <RefreshCw size={12} className="inline mr-1" />Reopen
                            </button>
                            <button
                              onClick={() => { setEditingLead(lead); setShowAddLead(true); setSelectedProducts(lead.interestedProducts || []); }}
                              className="p-1 hover:bg-gray-100 rounded"
                            >
                              <Edit2 size={14} className="text-teal-600" />
                            </button>
                            <button
                              onClick={() => { if (confirm('Delete this lead?')) setLeads(leads.filter(l => l.id !== lead.id)); }}
                              className="p-1 hover:bg-gray-100 rounded"
                            >
                              <Trash2 size={14} className="text-red-500" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* CUSTOMERS VIEW */}
        {currentView === 'customers' && (
          <>
            <div className="mb-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between flex-wrap">
              <div className="flex-1 w-full sm:w-auto">
                <div className="relative">
                  <Search
                    className="absolute left-3 top-3 text-gray-400"
                    size={20}
                  />
                  <input
                    type="text"
                    placeholder="Search customers..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border rounded-lg"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <select
                  value={filters.status || ''}
                  onChange={(e) =>
                    setFilters({ ...filters, status: e.target.value })
                  }
                  className="px-4 py-3 border rounded-lg bg-white"
                >
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="closed">Closed</option>
                </select>
                
              </div>
            </div>

            <div className="space-y-4">
              {filteredCustomers.map((customer) => (
                <div key={customer.id} className="bg-white rounded-xl shadow-md p-6">
                  <div className="flex flex-col lg:flex-row justify-between gap-4">
                    <div className="flex-1 cursor-pointer" onClick={() => setViewingCustomer(customer)}>
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-xl font-bold hover:text-teal-600 transition">{customer.name}</h3>
                      </div>
                      <p className="text-gray-600 mb-1"><span className="flex items-center gap-1"><img src={whatsappIcon} className="w-4 h-4" />{customer.phone}</span></p>
                      {customer.instagram && <p className="text-gray-600 mb-1"><span className="flex items-center gap-1"><img src={instagramIcon} className="w-4 h-4" />{customer.instagram}</span></p>}
                      {/* Purchased thumbnails preview */}
                      {customer.purchasedProducts?.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {customer.purchasedProducts.map((item, idx) => {
                            const p = products.find(p => p.id === item.productId);
                            return p ? (
                              <div key={idx} className="flex items-center gap-1 px-2 py-1 bg-green-50 text-green-700 rounded text-xs">
                                {p.images?.[0] && <img src={p.images[0]} className="w-5 h-5 object-cover rounded" />}
                                {p.name} ×{item.quantity}
                              </div>
                            ) : item.productName ? (
                              <div key={idx} className="px-2 py-1 bg-green-50 text-green-700 rounded text-xs">{item.productName} ×{item.quantity}</div>
                            ) : null;
                          })}
                        </div>
                      )}
                      <p className="font-bold text-green-600 text-sm mt-2">Total: ₦{customer.totalPurchased?.toLocaleString() || 0}</p>
                      <p className="text-xs text-teal-500 mt-1">Tap to view details →</p>
                      {customer.notes && (
                            <p className="text-xs text-gray-500 italic mt-1 bg-yellow-50 border border-yellow-100 rounded px-2 py-1">
                              📝 {customer.notes}
                            </p>
                          )}
                    </div>
                    <div className="flex flex-col gap-2 min-w-[160px]">
                      <button onClick={() => setAddingPurchaseForCustomer(customer.id)}
                        className="w-full bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 text-sm font-medium">
                        + Add Purchase
                      </button>
                      <button onClick={() => { setLeadCatalogTarget(customer); setLeadCatalogSelected(customer.interestedProducts || []); setShowLeadCatalogPicker(true); }}
                        className="w-full bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 flex items-center justify-center gap-2 text-sm font-medium">
                        <Send size={15} /> Send Catalog
                      </button>
                      <button onClick={() => { setEditingCustomer(customer); setShowAddCustomer(true); setSelectedProducts(customer.interestedProducts || []); }}
                        className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 text-sm font-medium">
                        <Edit2 size={15} /> Edit
                      </button>
                      <button onClick={() => { if (confirm('Delete?')) setCustomers(customers.filter(c => c.id !== customer.id)); }}
                        className="w-full bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 flex items-center justify-center gap-2 text-sm font-medium">
                        <Trash2 size={15} /> Delete
                      </button>
                      <button onClick={() => { setSelectedCustomerForPayment(customer); setShowPaymentModal(true); }}
                        className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center justify-center gap-2 text-sm font-medium">
                        <CreditCard size={15} /> Payment Link
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            
          </>
        )}

        {/* COLLECTIONS VIEW */}
        {currentView === 'orders' && (
          <OrdersView
            orders={orders}
            setOrders={setOrders}
            user={user}
            settings={settings}
            products={products}
          />
        )}
        {currentView === 'collections' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Collections</h2>
              <button
                onClick={() => { setNewCollectionName(''); setShowNewCollectionModal(true); }}
                className={`${colors.bg} text-gray-600 px-6 py-3 rounded-lg flex items-center gap-2`}
              >
                <Plus size={20} />
                New Collection
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {collections.map((collection) => (
                <div
                  key={collection.id}
                  className="bg-white rounded-xl shadow-md p-6"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold mb-1">
                        {collection.name}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {collection.productIds?.length || 0} products
                      </p>
                    </div>
                    {collection.name !== 'General' && (
                      <button
                        onClick={() => {
                          if (window.confirm('Delete this collection?')) {
                            setCollections(
                              collections.filter((c) => c.id !== collection.id)
                            );
                          }
                        }}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 mb-4">
                    {products
                      .filter((p) => collection.productIds?.includes(p.id))
                      .map((p) => (
                        <div key={p.id} className="relative group">
                          <img
                            src={
                              p.images[0] || 'https://via.placeholder.com/100'
                            }
                            alt={p.name}
                            className="w-16 h-16 object-cover rounded"
                          />
                          <button
                            onClick={() => {
                              setCollections(
                                collections.map((c) =>
                                  c.id === collection.id
                                    ? {
                                        ...c,
                                        productIds: c.productIds.filter(
                                          (pid) => pid !== p.id
                                        ),
                                      }
                                    : c
                                )
                              );
                            }}
                            className="absolute -top-1 -right-1 bg-red-500 text-gray-900 rounded-full p-1 opacity-0 group-hover:opacity-100 transition"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                  </div>

                  <button
                    onClick={() => setAddingProductToCollection(collection.id)}
                    className="w-full border-2 border-dashed border-gray-300 rounded-lg py-3 text-gray-500 hover:border-teal-500 hover:text-teal-600 transition"
                  >
                    + Add Product
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS VIEW */}
        {currentView === 'settings' && (
          <div className="bg-white rounded-xl shadow-md p-6 space-y-6">
            <h2 className="text-2xl font-bold mb-4">⚙️ Settings</h2>

            <div>
              <label className="block text-sm font-medium mb-2">
                Store Logo
              </label>
              <div className="flex items-center gap-4">
                {settings.logoUrl && (
                  <div className="relative">
                    <img
                      src={settings.logoUrl}
                      alt="Logo"
                      className="w-20 h-20 object-contain rounded border p-2 bg-white"
                    />
                    <button
                      onClick={() => setSettings({ ...settings, logoUrl: '' })}
                      className="absolute -top-2 -right-2 bg-red-500 text-gray-900 rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600"
                    >
                      ×
                    </button>
                  </div>
                )}
                <div className="flex-1">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const file = e.target.files[0];
                      if (file) {
                        // Convert to base64
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setSettings({ ...settings, logoUrl: reader.result });
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="w-full p-3 border rounded-lg"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    PNG, JPG, or SVG (max 2MB)
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Store Logo
              </label>
              <input
                type="text"
                value={settings.logoUrl || ''}
                onChange={(e) =>
                  setSettings({ ...settings, logoUrl: e.target.value })
                }
                placeholder="https://i.imgur.com/yourlogo.png"
                className="w-full p-3 border rounded-lg"
              />
              <p className="text-xs text-gray-500 mt-1">
                Upload to Imgur and paste URL
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Store Name
              </label>
              <input
                type="text"
                value={settings.storeName}
                onChange={(e) =>
                  setSettings({ ...settings, storeName: e.target.value })
                }
                className="w-full p-3 border rounded-lg"
              />
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-blue-900 mb-2">
                Your Shop URL:
              </p>
              <div className="flex gap-2 items-start">
                <code className="flex-1 px-3 py-2 bg-white rounded text-sm overflow-x-auto break-all min-w-0">
                  {window.location.origin}/#/shop/{user.store_name || 'store'}
                </code>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(
                      `${window.location.origin}/#/shop/${user.store_name}`
                    );
                    alert('Copied!');
                  }}
                  className="px-3 py-2 bg-blue-600 text-gray-900 rounded text-sm whitespace-nowrap flex-shrink-0"
                >
                  Copy
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                WhatsApp Number (with country code)
              </label>
              <input
                type="text"
                value={settings.whatsappNumber}
                onChange={(e) =>
                  setSettings({ ...settings, whatsappNumber: e.target.value })
                }
                placeholder="2348012345678"
                className="w-full p-3 border rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Instagram Handle
              </label>
              <input
                type="text"
                value={settings.instagramHandle}
                onChange={(e) =>
                  setSettings({ ...settings, instagramHandle: e.target.value })
                }
                placeholder="@yourstore"
                className="w-full p-3 border rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                WhatsApp Business Number
              </label>
              <input
                type="text"
                value={settings.whatsappBusinessNumber}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    whatsappBusinessNumber: e.target.value,
                  })
                }
                placeholder="234XXXXXXXXXX"
                className="w-full p-3 border rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                TikTok Handle
              </label>
              <input
                type="text"
                value={settings.tiktokHandle}
                onChange={(e) =>
                  setSettings({ ...settings, tiktokHandle: e.target.value })
                }
                placeholder="@yourstore"
                className="w-full p-3 border rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Your Email Address</label>
              <input
                type="email"
                value={settings.sellerEmail || ''}
                onChange={(e) => setSettings({ ...settings, sellerEmail: e.target.value })}
                placeholder="you@example.com"
                className="w-full p-3 border rounded-lg"
              />
              <p className="text-xs text-gray-500 mt-1">You'll receive new order notifications here</p>
            </div>

            <div className="pt-4 border-t">
              <h3 className="font-bold mb-3">Order Notifications</h3>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.emailNotifications !== false}
                  onChange={(e) => setSettings({ ...settings, emailNotifications: e.target.checked })}
                  className="w-5 h-5 rounded"
                />
                <div>
                  <p className="font-medium text-sm">Email me when a new order comes in</p>
                  <p className="text-xs text-gray-500">Requires your email address above</p>
                </div>
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Paystack Secret Key (for payment links)
              </label>
              <input
                type="password"
                value={settings.paystackSecretKey}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    paystackSecretKey: e.target.value,
                  })
                }
                placeholder="sk_live_..."
                className="w-full p-3 border rounded-lg"
              />
              <p className="text-xs text-gray-500 mt-1">
                Get this from your Paystack dashboard → Settings → API Keys
              </p>
            </div>

            {/* Bank Account Section */}
            <div className="pt-6 border-t">
              <h3 className="text-xl font-bold mb-4">🏦 Bank Account Details</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Bank Name</label>
                  <input type="text" value={settings.bankName || ''} onChange={(e) => setSettings({ ...settings, bankName: e.target.value })} placeholder="e.g., GTBank" className="w-full p-3 border rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Account Name</label>
                  <input type="text" value={settings.bankAccountName || ''} onChange={(e) => setSettings({ ...settings, bankAccountName: e.target.value })} placeholder="e.g., John Doe" className="w-full p-3 border rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Account Number</label>
                  <input type="text" value={settings.bankAccountNumber || ''} onChange={(e) => setSettings({ ...settings, bankAccountNumber: e.target.value })} placeholder="0123456789" className="w-full p-3 border rounded-lg" />
                </div>
              </div>
            </div>

            {/* Shop Customization Section */}
            <div className="pt-6 border-t">
              <h3 className="text-xl font-bold mb-4 text-teal-600">🎨 Shop Customization</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Shop Banner Image
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => setSettings({ ...settings, bannerUrl: reader.result });
                      reader.readAsDataURL(file);
                    }}
                    className="w-full p-2 border rounded-lg text-sm"
                  />
                  <p className="text-xs text-gray-500 mt-1">Recommended: 1200×400px. Max ~2MB.</p>
                  <div className="mt-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.bannerOverlay !== false}
                        onChange={(e) => setSettings({ ...settings, bannerOverlay: e.target.checked })}
                        className="w-4 h-4 rounded"
                      />
                      <span className="text-sm font-medium">Show store name and tagline over banner</span>
                    </label>
                    <p className="text-xs text-gray-500 mt-1 ml-7">Displays your store name on top of the banner image with a dark gradient</p>
                  </div>
                  {settings.bannerUrl && (
                    <div className="mt-2 relative">
                      <img src={settings.bannerUrl} alt="Banner preview" className="w-full h-32 object-cover rounded border" />
                      <button onClick={() => setSettings({ ...settings, bannerUrl: '' })}
                        className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs">
                        <X size={12} />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Brand Color
                  </label>
                  <div className="flex gap-3 items-center">
                    <input
                      type="color"
                      value={settings.brandColor || '#14b8a6'}
                      onChange={(e) =>
                        setSettings({ ...settings, brandColor: e.target.value })
                      }
                      className="h-12 w-20 rounded cursor-pointer"
                    />
                    <input
                      type="text"
                      value={settings.brandColor || '#14b8a6'}
                      onChange={(e) =>
                        setSettings({ ...settings, brandColor: e.target.value })
                      }
                      placeholder="#14b8a6"
                      className="flex-1 p-3 border rounded-lg"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    This color will be used for buttons and accents in your shop
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Shop Tagline
                  </label>
                  <input
                    type="text"
                    value={settings.tagline || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, tagline: e.target.value })
                    }
                    placeholder="e.g., Fashion for Everyone"
                    maxLength={100}
                    className="w-full p-3 border rounded-lg"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Short description shown on your shop (max 100 characters)
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    About Us
                  </label>
                  <textarea
                    value={settings.aboutUs || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, aboutUs: e.target.value })
                    }
                    placeholder="Tell customers about your store..."
                    rows={4}
                    className="w-full p-3 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Shipping Policy
                  </label>
                  <textarea
                    value={settings.shippingPolicy || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        shippingPolicy: e.target.value,
                      })
                    }
                    placeholder="e.g., We deliver within 3-5 business days..."
                    rows={3}
                    className="w-full p-3 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Return Policy
                  </label>
                  <textarea
                    value={settings.returnPolicy || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, returnPolicy: e.target.value })
                    }
                    placeholder="e.g., 7-day return policy on unworn items..."
                    rows={3}
                    className="w-full p-3 border rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-3">FAQ</label>
                  <p className="text-xs text-gray-500 mb-3">Add questions your customers commonly ask. These will appear as a collapsible section in your store.</p>
                  <div className="space-y-3 mb-3">
                    {(settings.faq || []).map((item, idx) => (
                      <div key={idx} className="border rounded-lg p-3 space-y-2 bg-gray-50">
                        <input
                          type="text"
                          value={item.question}
                          onChange={(e) => {
                            const updated = [...(settings.faq || [])];
                            updated[idx] = { ...updated[idx], question: e.target.value };
                            setSettings({ ...settings, faq: updated });
                          }}
                          placeholder="Question e.g. Do you deliver to Abuja?"
                          className="w-full p-2 border rounded text-sm"
                        />
                        <textarea
                          value={item.answer}
                          onChange={(e) => {
                            const updated = [...(settings.faq || [])];
                            updated[idx] = { ...updated[idx], answer: e.target.value };
                            setSettings({ ...settings, faq: updated });
                          }}
                          placeholder="Answer..."
                          rows={2}
                          className="w-full p-2 border rounded text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = (settings.faq || []).filter((_, i) => i !== idx);
                            setSettings({ ...settings, faq: updated });
                          }}
                          className="text-red-500 text-xs hover:text-red-700"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, faq: [...(settings.faq || []), { question: '', answer: '' }] })}
                    className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-teal-400 hover:text-teal-600"
                  >
                    + Add FAQ Item
                  </button>
                </div>
              </div>
            </div>

            {/* Delivery Zones Section */}
            <div className="pt-6 border-t">
              <h3 className="text-xl font-bold mb-4">
                🚚 Delivery Zones & Pricing
              </h3>

              <div className="space-y-3 mb-4">
                {deliveryZones.map((zone, index) => (
                  <div
                    key={index}
                    className="flex gap-2 items-center p-3 bg-gray-50 rounded-lg"
                  >
                    <input
                      type="text"
                      value={zone.name}
                      onChange={(e) => {
                        const updated = [...deliveryZones];
                        updated[index].name = e.target.value;
                        setDeliveryZones(updated);
                      }}
                      placeholder="Zone name (e.g., Lagos Island)"
                      className="flex-1 p-2 border rounded"
                    />
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">₦</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={zone.fee === 0 ? '' : zone.fee}
                        onChange={(e) => {
                          const updated = [...deliveryZones];
                          const raw = e.target.value.replace(/\D/g, '');
                          updated[index].fee = raw === '' ? 0 : parseInt(raw);
                          setDeliveryZones(updated);
                        }}
                        placeholder="0"
                        className="w-28 p-2 border rounded"
                      />
                    </div>
                    <button
                      onClick={() => {
                        setDeliveryZones(
                          deliveryZones.filter((_, i) => i !== index)
                        );
                      }}
                      className="px-3 py-2 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>

              <button
                onClick={() => {
                  setDeliveryZones([...deliveryZones, { name: '', fee: 0 }]);
                }}
                className="w-full px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg hover:border-teal-500 hover:bg-teal-50 text-gray-600 hover:text-teal-600 font-medium"
              >
                + Add Delivery Zone
              </button>

              <p className="text-xs text-gray-500 mt-2">
                Customers will select their delivery zone at checkout
              </p>
            </div>
            <div className="pt-4 border-t">
              <button
                onClick={() => {
                  if (user && user.authId) {
                    supabase.from('settings').upsert([{ user_id: user.authId, data: { ...settings, deliveryZones } }], { onConflict: 'user_id' })
                      .then(() => { setSettingsSaved(true); alert('✅ Settings saved!'); });
                  }
                }}
                className={`w-full ${colors.bg} text-gray-900 py-3 rounded-lg font-bold text-lg hover:opacity-90 mb-6`}
              >
                <Save size={18} className="inline mr-2" />
                Save Settings
              </button>
            </div>

            <div className="pt-4 border-t">
              <h3 className="font-bold mb-2">Subscription Status</h3>
              <p className="text-sm text-gray-600">
                Status:{' '}
                <span
                  className={`font-bold ${
                    user.subscriptionStatus === 'active'
                      ? 'text-green-600'
                      : 'text-yellow-300'
                  }`}
                >
                  {user.subscriptionStatus === 'trial'
                    ? 'Free Trial'
                    : user.subscriptionStatus.toUpperCase()}
                </span>
              </p>
              {user.subscriptionStatus === 'trial' && user.trialStartDate && (
                <p className="text-sm text-gray-600 mt-1">
                  Trial ends:{' '}
                  {new Date(
                    new Date(user.trialStartDate).setDate(
                      new Date(user.trialStartDate).getDate() + 7
                    )
                  ).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {showPaymentModal && selectedCustomerForPayment && (
        <PaymentLinksModal
          customer={selectedCustomerForPayment}
          settings={settings}
          onClose={() => {
            setShowPaymentModal(false);
            setSelectedCustomerForPayment(null);
          }}
          onPaymentLinkCreated={handlePaymentLinkCreated}
        />
      )}

{addingPurchaseForCustomer && (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold">Add Purchase</h2>
          <button onClick={() => { setAddingPurchaseForCustomer(null); setPurchaseSelectedProducts([]); setPurchaseSearch(''); }}><X size={24} /></button>
        </div>
        <input
          type="text"
          placeholder="Search products..."
          value={purchaseSearch}
          onChange={(e) => setPurchaseSearch(e.target.value)}
          className="w-full p-3 border rounded-lg mb-3 text-sm"
          autoFocus
        />
        <p className="text-xs text-gray-500 mb-3">Select products and variants purchased</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-auto flex-1 mb-4">
          {products.filter(p => p.name.toLowerCase().includes(purchaseSearch.toLowerCase())).map(p => {
            const sel = purchaseSelectedProducts.find ? purchaseSelectedProducts.find(s => s.productId === p.id) : null;
            const isSelected = !!sel;
            return (
              <div
                key={p.id}
                onClick={() => {
                  if (isSelected) {
                    setPurchaseSelectedProducts(prev => prev.filter(s => s.productId !== p.id));
                  } else {
                    const defaultVariant = p.variants?.length > 0 ? p.variants[0].combination : null;
                    setPurchaseSelectedProducts(prev => [...prev, { productId: p.id, variantCombination: defaultVariant }]);
                  }
                }}
                className={`border-2 rounded-lg p-2 text-left transition cursor-pointer ${isSelected ? 'border-teal-500 bg-teal-50' : 'border-gray-200 hover:border-gray-300'}`}
              >
                {p.images?.[0]
                  ? <img src={p.images[0]} alt={p.name} className="w-full h-20 object-cover rounded mb-1" />
                  : <div className="w-full h-20 bg-gray-100 rounded mb-1 flex items-center justify-center text-gray-400 text-xs">No Image</div>
                }
                <p className="text-xs font-medium truncate">{p.name}</p>
                <p className="text-xs text-green-600">₦{p.price?.toLocaleString()}</p>
                {isSelected && p.variants?.length > 0 && (
                  <select
                    value={sel.variantCombination || ''}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setPurchaseSelectedProducts(prev =>
                      prev.map(s => s.productId === p.id ? { ...s, variantCombination: e.target.value } : s)
                    )}
                    className="w-full mt-1 p-1 border rounded text-xs bg-white"
                  >
                    {p.variants.map((v, i) => (
                      <option key={i} value={v.combination} disabled={v.quantity === 0}>
                        {v.combination} {v.quantity === 0 ? '(Out of stock)' : `(${v.quantity} left)`}
                      </option>
                    ))}
                  </select>
                )}
                {isSelected && <p className="text-xs text-teal-600 font-bold mt-1">✓</p>}
              </div>
            );
          })}
          {products.filter(p => p.name.toLowerCase().includes(purchaseSearch.toLowerCase())).length === 0 && (
            <p className="col-span-3 text-center text-gray-400 text-sm py-8">No products match "{purchaseSearch}"</p>
          )}
        </div>
        {purchaseSelectedProducts.length > 0 && (
          <div className="p-3 bg-green-50 rounded-lg text-sm mb-3">
            <strong>Total: ₦{purchaseSelectedProducts.reduce((sum, s) => {
              const p = products.find(pr => pr.id === s.productId);
              return sum + (p?.price || 0);
            }, 0).toLocaleString()}</strong>
            <span className="text-gray-600 ml-2">({purchaseSelectedProducts.length} item{purchaseSelectedProducts.length !== 1 ? 's' : ''})</span>
          </div>
        )}
        <button
          onClick={() => {
            if (purchaseSelectedProducts.length === 0) return alert('Select at least one product');
            const orderDate = new Date().toISOString();
            const customer = customers.find(c => c.id === addingPurchaseForCustomer);
            const newPurchases = purchaseSelectedProducts.map(s => {
              const p = products.find(pr => pr.id === s.productId);
              return { productId: s.productId, variantCombination: s.variantCombination, quantity: 1, price: p?.price || 0, orderDate };
            });
            const total = newPurchases.reduce((sum, i) => sum + i.price, 0);
            setCustomers(customers.map(c => c.id === addingPurchaseForCustomer ? {
              ...c,
              purchasedProducts: [...(c.purchasedProducts || []), ...newPurchases],
              totalPurchased: (c.totalPurchased || 0) + total,
              status: 'closed'
            } : c));
            purchaseSelectedProducts.forEach(s => deductStock(s.productId, s.variantCombination, 1));
            const orderId = 'ORD-' + Date.now();
            const socialOrder = {
              id: orderId, source: 'social', orderDate,
              customerName: customer?.name || '', customerPhone: customer?.phone || '',
              customerEmail: customer?.email || '',
              items: purchaseSelectedProducts.map(s => {
                const p = products.find(pr => pr.id === s.productId);
                return { productId: s.productId, name: p?.name || '', price: p?.price || 0, quantity: 1, selectedVariant: s.variantCombination || '', image: p?.images?.[0] || '' };
              }),
              total, status: 'confirmed', paymentStatus: 'social_sale', seenBySeller: true,
            };
            setOrders(prev => [socialOrder, ...prev]);
            if (user?.authId) supabase.from('orders').upsert([{ id: orderId, user_id: user.authId, data: socialOrder }], { onConflict: 'id' });
            setAddingPurchaseForCustomer(null);
            setPurchaseSelectedProducts([]);
            setPurchaseSearch('');
          }}
          className="w-full bg-gradient-to-r from-teal-400 to-yellow-200 text-gray-800 py-3 rounded-lg font-semibold hover:bg-purple-700"
        >
          Confirm Purchase ({purchaseSelectedProducts.length} selected)
        </button>
      </div>
    </div>
  )}

{showInterestedProductsPicker && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">Add Interested Products</h3>
              <button onClick={() => { setShowInterestedProductsPicker(false); setInterestedProductsSearch(''); }}><X size={22} /></button>
            </div>
            <input
              type="text"
              placeholder="Search products..."
              value={interestedProductsSearch}
              onChange={(e) => setInterestedProductsSearch(e.target.value)}
              className="w-full p-3 border rounded-lg mb-3 text-sm"
              autoFocus
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-auto flex-1 mb-4">
              {products
                .filter(p => p.name.toLowerCase().includes(interestedProductsSearch.toLowerCase()))
                .map(p => {
                  const isSelected = selectedProducts.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProducts(prev =>
                        prev.includes(p.id) ? prev.filter(id => id !== p.id) : [...prev, p.id]
                      )}
                      className={`border-2 rounded-xl p-2 text-left transition ${isSelected ? 'border-teal-500 bg-teal-50' : 'border-gray-200 hover:border-gray-300'}`}
                    >
                      {p.images?.[0]
                        ? <img src={p.images[0]} alt={p.name} className="w-full h-24 object-cover rounded-lg mb-2" />
                        : <div className="w-full h-24 bg-gray-100 rounded-lg mb-2 flex items-center justify-center text-gray-400 text-xs">No Image</div>
                      }
                      <p className="text-xs font-semibold truncate">{p.name}</p>
                      <p className="text-xs text-green-600 font-medium">₦{p.price?.toLocaleString()}</p>
                      {isSelected && (
                        <div className="mt-1 flex items-center gap-1 text-teal-600">
                          <CheckCircle size={12} />
                          <span className="text-xs font-bold">Selected</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              {products.filter(p => p.name.toLowerCase().includes(interestedProductsSearch.toLowerCase())).length === 0 && (
                <p className="col-span-3 text-center text-gray-400 text-sm py-8">No products match "{interestedProductsSearch}"</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => { setShowInterestedProductsPicker(false); setInterestedProductsSearch(''); }}
              className="w-full py-3 bg-teal-600 text-white rounded-lg font-semibold hover:bg-teal-700"
            >
              Done ({selectedProducts.length} selected)
            </button>
          </div>
        </div>
      )}

      {showNewCollectionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">New Collection</h2>
              <button onClick={() => setShowNewCollectionModal(false)}><X size={24} /></button>
            </div>
            <div className="space-y-4">
              <input
                type="text"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                placeholder="e.g., Summer Collection"
                className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                autoFocus
              />
              <button
                onClick={() => {
                  if (!newCollectionName.trim()) return;
                  setCollections([...collections, { id: String(Date.now()), name: newCollectionName.trim(), description: '', productIds: [] }]);
                  setShowNewCollectionModal(false);
                  setNewCollectionName('');
                }}
                className={`w-full ${colors.bg} text-gray-700 py-3 rounded-lg font-semibold hover:opacity-90`}
              >
                Create Collection
              </button>
            </div>
          </div>
        </div>
      )}

      {addingProductToCollection && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">Add Product to Collection</h2>
              <button onClick={() => setAddingProductToCollection(null)}><X size={24} /></button>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {products.filter(p => !collections.find(c => c.id === addingProductToCollection)?.productIds?.includes(p.id)).map(p => (
                <button
                  key={p.id}
                  onClick={() => {
                    setCollections(collections.map(c => c.id === addingProductToCollection ? { ...c, productIds: [...(c.productIds || []), p.id] } : c));
                    setAddingProductToCollection(null);
                  }}
                  className="w-full flex items-center gap-3 p-3 border rounded-lg hover:bg-teal-50 hover:border-teal-400 text-left transition"
                >
                  {p.images?.[0] && <img src={p.images[0]} alt={p.name} className="w-12 h-12 object-cover rounded" />}
                  <div>
                    <p className="font-medium">{p.name}</p>
                    <p className="text-sm text-green-600">₦{p.price?.toLocaleString()}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

     

      {/* Send Options Modal */}
      {showSendOptions && pendingSendData && (
        <SendOptionsModal
          settings={settings}
          onClose={() => { setShowSendOptions(false); setPendingSendData(null); }}
          onSendWhatsApp={() => {
            setShowSendOptions(false);
            if (pendingSendData.phone) {
              sendPDFViaWhatsApp(pendingSendData.name, pendingSendData.phone, pendingSendData.interestedProducts);
            } else {
              setSelectedPlatform('whatsapp'); setShowCustomerInput(true); setCustomerChoice(null);
            }
          }}
          onSendWhatsAppBusiness={() => {
            setShowSendOptions(false);
            if (pendingSendData.phone) {
              sendPDFViaWhatsApp(pendingSendData.name, pendingSendData.phone, pendingSendData.interestedProducts);
            } else {
              setSelectedPlatform('whatsapp_business'); setShowCustomerInput(true); setCustomerChoice(null);
            }
          }}
          onSendInstagram={() => {
            setShowSendOptions(false);
            if (pendingSendData.instagram) {
              sendPDFViaInstagram(pendingSendData.name, pendingSendData.instagram, pendingSendData.interestedProducts);
            } else {
              setSelectedPlatform('instagram'); setShowCustomerInput(true); setCustomerChoice(null);
            }
          }}
          onSendTikTok={() => {
            setShowSendOptions(false);
            if (pendingSendData.instagram || pendingSendData.tiktok) {
              sendPDFViaInstagram(pendingSendData.name, pendingSendData.instagram || pendingSendData.tiktok, pendingSendData.interestedProducts);
            } else {
              setSelectedPlatform('tiktok'); setShowCustomerInput(true); setCustomerChoice(null);
            }
          }}
        />
      )}

      {/* Lead Catalog Picker Modal */}
      {showLeadCatalogPicker && leadCatalogTarget && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full max-h-[90vh] overflow-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">Select Products to Send</h2>
              <button onClick={() => { setShowLeadCatalogPicker(false); setLeadCatalogTarget(null); }}><X size={24} /></button>
            </div>
            <p className="text-sm text-gray-500 mb-3">Tap products to select/deselect</p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {products.map(p => (
                <button
                  key={p.id}
                  onClick={() => setLeadCatalogSelected(prev => prev.includes(p.id) ? prev.filter(id => id !== p.id) : [...prev, p.id])}
                  className={`border-2 rounded-lg p-2 text-left transition ${leadCatalogSelected.includes(p.id) ? 'border-teal-500 bg-teal-50' : 'border-gray-200 hover:border-gray-300'}`}
                >
                  {p.images?.[0] && <img src={p.images[0]} alt={p.name} className="w-full h-24 object-cover rounded mb-1" />}
                  <p className="text-xs font-medium truncate">{p.name}</p>
                  <p className="text-xs text-green-600">₦{p.price?.toLocaleString()}</p>
                  {leadCatalogSelected.includes(p.id) && <p className="text-xs text-teal-600 font-bold">✓ Selected</p>}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                if (leadCatalogSelected.length === 0) { alert('Select at least one product'); return; }
                // Merge selected products into the lead's interestedProducts
                const existingProducts = leadCatalogTarget.interestedProducts || [];
                const merged = [...new Set([...existingProducts, ...leadCatalogSelected])];
                setLeads(prev => prev.map(l =>
                  l.id === leadCatalogTarget.id
                    ? { ...l, interestedProducts: merged }
                    : l
                ));
                setShowLeadCatalogPicker(false);
                setPendingSendData({ ...leadCatalogTarget, interestedProducts: leadCatalogSelected });
                setShowSendOptions(true);
              }}
              className="w-full bg-teal-600 text-white py-3 rounded-lg font-semibold hover:bg-teal-700"
            >
              Continue ({leadCatalogSelected.length} selected)
            </button>
          </div>
        </div>
      )}

      {/* Follow Up Modal */}
      {showFollowUpModal && followUpTarget && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold"><Calendar size={15} className="inline mr-1" />Follow Up — {followUpTarget.name}</h2>
              <button onClick={() => { setShowFollowUpModal(false); setFollowUpTarget(null); }}><X size={24} /></button>
            </div>
            <p className="text-sm text-gray-500 mb-4">Choose how to follow up:</p>
            <div className="space-y-3">
              {settings.whatsappNumber && (
                <a href={`https://wa.me/${followUpTarget.phone?.replace(/\D/g,'') || ''}`} target="_blank" rel="noopener noreferrer"
                  className="w-full bg-green-500 text-white px-4 py-3 rounded-lg font-medium hover:bg-green-600 flex items-center justify-center gap-2">
                  <Phone size={14} className="inline mr-1" />WhatsApp
                </a>
              )}
              {settings.whatsappBusinessNumber && (
                <a href={`https://wa.me/${followUpTarget.phone?.replace(/\D/g,'') || ''}`} target="_blank" rel="noopener noreferrer"
                  className="w-full bg-green-700 text-white px-4 py-3 rounded-lg font-medium hover:bg-green-800 flex items-center justify-center gap-2">
                  <Phone size={14} className="inline mr-1" />WhatsApp Business
                </a>
              )}
              {settings.instagramHandle && followUpTarget.instagram && (
                <a href={`https://instagram.com/${followUpTarget.instagram.replace('@','')}`} target="_blank" rel="noopener noreferrer"
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-500 text-white px-4 py-3 rounded-lg font-medium hover:opacity-90 flex items-center justify-center gap-2">
                  📷 Instagram
                </a>
              )}
              {settings.tiktokHandle && (
                <a href={`https://tiktok.com/@${followUpTarget.instagram?.replace('@','') || ''}`} target="_blank" rel="noopener noreferrer"
                  className="w-full bg-gray-200 text-gray-800 px-4 py-3 rounded-lg font-medium hover:bg-gray-300 flex items-center justify-center gap-2">
                  <img src={tiktokIcon} className="inline w-4 h-4 mr-1" />TikTok
                </a>
              )}
              {!settings.whatsappNumber && !settings.whatsappBusinessNumber && !settings.instagramHandle && !settings.tiktokHandle && (
                <p className="text-red-500 text-sm text-center">No contact platforms set up in Settings.</p>
              )}
            </div>
            <button onClick={() => { setShowFollowUpModal(false); setFollowUpTarget(null); }}
              className="w-full mt-4 border-2 border-gray-200 text-gray-600 py-2 rounded-lg hover:bg-gray-50">
              Close
            </button>
          </div>
        </div>
      )}

      {/* Lead Detail Modal */}
      {viewingLead && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-xl font-bold">{viewingLead.name}</h2>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${viewingLead.status === 'open' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                  {viewingLead.status === 'open' ? 'Open' : 'Closed'}
                </span>
              </div>
              <button onClick={() => setViewingLead(null)}><X size={24} /></button>
            </div>

            <div className="space-y-4">
              <div className="text-sm text-gray-600 space-y-1">
                <p><span className="flex items-center gap-1"><img src={whatsappIcon} className="w-4 h-4" />{viewingLead.phone}</span></p>
                {viewingLead.instagram && <p><span className="flex items-center gap-1"><img src={instagramIcon} className="w-4 h-4" />{viewingLead.instagram}</span></p>}
                {viewingLead.followUpDate && <p><Calendar size={13} className="inline mr-1" />Follow up: {new Date(viewingLead.followUpDate).toLocaleDateString()}</p>}
              </div>

              {viewingLead.interest && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm font-semibold text-gray-700 mb-1"> Interest / Requirement</p>
                  <p className="text-sm text-gray-600 whitespace-pre-line">{viewingLead.interest}</p>
                </div>
              )}

              {viewingLead.interestedProducts?.length > 0 && (
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-2">Interested Products</p>
                  <div className="grid grid-cols-2 gap-3">
                    {products.filter(p => viewingLead.interestedProducts.includes(p.id)).map(p => (
                      <button
                        key={p.id}
                        onClick={() => { setViewingLead(null); setViewingProductDetail(p); }}
                        className="border rounded-lg overflow-hidden text-left hover:border-teal-400 hover:shadow transition"
                      >
                        {p.images?.[0]
                          ? <img src={p.images[0]} alt={p.name} className="w-full h-28 object-cover" />
                          : <div className="w-full h-28 bg-gray-100 flex items-center justify-center text-gray-400 text-xs">No Image</div>
                        }
                        <div className="p-2">
                          <p className="text-xs font-semibold truncate">{p.name}</p>
                          <p className="text-xs text-green-600">₦{p.price?.toLocaleString()}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {viewingLead.notes && (
                <div className="bg-yellow-50 rounded-lg p-3">
                  <p className="text-sm font-semibold text-gray-700 mb-1"> Notes</p>
                  <p className="text-sm text-gray-600">{viewingLead.notes}</p>
                </div>
              )}
            </div>

            <button onClick={() => setViewingLead(null)}
              className="w-full mt-4 border-2 border-gray-200 text-gray-600 py-2 rounded-lg hover:bg-gray-50">
              Close
            </button>
          </div>
        </div>
      )}

      {/* Lead Detail Modal */}
      {viewingLead && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-xl font-bold">{viewingLead.name}</h2>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${viewingLead.status === 'open' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                  {viewingLead.status === 'open' ? 'Open' : 'Closed'}
                </span>
              </div>
              <button onClick={() => setViewingLead(null)}><X size={24} /></button>
            </div>

            <div className="space-y-4">
              <div className="text-sm text-gray-600 space-y-1">
                <p><span className="flex items-center gap-1"><img src={whatsappIcon} className="w-4 h-4" />{viewingLead.phone}</span></p>
                {viewingLead.instagram && <p><span className="flex items-center gap-1"><img src={instagramIcon} className="w-4 h-4" />{viewingLead.instagram}</span></p>}
                {viewingLead.followUpDate && <p><Calendar size={13} className="inline mr-1" />Follow up: {new Date(viewingLead.followUpDate).toLocaleDateString()}</p>}
              </div>

              {viewingLead.interest && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm font-semibold text-gray-700 mb-1"> Interest / Requirement</p>
                  <p className="text-sm text-gray-600 whitespace-pre-line">{viewingLead.interest}</p>
                </div>
              )}

              {viewingLead.interestedProducts?.length > 0 && (
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-2"> Interested Products</p>
                  <div className="grid grid-cols-2 gap-3">
                    {products.filter(p => viewingLead.interestedProducts.includes(p.id)).map(p => (
                      <button
                        key={p.id}
                        onClick={() => { setViewingLead(null); setViewingProductDetail(p); }}
                        className="border rounded-lg overflow-hidden text-left hover:border-teal-400 hover:shadow transition"
                      >
                        {p.images?.[0]
                          ? <img src={p.images[0]} alt={p.name} className="w-full h-28 object-cover" />
                          : <div className="w-full h-28 bg-gray-100 flex items-center justify-center text-gray-400 text-xs">No Image</div>
                        }
                        <div className="p-2">
                          <p className="text-xs font-semibold truncate">{p.name}</p>
                          <p className="text-xs text-green-600">₦{p.price?.toLocaleString()}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {viewingLead.notes && (
                <div className="bg-yellow-50 rounded-lg p-3">
                  <p className="text-sm font-semibold text-gray-700 mb-1"> Notes</p>
                  <p className="text-sm text-gray-600">{viewingLead.notes}</p>
                </div>
              )}
            </div>

            <button onClick={() => setViewingLead(null)}
              className="w-full mt-4 border-2 border-gray-200 text-gray-600 py-2 rounded-lg hover:bg-gray-50">
              Close
            </button>
          </div>
        </div>
      )}

      {/* Customer Detail Modal */}
      {viewingCustomer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-xl font-bold">{viewingCustomer.name}</h2>
                
              </div>
              <button onClick={() => setViewingCustomer(null)}><X size={24} /></button>
            </div>
            <div className="space-y-4">
              <div className="text-sm text-gray-600 space-y-1">
                <p><span className="flex items-center gap-1"><img src={whatsappIcon} className="w-4 h-4" />{viewingCustomer.phone}</span></p>
                {viewingCustomer.instagram && <p><span className="flex items-center gap-1"><img src={instagramIcon} className="w-4 h-4" />{viewingCustomer.instagram}</span></p>}
                {viewingCustomer.email && <p><span className="flex items-center gap-1"><Mail size={13} />{viewingCustomer.email}</span></p>}
                <p className="font-bold text-green-600 text-base">Total Spent: ₦{viewingCustomer.totalPurchased?.toLocaleString() || 0}</p>
              </div>
              {viewingCustomer.purchasedProducts?.length > 0 && (() => {
                // Group purchases into orders by orderDate
                const grouped = {};
                viewingCustomer.purchasedProducts.forEach((item, idx) => {
                  const key = item.orderDate || 'unknown';
                  if (!grouped[key]) grouped[key] = [];
                  grouped[key].push({ ...item, _idx: idx });
                });
                const orders = Object.entries(grouped).sort((a, b) => new Date(b[0]) - new Date(a[0]));
                return (
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-3"> Orders ({orders.length})</p>
                    <div className="space-y-4">
                      {orders.map(([date, items], orderIdx) => {
                        const orderTotal = items.reduce((sum, item) => {
                          const p = products.find(pr => pr.id === item.productId);
                          return sum + ((item.price || p?.price || 0) * item.quantity);
                        }, 0);
                        return (
                          <div key={orderIdx} className="border border-gray-200 rounded-lg overflow-hidden">
                            <div className="flex justify-between items-center px-4 py-2 bg-gray-50">
                              <p className="text-xs font-semibold text-gray-600">
                                Order {orders.length - orderIdx} — {date === 'unknown' ? 'Date unknown' : new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </p>
                              <p className="text-xs font-bold text-green-600">₦{orderTotal.toLocaleString()}</p>
                            </div>
                            <div className="grid grid-cols-2 gap-2 p-3">
                              {items.map((item) => {
                                const p = products.find(pr => pr.id === item.productId);
                                return p ? (
                                  <button key={item._idx} onClick={() => { setViewingCustomer(null); setViewingProductDetail(p); }}
                                    className="border rounded-lg overflow-hidden text-left hover:border-teal-400 hover:shadow transition">
                                    {p.images?.[0]
                                      ? <img src={p.images[0]} alt={p.name} className="w-full h-20 object-cover" />
                                      : <div className="w-full h-20 bg-gray-100 flex items-center justify-center text-gray-400 text-xs">No Image</div>}
                                    <div className="p-2">
                                      <p className="text-xs font-semibold truncate">{p.name}</p>
                                      <p className="text-xs text-green-600">₦{(item.price || p.price)?.toLocaleString()} ×{item.quantity}</p>
                                    </div>
                                  </button>
                                ) : (
                                  <div key={item._idx} className="border rounded-lg p-3 bg-gray-50">
                                    <p className="text-xs font-semibold">{item.productName || 'Unknown'}</p>
                                    <p className="text-xs text-green-600">₦{item.price?.toLocaleString()} ×{item.quantity}</p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
              {viewingCustomer.interestedProducts?.length > 0 && (
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-2"> Interested In</p>
                  <div className="flex flex-wrap gap-2">
                    {products.filter(p => viewingCustomer.interestedProducts.includes(p.id)).map(p => (
                      <div key={p.id} className="flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs">
                        {p.images?.[0] && <img src={p.images[0]} className="w-5 h-5 object-cover rounded" />}
                        {p.name}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {viewingCustomer.notes && (
                <div className="bg-yellow-50 rounded-lg p-3">
                  <p className="text-sm font-semibold mb-1"> Notes</p>
                  <p className="text-sm text-gray-600">{viewingCustomer.notes}</p>
                </div>
              )}
            </div>
            <button onClick={() => setViewingCustomer(null)}
              className="w-full mt-4 border-2 border-gray-200 text-gray-600 py-2 rounded-lg hover:bg-gray-50">Close</button>
          </div>
        </div>
      )}

      {/* They Bought - No Product Modal */}
      {theyBoughtLead && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">What did {theyBoughtLead.name} buy?</h2>
              <button onClick={() => setTheyBoughtLead(null)}><X size={24} /></button>
            </div>
            <p className="text-sm text-gray-500 mb-4">This lead has no linked products. Enter what they bought to record the sale.</p>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Product Name</label>
                <input type="text" value={theyBoughtForm.productName}
                  onChange={e => setTheyBoughtForm({ ...theyBoughtForm, productName: e.target.value })}
                  placeholder="e.g., Custom Ankara Dress" className="w-full p-3 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Amount Paid (₦)</label>
                <input type="number" value={theyBoughtForm.price}
                  onChange={e => setTheyBoughtForm({ ...theyBoughtForm, price: e.target.value })}
                  placeholder="e.g., 25000" className="w-full p-3 border rounded-lg" />
              </div>
              <button
                onClick={() => {
                  if (!theyBoughtForm.productName || !theyBoughtForm.price) return alert('Enter product name and price');
                  convertLeadToCustomer(theyBoughtLead, true, theyBoughtForm.productName, theyBoughtForm.price);
                }}
                className="w-full bg-gradient-to-r from-teal-400 to-yellow-200 text-gray-800 py-3 rounded-lg font-semibold hover:bg-green-700">
                Confirm Sale
              </button>
            </div>
          </div>
        </div>
      )}
{/* They Bought - Product Picker */}
{theyBoughtLeadTarget && (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
    <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-bold">What did {theyBoughtLeadTarget.name} buy?</h2>
        <button onClick={() => { setTheyBoughtLeadTarget(null); setPurchaseSelectedProducts([]); setTheyBoughtSearch(''); }}><X size={24} /></button>
      </div>
      <input
        type="text"
        placeholder="Search products..."
        value={theyBoughtSearch}
        onChange={(e) => setTheyBoughtSearch(e.target.value)}
        className="w-full p-3 border rounded-lg mb-3 text-sm"
        autoFocus
      />
      <p className="text-xs text-gray-500 mb-3">Select products and variants purchased</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-auto flex-1 mb-4">
        {products.filter(p => p.name.toLowerCase().includes(theyBoughtSearch.toLowerCase())).map(p => {
          const sel = purchaseSelectedProducts.find(s => s.productId === p.id);
          const isSelected = !!sel;
          return (
            <div
              key={p.id}
              onClick={() => {
                if (isSelected) {
                  setPurchaseSelectedProducts(prev => prev.filter(s => s.productId !== p.id));
                } else {
                  const defaultVariant = p.variants?.length > 0 ? p.variants[0].combination : null;
                  setPurchaseSelectedProducts(prev => [...prev, { productId: p.id, variantCombination: defaultVariant }]);
                }
              }}
              className={`border-2 rounded-lg p-2 text-left transition cursor-pointer ${isSelected ? 'border-teal-500 bg-teal-50' : 'border-gray-200 hover:border-gray-300'}`}
            >
              {p.images?.[0]
                ? <img src={p.images[0]} alt={p.name} className="w-full h-20 object-cover rounded mb-1" />
                : <div className="w-full h-20 bg-gray-100 rounded mb-1 flex items-center justify-center text-gray-400 text-xs">No Image</div>
              }
              <p className="text-xs font-medium truncate">{p.name}</p>
              <p className="text-xs text-green-600">₦{p.price?.toLocaleString()}</p>
              {isSelected && p.variants?.length > 0 && (
                <select
                  value={sel.variantCombination || ''}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setPurchaseSelectedProducts(prev =>
                    prev.map(s => s.productId === p.id ? { ...s, variantCombination: e.target.value } : s)
                  )}
                  className="w-full mt-1 p-1 border rounded text-xs bg-white"
                >
                  {p.variants.map((v, i) => (
                    <option key={i} value={v.combination} disabled={v.quantity === 0}>
                      {v.combination} {v.quantity === 0 ? '(Out of stock)' : `(${v.quantity} left)`}
                    </option>
                  ))}
                </select>
              )}
              {isSelected && <p className="text-xs text-teal-600 font-bold mt-1">✓</p>}
            </div>
          );
        })}
        {products.filter(p => p.name.toLowerCase().includes(theyBoughtSearch.toLowerCase())).length === 0 && (
          <p className="col-span-3 text-center text-gray-400 text-sm py-8">No products match "{theyBoughtSearch}"</p>
        )}
      </div>
      {purchaseSelectedProducts.length > 0 && (
        <div className="p-3 bg-green-50 rounded-lg text-sm mb-3">
          <strong>Total: ₦{purchaseSelectedProducts.reduce((sum, s) => {
            const p = products.find(pr => pr.id === s.productId);
            return sum + (p?.price || 0);
          }, 0).toLocaleString()}</strong>
          <span className="text-gray-600 ml-2">({purchaseSelectedProducts.length} item{purchaseSelectedProducts.length !== 1 ? 's' : ''})</span>
        </div>
      )}
      <button
        onClick={() => {
          if (purchaseSelectedProducts.length === 0) return alert('Select at least one product');
          const lead = theyBoughtLeadTarget;
          const orderDate = new Date().toISOString();
          const purchasedProducts = purchaseSelectedProducts.map(s => {
            const p = products.find(pr => pr.id === s.productId);
            return { productId: s.productId, variantCombination: s.variantCombination, quantity: 1, price: p?.price || 0, orderDate };
          });
          const total = purchasedProducts.reduce((sum, i) => sum + i.price, 0);
          const newCustomer = {
            id: Date.now(), name: lead.name, phone: lead.phone,
            instagram: lead.instagram, tiktok: lead.tiktok, email: lead.email || '',
            contactType: lead.contactType || lead.preferredPlatform || 'whatsapp',
            preferredPlatform: lead.preferredPlatform || lead.contactType || 'whatsapp',
            interestedProducts: lead.interestedProducts,
            purchasedProducts, status: 'closed', totalPurchased: total,
            createdAt: new Date().toISOString()
          };
          setCustomers([newCustomer, ...customers]);
          setLeads(leads.map(l => l.id === lead.id ? { ...l, status: 'closed' } : l));
          purchaseSelectedProducts.forEach(s => deductStock(s.productId, s.variantCombination, 1));
          const orderId = 'ORD-' + Date.now();
          const socialOrder = {
            id: orderId, source: 'social', orderDate,
            customerName: lead.name, customerPhone: lead.phone || '',
            customerEmail: lead.email || '',
            items: purchaseSelectedProducts.map(s => {
              const p = products.find(pr => pr.id === s.productId);
              return { productId: s.productId, name: p?.name || '', price: p?.price || 0, quantity: 1, selectedVariant: s.variantCombination || '', image: p?.images?.[0] || '' };
            }),
            total, status: 'confirmed', paymentStatus: 'social_sale', seenBySeller: true,
          };
          setOrders(prev => [socialOrder, ...prev]);
          if (user?.authId) supabase.from('orders').upsert([{ id: orderId, user_id: user.authId, data: socialOrder }], { onConflict: 'id' });
          setTheyBoughtLeadTarget(null);
          setPurchaseSelectedProducts([]);
          setTheyBoughtSearch('');
        }}
        className="w-full bg-gradient-to-r from-teal-400 to-yellow-200 text-gray-900 py-3 rounded-lg font-semibold hover:bg-green-700"
      >
        Confirm Sale ({purchaseSelectedProducts.length} product{purchaseSelectedProducts.length !== 1 ? 's' : ''})
      </button>
    </div>
  </div>
)}

{/* Customer List Modal — Send to Customer first step */}
{showCustomerInput && !customerChoice && !selectedPlatform && (selectedProducts.length > 0 || !!pendingSendData) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Send to Customer</h2>
              <button onClick={() => { setShowCustomerInput(false); setSelectedPlatform(null); setCustomerChoice(null); setCustomerSearchTerm(''); }}><X size={24} /></button>
            </div>
            <input
              type="text"
              placeholder="Search by name, phone or handle..."
              value={customerSearchTerm}
              onChange={(e) => setCustomerSearchTerm(e.target.value)}
              className="w-full p-3 border rounded-lg mb-3"
            />
            <div className="overflow-auto flex-1 space-y-2">
              <button
                onClick={() => setCustomerChoice('new')}
                className="w-full p-4 border-2 border-teal-400 bg-teal-50 rounded-lg text-left hover:bg-teal-100 transition"
              >
                <div className="font-bold text-teal-700">➕ Add New Customer</div>
                <div className="text-sm text-teal-600">Enter new contact details</div>
              </button>
              {[...customers, ...leads.filter(l => l.status === 'open')]
                .filter(c =>
                  c.name.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                  c.phone?.includes(customerSearchTerm) ||
                  c.instagram?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                  c.tiktok?.toLowerCase().includes(customerSearchTerm.toLowerCase())
                )
                .map(c => (
                  <button
                    key={c.id}
                    onClick={() => {
                      const platform = c.preferredPlatform || c.contactType || (c.phone ? 'whatsapp' : c.instagram ? 'instagram' : c.tiktok ? 'tiktok' : 'whatsapp');
                      const prods = pendingSendData?.interestedProducts || selectedProducts;
                      const merged = [...new Set([...(c.interestedProducts || []), ...prods])];
                      if (customers.find(cu => cu.id === c.id)) {
                        setCustomers(customers.map(cu => cu.id === c.id ? { ...cu, interestedProducts: merged } : cu));
                      } else {
                        setLeads(leads.map(l => l.id === c.id ? { ...l, interestedProducts: merged } : l));
                      }
                      if (platform === 'whatsapp' || platform === 'whatsapp_business') {
                        sendPDFViaWhatsApp(c.name, c.phone, prods);
                      } else if (platform === 'instagram') {
                        sendPDFViaInstagram(c.name, c.instagram, prods);
                      } else if (platform === 'tiktok') {
                        downloadPDF(c.name, prods);
                        window.open(`https://tiktok.com/@${(c.tiktok || c.instagram || '').replace('@', '')}`, '_blank');
                      }
                      setShowCustomerInput(false);
                      setCustomerChoice(null);
                      setSelectedPlatform(null);
                      setCustomerSearchTerm('');
                      setPendingSendData(null);
                      setSelectedProducts([]);
                    }}
                    className="w-full p-4 border rounded-lg hover:border-teal-400 hover:bg-teal-50 text-left transition"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{c.name}</span>
                      {leads.find(l => l.id === c.id) && <span className="text-xs text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full">lead</span>}
                    </div>
                    <div className="text-sm text-gray-600 flex gap-3 flex-wrap mt-1">
                      {c.phone && <span>📱 {c.phone}</span>}
                      {c.instagram && <span>📷 {c.instagram}</span>}
                      {c.tiktok && <span>🎵 {c.tiktok}</span>}
                      {(c.preferredPlatform || c.contactType) && <span className="text-teal-600 capitalize">Prefers: {(c.preferredPlatform || c.contactType).replace('_', ' ')}</span>}
                    </div>
                  </button>
                ))}
              {customers.length === 0 && leads.filter(l => l.status === 'open').length === 0 && (
                <p className="text-center text-gray-400 py-8">No contacts yet. Add a new customer above.</p>
              )}
            </div>
          </div>
        </div>
      )}
      

      

      {showCustomerInput && customerChoice === 'new' && (
        <CustomerInputModal
          onClose={() => { setShowCustomerInput(false); setCustomerChoice(null); }}
          platform={selectedPlatform}
          onSubmit={(customerData) => {
            const prods = pendingSendData?.interestedProducts || selectedProducts;
            const platform = customerData.preferredPlatform || selectedPlatform || 'whatsapp';
            const phone = customerData.whatsappNumber;
            const ig = customerData.instagramHandle;
            const tt = customerData.tiktokHandle;

            // Check for duplicates across leads AND customers (phone, instagram, tiktok)
            const duplicate =
              (phone && (leads.find(l => l.phone === phone) || customers.find(c => c.phone === phone))) ||
              (ig && ig.length > 1 && (leads.find(l => l.instagram === ig) || customers.find(c => c.instagram === ig))) ||
              (tt && tt.length > 1 && (leads.find(l => l.tiktok === tt) || customers.find(c => c.tiktok === tt)));

            if (duplicate) {
              setPendingCustomerData({
                name: customerData.name,
                phone,
                instagram: ig,
                tiktok: tt,
                preferredPlatform: platform,
                interestedProducts: prods,
                _sendAfter: { platform, name: customerData.name, phone, ig, tt, prods }
              });
              setDuplicatePhoneWarning(duplicate);
              return;
            }

            // Create as a lead with contactType set
            const newLead = {
              id: Date.now(),
              name: customerData.name,
              phone: phone || '',
              instagram: ig || '',
              tiktok: tt || '',
              preferredPlatform: platform,
              contactType: platform,
              interest: '',
              interestedProducts: prods,
              status: 'open',
              followUpDate: '',
              notes: '',
              createdAt: new Date().toISOString()
            };
            setLeads([newLead, ...leads]);

            // Send via preferred platform
            if (platform === 'whatsapp' || platform === 'whatsapp_business') {
              sendPDFViaWhatsApp(customerData.name, phone, prods);
            } else if (platform === 'instagram') {
              sendPDFViaInstagram(customerData.name, ig, prods);
            } else if (platform === 'tiktok') {
              downloadPDF(customerData.name, prods);
              window.open(`https://tiktok.com/@${(tt || '').replace('@', '')}`, '_blank');
            }

            setShowCustomerInput(false);
            setCustomerChoice(null);
            setPendingSendData(null);
            setSelectedProducts([]);
          }}
        />
      )}

{/* Duplicate Phone Warning Modal */}
{duplicatePhoneWarning && pendingCustomerData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center">
                <span className="text-2xl">⚠️</span>
              </div>
              <h2 className="text-xl font-bold">Duplicate Phone Number</h2>
            </div>
            
            <p className="text-gray-700 mb-4">
              This phone number already exists for:
            </p>
            
            <div className="bg-gray-50 p-4 rounded-lg mb-4">
              <p className="font-bold">{duplicatePhoneWarning.name}</p>
              <p className="text-sm text-gray-600">📱 {duplicatePhoneWarning.phone}</p>
              {duplicatePhoneWarning.email && (
                <p className="text-sm text-gray-600">📧 {duplicatePhoneWarning.email}</p>
              )}
            </div>
            
            <p className="text-gray-700 mb-4">
              Would you like to <strong>merge</strong> the records or create a <strong>separate</strong> customer?
            </p>
            
            <div className="space-y-2">
              <button
                onClick={() => {
                  // MERGE - update existing record (lead or customer)
                  const existingProducts = duplicatePhoneWarning.interestedProducts || [];
                  const newProducts = pendingCustomerData.interestedProducts || [];
                  const mergedProducts = [...new Set([...existingProducts, ...newProducts])];
                  const isCustomer = customers.find(c => c.id === duplicatePhoneWarning.id);
                  if (isCustomer) {
                    setCustomers(customers.map(c =>
                      c.id === duplicatePhoneWarning.id
                        ? { ...c, instagram: pendingCustomerData.instagram || c.instagram, tiktok: pendingCustomerData.tiktok || c.tiktok, interestedProducts: mergedProducts }
                        : c
                    ));
                  } else {
                    setLeads(leads.map(l =>
                      l.id === duplicatePhoneWarning.id
                        ? { ...l, instagram: pendingCustomerData.instagram || l.instagram, tiktok: pendingCustomerData.tiktok || l.tiktok, interestedProducts: mergedProducts }
                        : l
                    ));
                  }
                  // Send catalog after merge
                  const send = pendingCustomerData._sendAfter;
                  if (send) {
                    if (send.platform === 'whatsapp' || send.platform === 'whatsapp_business') {
                      sendPDFViaWhatsApp(send.name, send.phone, send.prods);
                    } else if (send.platform === 'instagram') {
                      sendPDFViaInstagram(send.name, send.ig, send.prods);
                    } else if (send.platform === 'tiktok') {
                      downloadPDF(send.name, send.prods);
                      window.open(`https://tiktok.com/@${(send.tt || '').replace('@', '')}`, '_blank');
                    }
                  }
                  setDuplicatePhoneWarning(null);
                  setPendingCustomerData(null);
                  setShowAddCustomer(false);
                  setShowCustomerInput(false);
                  setCustomerChoice(null);
                  setSelectedProducts([]);
                }}
                className="w-full bg-green-600 text-gray-900 py-3 rounded-lg font-semibold hover:bg-green-700"
              >
                 Merge & Send
              </button>

              <button
                onClick={() => {
                  // CREATE SEPARATE - Add as new lead
                  const newLead = {
                    id: Date.now(),
                    name: pendingCustomerData.name,
                    phone: pendingCustomerData.phone || '',
                    instagram: pendingCustomerData.instagram || '',
                    tiktok: pendingCustomerData.tiktok || '',
                    preferredPlatform: pendingCustomerData.preferredPlatform || 'whatsapp',
                    contactType: pendingCustomerData.preferredPlatform || 'whatsapp',
                    interestedProducts: pendingCustomerData.interestedProducts || [],
                    status: 'open',
                    interest: '',
                    followUpDate: '',
                    notes: '',
                    createdAt: new Date().toISOString()
                  };
                  setLeads([newLead, ...leads]);
                  // Send catalog
                  const send = pendingCustomerData._sendAfter;
                  if (send) {
                    if (send.platform === 'whatsapp' || send.platform === 'whatsapp_business') {
                      sendPDFViaWhatsApp(send.name, send.phone, send.prods);
                    } else if (send.platform === 'instagram') {
                      sendPDFViaInstagram(send.name, send.ig, send.prods);
                    } else if (send.platform === 'tiktok') {
                      downloadPDF(send.name, send.prods);
                      window.open(`https://tiktok.com/@${(send.tt || '').replace('@', '')}`, '_blank');
                    }
                  }
                  setDuplicatePhoneWarning(null);
                  setPendingCustomerData(null);
                  setShowAddCustomer(false);
                  setShowCustomerInput(false);
                  setCustomerChoice(null);
                  setSelectedProducts([]);
                }}
                className="w-full border-2 border-gray-300 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-50"
              >
                Create Separate & Send
              </button>
              
              <button
                onClick={() => {
                  setDuplicatePhoneWarning(null);
                  setPendingCustomerData(null);
                }}
                className="w-full text-gray-600 py-2 hover:underline"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

{/* FULL Product View Modal */}
      {viewingProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">{viewingProduct.name}</h2>
              <button onClick={() => setViewingProduct(null)}><X size={24} /></button>
            </div>

            <div className="space-y-5">
              {/* Left: Images + Video */}
              <div>
                {viewingProduct.images && viewingProduct.images.length > 0 && (
                  <div className="mb-4">
                    <img
                      src={viewingProduct.images[currentImageIndex]}
                      alt={viewingProduct.name}
                      className="w-full h-64 object-cover rounded-lg mb-2"
                    />
                    {viewingProduct.images.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto mb-2">
                        {viewingProduct.images.map((img, idx) => (
                          <img
                            key={idx}
                            src={img}
                            alt={`${viewingProduct.name} ${idx + 1}`}
                            onClick={() => setCurrentImageIndex(idx)}
                            className={`w-16 h-16 object-cover rounded cursor-pointer flex-shrink-0 ${currentImageIndex === idx ? 'ring-2 ring-teal-500' : ''}`}
                          />
                        ))}
                      </div>
                    )}
                    <button
                      onClick={() => {
                        viewingProduct.images.forEach((img, index) => {
                          const link = document.createElement('a');
                          link.href = img;
                          link.download = `${viewingProduct.name}-${index + 1}.jpg`;
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        });
                      }}
                      className="w-full mt-1 px-4 py-2 bg-yellow-200 text-gray-900 rounded-lg hover:bg-teal-400 flex items-center justify-center gap-2 text-sm"
                    >
                      <Download size={16} /> Download All Images
                    </button>
                  </div>
                )}

                {viewingProduct.videoUrl && (
                  <div className="mb-4">
                    <video src={viewingProduct.videoUrl} controls className="w-full rounded-lg mb-2" />
                    <button
                      onClick={() => {
                        const link = document.createElement('a');
                        link.href = viewingProduct.videoUrl;
                        link.download = `${viewingProduct.name}-video.mp4`;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                      }}
                      className="w-full px-4 py-2 bg-yellow-200 text-gray-900 rounded-lg hover:bg-teal-400 flex items-center justify-center gap-2 text-sm"
                    >
                      <Download size={16} /> Download Video
                    </button>
                  </div>
                )}
              </div>

              {/* Right: All Product Info */}
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Price</p>
                  <p className="text-3xl font-bold text-green-600">₦{viewingProduct.price?.toLocaleString()}</p>
                </div>

                {viewingProduct.description && (
                  <div>
                    <p className="text-sm font-semibold text-gray-600">Description</p>
                    <p className="text-gray-800">{viewingProduct.description}</p>
                  </div>
                )}

                {viewingProduct.attributes?.collection && (
                  <div>
                    <p className="text-sm font-semibold text-gray-600">Collection</p>
                    <p className="text-gray-800">{viewingProduct.attributes.collection}</p>
                  </div>
                )}

                {viewingProduct.variants && viewingProduct.variants.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold text-gray-600 mb-2">Variants & Stock</p>
                    <div className="space-y-1">
                      {viewingProduct.variants.map((variant, idx) => (
                        <div key={idx} className="flex justify-between p-2 bg-gray-50 rounded text-sm">
                          <span>{variant.combination}</span>
                          <span className="font-semibold">Stock: {variant.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {viewingProduct.tags && viewingProduct.tags.length > 0 && (
                  <div>
                    <p className="text-sm font-semibold text-gray-600 mb-2">Tags</p>
                    <div className="flex flex-wrap gap-2">
                      {viewingProduct.tags.map((tag, idx) => (
                        <span key={idx} className="px-2 py-1 bg-teal-100 text-teal-800 rounded text-xs">{tag}</span>
                      ))}
                    </div>
                  </div>
                )}

                {viewingProduct.attributes && Object.entries(viewingProduct.attributes).filter(([k]) => k !== 'collection').length > 0 && (
                  <div>
                    <p className="text-sm font-semibold text-gray-600 mb-2">Attributes</p>
                    <div className="space-y-1">
                      {Object.entries(viewingProduct.attributes).filter(([k]) => k !== 'collection').map(([key, val]) => (
                        <div key={key} className="flex justify-between text-sm">
                          <span className="text-gray-500 capitalize">{key}</span>
                          <span className="font-medium">{val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t">
                  <p className="text-xs text-gray-400">Added: {viewingProduct.createdAt ? new Date(viewingProduct.createdAt).toLocaleDateString() : 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewingProductDetail && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">{viewingProductDetail.name}</h2>
              <button onClick={() => setViewingProductDetail(null)}>
                <X size={24} />
              </button>
            </div>
            
            {/* Images Section with Download */}
            {viewingProductDetail.images && viewingProductDetail.images.length > 0 && (
              <div className="mb-4">
                <div className="flex justify-between items-center mb-2">
                  <p className="text-sm font-semibold text-gray-700">Product Images ({viewingProductDetail.images.length})</p>
                  <button
                    onClick={() => {
                      viewingProductDetail.images.forEach((img, index) => {
                        const link = document.createElement('a');
                        link.href = img;
                        link.download = `${viewingProductDetail.name}-image-${index + 1}.jpg`;
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                      });
                    }}
                    className="px-3 py-1 bg-yellow-200 text-gray-900 rounded text-xs hover:bg-teal-400 flex items-center gap-1"
                  >
                    <Download size={14} />
                    Download All Images
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {viewingProductDetail.images.map((img, index) => (
                    <div key={index} className="relative group">
                      <img 
                        src={img} 
                        alt={`${viewingProductDetail.name} ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      <button
                        onClick={() => {
                          const link = document.createElement('a');
                          link.href = img;
                          link.download = `${viewingProductDetail.name}-${index + 1}.jpg`;
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        }}
                        className="absolute top-2 right-2 p-2 bg-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition"
                      >
                        <Download size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Video Section with Download */}
            {viewingProductDetail.video && (
              <div className="mb-4">
                <div className="flex justify-between items-center mb-2">
                  <p className="text-sm font-semibold text-gray-700">Product Video</p>
                  <button
                    onClick={() => {
                      const link = document.createElement('a');
                      link.href = viewingProductDetail.video;
                      link.download = `${viewingProductDetail.name}-video.mp4`;
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    }}
                    className="px-3 py-1 bg-yellow-200 text-gray-900 rounded text-xs hover:bg-teal-400 flex items-center gap-1"
                  >
                    <Download size={14} />
                    Download Video
                  </button>
                </div>
                <video 
                  src={viewingProductDetail.video} 
                  controls
                  className="w-full rounded-lg"
                />
              </div>
            )}
            
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600">Price</p>
                <p className="text-2xl font-bold text-green-600">₦{viewingProductDetail.price?.toLocaleString()}</p>
              </div>
              
              {viewingProductDetail.description && (
                <div>
                  <p className="text-sm text-gray-600">Description</p>
                  <p className="text-gray-800">{viewingProductDetail.description}</p>
                </div>
              )}
              
              {viewingProductDetail.category && (
                <div>
                  <p className="text-sm text-gray-600">Category</p>
                  <p className="text-gray-800">{viewingProductDetail.category}</p>
                </div>
              )}
              
              {viewingProductDetail.stock !== undefined && (
                <div>
                  <p className="text-sm text-gray-600">Stock</p>
                  <p className="text-gray-800">{viewingProductDetail.stock} units</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Lead Modal */}
      {showAddLead && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-4">
              🎯 {editingLead ? 'Edit Lead' : 'Add New Lead'}
            </h2>
            <form onSubmit={handleAddLead} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name *</label>
                <input
                  type="text"
                  name="name"
                  required
                  defaultValue={editingLead?.name || ''}
                  className="w-full p-3 border rounded-lg"
                  placeholder="e.g., Sarah Johnson"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  WhatsApp Number *
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  defaultValue={editingLead?.phone || ''}
                  className="w-full p-3 border rounded-lg"
                  placeholder="2348012345678"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Instagram Handle (optional)
                </label>
                <input
                  type="text"
                  name="instagram"
                  defaultValue={editingLead?.instagram || ''}
                  className="w-full p-3 border rounded-lg"
                  placeholder="@customer"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Follow-up Date
                </label>
                <input
                  type="date"
                  name="followUpDate"
                  defaultValue={editingLead?.followUpDate || ''}
                  className="w-full p-3 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Interest/Requirement *
                </label>
                <textarea
                  name="interest"
                  required
                  className="w-full p-3 border rounded-lg"
                  rows={3}
                  placeholder="e.g., Looking for baby gifts for 2-year-old, budget ₦15,000"
                ></textarea>
                <p className="text-xs text-gray-500 mt-1">
                  Describe what they want (even if you don't have it yet)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  name="notes"
                  defaultValue={editingLead?.notes || ''}
                  className="w-full p-3 border rounded-lg"
                  rows={2}
                  placeholder="Additional notes..."
                ></textarea>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Interested Products</label>
                {selectedProducts.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {products.filter(p => selectedProducts.includes(p.id)).map(p => (
                      <div key={p.id} className="flex items-center gap-1 bg-teal-50 border border-teal-200 rounded-full px-2 py-1">
                        {p.images?.[0] && <img src={p.images[0]} className="w-5 h-5 rounded-full object-cover" />}
                        <span className="text-xs font-medium text-teal-800">{p.name}</span>
                        <button
                          type="button"
                          onClick={() => setSelectedProducts(prev => prev.filter(id => id !== p.id))}
                          className="text-teal-500 hover:text-teal-700 ml-1"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setShowInterestedProductsPicker(true)}
                  className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-teal-400 hover:text-teal-600 flex items-center justify-center gap-2"
                >
                  <Plus size={16} />
                  {selectedProducts.length > 0 ? `${selectedProducts.length} product${selectedProducts.length !== 1 ? 's' : ''} selected — edit` : 'Add Interested Products'}
                </button>
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddLead(false);
                    setSelectedProducts([]);
                  }}
                  className="flex-1 px-4 py-3 border-2 rounded-lg font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-blue-600 text-gray-900 rounded-lg font-medium hover:bg-blue-700"
                >
                  Add Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      {showAddCustomer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-4">Add New Customer</h2>
            <form onSubmit={handleAddCustomer} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  defaultValue={editingCustomer?.name || ''}
                  className="w-full p-3 border rounded-lg"
                  placeholder="e.g., Sarah Johnson"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  WhatsApp Number *
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  defaultValue={editingCustomer?.phone || ''}
                  className="w-full p-3 border rounded-lg"
                  placeholder="2348012345678"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Instagram Handle (optional)
                </label>
                <input
                  type="text"
                  name="instagram"
                  defaultValue={editingCustomer?.instagram || ''}
                  className="w-full p-3 border rounded-lg"
                  placeholder="@customer"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Email (optional)
                </label>
                <input
                  type="email"
                  name="email"
                  defaultValue={editingCustomer?.email || ''}
                  className="w-full p-3 border rounded-lg"
                  placeholder="customer@email.com"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm font-semibold text-blue-900 mb-2">
                  Selected Products: {selectedProducts.length}
                </p>
                {selectedProducts.length > 0 && (
                  <div className="space-y-1">
                    {products
                      .filter((p) => selectedProducts.includes(p.id))
                      .map((p) => (
                        <p key={p.id} className="text-sm text-blue-800">
                          • {p.name}
                        </p>
                      ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddCustomer(false);
                    setSelectedProducts([]);
                  }}
                  className="flex-1 px-4 py-3 border-2 rounded-lg font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`flex-1 px-4 py-3 ${colors.bg} text-gray-900 rounded-lg font-medium hover:opacity-90`}
                >
                  {editingCustomer ? 'Update Customer' : 'Add Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD/EDIT PRODUCT MODAL - FULL OLD VERSION RESTORED */}
      {showAddProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full my-8">
            <h2 className="text-2xl font-bold mb-4">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h2>
            <form
              onSubmit={handleSubmitProduct}
              className="space-y-4 max-h-[70vh] overflow-y-auto pr-2"
            >
              <div>
                <label className="block text-sm font-medium mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  defaultValue={editingProduct?.name || ''}
                  className="w-full p-3 border rounded-lg"
                  placeholder="e.g., Nike Air Max Sneakers"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Collection *
                </label>
                <div className="flex gap-2">
                  <select
                    name="collection"
                    required
                    defaultValue={editingProduct?.attributes?.collection || ''}
                    className="flex-1 p-3 border rounded-lg"
                    id="collection-select"
                  >
                    <option value="">Select collection</option>
                    {collections.map((col) => (
                      <option key={col.id} value={col.name}>
                        {col.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const name = prompt('Enter new collection name:');
                      if (name && !collections.some((c) => c.name === name)) {
                        const description = prompt(
                          'Enter description (optional):'
                        );
                        const newCol = {
                          id: String(Date.now()),
                          name,
                          description: description || '',
                          productIds: [],
                        };
                        setCollections([...collections, newCol]);
                        // Auto-select the new collection
                        setTimeout(() => {
                          const selectEl =
                            document.getElementById('collection-select');
                          if (selectEl) selectEl.value = newCol.name;
                        }, 100);
                      }
                    }}
                    className={`${colors.bg} text-gray-600 px-4 py-3 rounded-lg whitespace-nowrap`}
                  >
                    + New
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Add more collections in Settings or click "+ New"
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Price (₦) *
                </label>
                <input
                  type="number"
                  name="price"
                  required
                  defaultValue={editingProduct?.price || ''}
                  className="w-full p-3 border rounded-lg"
                  min="0"
                  placeholder="25000"
                />
              </div>

              {/* Tags Section */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium">
                    Product Tags
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const newTag = prompt('Enter new tag name:');
                      if (
                        newTag &&
                        newTag.trim() &&
                        !tags.includes(newTag.trim())
                      ) {
                        setTags([...tags, newTag.trim()]);
                        setProductTags([...productTags, newTag.trim()]);
                      }
                    }}
                    className="text-xs text-teal-600 hover:text-teal-700 font-medium"
                  >
                    + Add New Tag
                  </button>
                </div>
                <div className="border rounded-lg p-3">
                  {tags.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => (
                        <label
                          key={tag}
                          className="inline-flex items-center gap-2 cursor-pointer bg-gray-50 px-3 py-2 rounded border hover:border-teal-500"
                        >
                          <input
                            type="checkbox"
                            checked={productTags.includes(tag)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setProductTags([...productTags, tag]);
                              } else {
                                setProductTags(
                                  productTags.filter((t) => t !== tag)
                                );
                              }
                            }}
                            className="w-4 h-4"
                          />
                          <Tag size={14} />
                          <span className="text-sm">{tag}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">
                      No tags available. Click "+ Add New Tag" to create one.
                    </p>
                  )}
                </div>
              </div>

              {/* Options & Variants Builder */}
              <div className="bg-gray-50 border-2 border-gray-200 rounded-lg p-4">
                <h3 className="text-sm font-semibold mb-3">
                  Product Options & Variants
                </h3>
                <p className="text-xs text-gray-600 mb-4">
                  Create options (like Size, Color) with their values. Variants
                  are auto-generated as combinations.
                </p>

                {productOptions.map((option, optIdx) => (
                  <div
                    key={optIdx}
                    className="bg-white border rounded-lg p-4 mb-3"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <input
                        type="text"
                        value={option.name}
                        onChange={(e) =>
                          updateOptionName(optIdx, e.target.value)
                        }
                        placeholder="Option name (e.g., Size, Color)"
                        className="flex-1 p-2 border rounded font-medium"
                      />
                      {productOptions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeOption(optIdx)}
                          className="p-2 text-yellow-300 hover:bg-yellow-50 rounded"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-medium text-gray-700">
                        Values:
                      </label>
                      {option.values.map((value, valIdx) => (
                        <div key={valIdx} className="flex gap-2">
                          <input
                            type="text"
                            value={value}
                            onChange={(e) =>
                              updateOptionValue(optIdx, valIdx, e.target.value)
                            }
                            placeholder="Value (e.g., Large, Red)"
                            className="flex-1 p-2 border rounded text-sm"
                          />
                          {option.values.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeOptionValue(optIdx, valIdx)}
                              className="p-2 text-gray-400 hover:text-yellow-300 rounded"
                            >
                              <X size={16} />
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addOptionValue(optIdx)}
                        className="text-sm text-teal-600 hover:text-teal-700 font-medium"
                      >
                        + Add {option.name || 'value'}
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addOption}
                  className={`w-full p-3 border-2 border-dashed ${colors.border} ${colors.text} rounded-lg font-medium hover:bg-gray-100 transition flex items-center justify-center gap-2`}
                >
                  <Plus size={18} />
                  Add New Option (e.g., Material, Style)
                </button>
              </div>

              {/* Generated Variants Preview with Stock Input */}
              {productOptions.some(
                (opt) => opt.name && opt.values.some((v) => v)
              ) && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h3 className="text-sm font-semibold mb-2 text-blue-900">
                    Generated Variants (
                    {generateVariants(productOptions).length})
                  </h3>
                  <p className="text-xs text-blue-700 mb-3">
                    Set stock quantity for each variant:
                  </p>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {generateVariants(productOptions).map((variant, idx) => {
                      const existingVariant = editingProduct?.variants?.find(
                        (v) => v.combination === variant.combination
                      );
                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-3 bg-white p-2 rounded"
                        >
                          <span className="text-sm flex-1 font-medium">
                            {variant.combination}
                          </span>
                          <input
                            type="number"
                            name={`qty-${variant.combination}`}
                            defaultValue={existingVariant?.quantity || 0}
                            placeholder="Qty"
                            min="0"
                            className="w-24 p-2 border rounded text-sm"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {attributes.map((attr) => (
                <div key={attr.name}>
                  <label className="block text-sm font-medium mb-1">
                    {attr.name}
                  </label>
                  <input
                    type="text"
                    name={attr.name}
                    defaultValue={editingProduct?.attributes?.[attr.name] || ''}
                    className="w-full p-3 border rounded-lg"
                    placeholder={`e.g., ${attr.name}`}
                  />
                </div>
              ))}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Description
                </label>
                <textarea
                  name="description"
                  defaultValue={editingProduct?.description || ''}
                  className="w-full p-3 border rounded-lg"
                  rows={3}
                  placeholder="Describe your product..."
                ></textarea>
              </div>

              {/* Image Upload with Preview */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Product Images * (up to 5)
                </label>
                {previewImages.length > 0 && (
                  <div className="grid grid-cols-5 gap-2 mb-3">
                    {previewImages.map((img, idx) => (
                      <div key={idx} className="relative aspect-square">
                        <img
                          src={img}
                          alt={`Preview ${idx + 1}`}
                          className="w-full h-full object-cover rounded border"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImages(
                              previewImages.filter((_, i) => i !== idx)
                            )
                          }
                          className="absolute -top-2 -right-2 bg-yellow-300 text-gray-900 rounded-full p-1"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []);
                    const newImages = [];
                    for (const file of files) {
                      try {
                        const img = await handleFileUpload(file, 2);
                        newImages.push(img);
                      } catch (error) {
                        alert(error);
                      }
                    }
                    setPreviewImages(
                      [...previewImages, ...newImages].slice(0, 5)
                    );
                  }}
                  className="w-full p-2 border rounded-lg"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Max 5 images, 2MB each
                </p>
              </div>

              {/* Video Upload with Preview */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Product Video (optional)
                </label>
                {previewVideo && (
                  <div className="mb-3 relative">
                    <video controls className="w-full rounded-lg max-h-60">
                      <source src={previewVideo} />
                    </video>
                    <button
                      type="button"
                      onClick={() => setPreviewVideo('')}
                      className="absolute -top-2 -right-2 bg-yellow-300 text-gray-900 rounded-full p-2"
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  accept="video/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      try {
                        const video = await handleFileUpload(file, 10);
                        setPreviewVideo(video);
                      } catch (error) {
                        alert(error);
                      }
                    }
                  }}
                  className="w-full p-2 border rounded-lg"
                />
                <p className="text-xs text-gray-500 mt-1">Max 10MB</p>
              </div>

              <div className="flex gap-2 mt-6 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddProduct(false);
                    setEditingProduct(null);
                    resetProductForm();
                  }}
                  className="flex-1 px-4 py-3 border-2 rounded-lg font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`flex-1 px-4 py-3 ${colors.bg} text-gray-900 rounded-lg font-medium hover:opacity-90`}
                >
                  {editingProduct ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subscription Paywall */}
      {showPaywall && (
        <SubscriptionPaywall
          onClose={() => setShowPaywall(false)}
          onPayment={handlePayment}
          settings={settings}
          user={user}
        />
      )}

      <div className="w-full py-4 bg-gray-50 text-center border-t border-gray-200 mt-8">
        <div className="flex items-center justify-center gap-2 mb-2">
          <img src={rhyaLogo} alt="RHYA POINT" className="w-8 h-8" />
          <p className="text-[10px] text-gray-400 font-bold tracking-[0.2em] uppercase">
            Produced by{' '}
            <a
              href="https://www.rhyapoint.com"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-gradient-to-r from-teal-400 to-yellow-200 bg-clip-text text-transparent underline hover:opacity-80 transition-opacity"
            >
              RHYA POINT
            </a>
          </p>
        </div>
        <p className="text-[8px] text-gray-300 mt-1">
          Version 5.0.0 • Complete Edition
        </p>
      </div>
    </div>
  );
};

// ===== ORDER CONFIRMED PAGE =====
const OrderConfirmed = () => {
  const params = new URLSearchParams(window.location.search);
  const orderId = params.get('id') || '';
  const phone = params.get('phone') || '';
  const name = params.get('name') || '';
  const total = params.get('total') || '';
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!orderId) { setLoadingOrder(false); return; }
      const { data } = await supabase.from('orders').select('data').eq('id', orderId).single();
      if (data?.data) setOrder(data.data);
      setLoadingOrder(false);
    };
    load();
  }, [orderId]);

  const statusSteps = ['confirmed', 'dispatched', 'delivered'];
  const stepLabels = { confirmed: 'Order Confirmed', dispatched: 'Dispatched', delivered: 'Delivered' };
  const currentStep = order ? statusSteps.indexOf(order.status) : 0;

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-md mx-auto space-y-4 pt-8">
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-green-600" />
          </div>
          <h1 className="text-2xl font-bold mb-1">Order Confirmed!</h1>
          <p className="text-gray-500 text-sm">Your payment was successful</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="text-xs text-gray-500 mb-1">Order ID</p>
          <p className="font-bold text-xl">{orderId}</p>
          {order?.customerEmail && <p className="text-xs text-gray-400 mt-1">A confirmation email has been sent to {order.customerEmail}</p>}
          {total && <p className="font-bold text-green-600 mt-2">Total paid: ₦{parseInt(total).toLocaleString()}</p>}
        </div>
        <div className="bg-white rounded-xl shadow-sm p-5">
          <p className="font-semibold mb-4">Order Status</p>
          {loadingOrder ? (
            <p className="text-sm text-gray-400">Loading...</p>
          ) : (
            <div className="space-y-2">
              {statusSteps.map((step, i) => (
                <div key={step} className={`flex items-center gap-3 p-3 rounded-lg ${i <= currentStep ? 'bg-green-50' : 'bg-gray-50'}`}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${i <= currentStep ? 'bg-green-500' : 'bg-gray-200'}`}>
                    {i <= currentStep ? <CheckCircle size={14} className="text-white" /> : <span className="text-xs text-gray-400">{i + 1}</span>}
                  </div>
                  <div>
                    <p className={`text-sm font-medium ${i <= currentStep ? 'text-green-800' : 'text-gray-400'}`}>{stepLabels[step]}</p>
                    {order?.[`${step}At`] && <p className="text-xs text-gray-400">{new Date(order[`${step}At`]).toLocaleDateString('en-GB')}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-gray-400 mt-3">
            You can check your order status anytime at{' '}
            <a href={`/track-order?id=${orderId}&phone=${encodeURIComponent(phone)}`} className="underline text-blue-600">track-order</a>
            {' '}using your Order ID and phone number.
          </p>
        </div>
        <button onClick={() => navigate(-2)} className="w-full py-3 bg-black text-white rounded-lg font-semibold hover:bg-gray-800">
          Continue Shopping
        </button>
      </div>
    </div>
  );
};

// ===== ORDER TRACKING PAGE =====
const OrderTracking = () => {
  const params = new URLSearchParams(window.location.search);
  const [orderId, setOrderId] = useState(params.get('id') || '');
  const [phone, setPhone] = useState(params.get('phone') || '');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const statusSteps = ['confirmed', 'dispatched', 'delivered'];
  const stepLabels = { confirmed: 'Order Confirmed', dispatched: 'Dispatched', delivered: 'Delivered' };

  const handleTrack = async (id, ph) => {
    const trackId = (id || orderId).trim();
    const trackPhone = (ph || phone).trim();
    if (!trackId || !trackPhone) return setError('Please enter both your Order ID and phone number.');
    setLoading(true); setError(''); setOrder(null);
    const { data, error: dbError } = await supabase.from('orders').select('data').eq('id', trackId).single();
    setLoading(false);
    if (dbError || !data) return setError('Order not found. Please check your Order ID and try again.');
    const found = data.data;
    const phoneClean = trackPhone.replace(/\D/g, '');
    const orderPhoneClean = (found.customerPhone || '').replace(/\D/g, '');
    if (!orderPhoneClean.includes(phoneClean) && !phoneClean.includes(orderPhoneClean)) {
      return setError('Phone number does not match this order.');
    }
    setOrder(found);
  };

  // Auto-load if URL has both params (e.g. clicked link from email)
  useEffect(() => {
    const urlId = params.get('id');
    const urlPhone = params.get('phone');
    if (urlId && urlPhone) handleTrack(urlId, urlPhone);
  }, []);

  const currentStep = order ? statusSteps.indexOf(order.status) : -1;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full">
        <h1 className="text-2xl font-bold mb-2">Track Your Order</h1>
        <p className="text-gray-500 text-sm mb-6">Enter your Order ID and the phone number you used at checkout.</p>
        <div className="space-y-4 mb-6">
          <input type="text" placeholder="Order ID (e.g. ORD-1234567890)" value={orderId}
            onChange={(e) => setOrderId(e.target.value)} className="w-full p-3 border rounded-lg" />
          <input type="tel" placeholder="Phone number used at checkout" value={phone}
            onChange={(e) => setPhone(e.target.value)} className="w-full p-3 border rounded-lg" />
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <button onClick={() => handleTrack()} disabled={loading}
            className="w-full py-3 bg-black text-white rounded-lg font-semibold hover:bg-gray-800 disabled:opacity-50">
            {loading ? 'Looking up...' : 'Track Order'}
          </button>
        </div>
        {order && (
          <div className="space-y-4 border-t pt-4">
            <div className="bg-gray-50 rounded-xl p-4 space-y-1">
              <p className="text-xs text-gray-500">Order</p>
              <p className="font-bold">{order.id}</p>
              <p className="text-sm text-gray-600">{new Date(order.orderDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p className="font-bold text-green-600">₦{order.total?.toLocaleString()}</p>
            </div>
            <div className="space-y-2">
              {statusSteps.map((step, i) => (
                <div key={step} className={`flex items-center gap-3 p-3 rounded-lg ${i <= currentStep ? 'bg-green-50' : 'bg-gray-50'}`}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${i <= currentStep ? 'bg-green-500' : 'bg-gray-200'}`}>
                    {i <= currentStep ? <CheckCircle size={14} className="text-white" /> : <span className="text-xs text-gray-400">{i + 1}</span>}
                  </div>
                  <div>
                    <p className={`text-sm font-medium ${i <= currentStep ? 'text-green-800' : 'text-gray-400'}`}>{stepLabels[step]}</p>
                    {order[`${step}At`] && <p className="text-xs text-gray-400">{new Date(order[`${step}At`]).toLocaleDateString('en-GB')}</p>}
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-1 text-sm">
              {order.items?.map((item, i) => (
                <div key={i} className="flex justify-between">
                  <span>{item.name}{item.selectedVariant ? ` (${item.selectedVariant})` : ''} ×{item.quantity}</span>
                  <span>₦{(item.price * item.quantity).toLocaleString()}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold pt-2 border-t">
                <span>Total</span><span>₦{order.total?.toLocaleString()}</span>
              </div>
            </div>
            <button onClick={() => { setOrder(null); setOrderId(''); setPhone(''); setError(''); }}
              className="w-full py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50">
              Track another order
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ===== MAIN APP WITH ROUTING =====
const AppWithRouting = () => {
  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);
  const [cart, setCart] = useState([]);
  const [settings, setSettings] = useState({});
  const [deliveryZones, setDeliveryZones] = useState([]);

  // Load products on mount
  useEffect(() => {
    const loadProducts = async () => {
      // HashRouter puts path in window.location.hash e.g. /#/shop/my-store
      const hashPath = window.location.hash.replace('#', '');
      const urlParts = (hashPath || window.location.pathname).split('/');
      const storeSlug = urlParts[urlParts.indexOf('shop') + 1];

      if (!storeSlug) return;

      // Find the user who owns this store
      const { data: allUsers } = await supabase.from('app_user').select('user_id, data');
      const storeUser = allUsers?.find(u => u.data?.store_name === storeSlug);

      if (!storeUser) return;

      const userId = storeUser.user_id;

      // Load only this store's products
      const { data } = await supabase.from('products').select('data').eq('user_id', userId);
      if (data && data.length > 0) {
        setProducts(data.map((p) => p.data));
      }

      // Load collections
      const { data: collectionsData } = await supabase
        .from('collections')
        .select('data')
        .eq('user_id', userId)
        .maybeSingle();
      if (collectionsData?.data) {
        const loaded = Array.isArray(collectionsData.data) ? collectionsData.data : [];
        setCollections(loaded);
      }

      // Load store name from app_user
      const { data: userRow } = await supabase.from('app_user').select('data').eq('user_id', userId).single();

      // Load settings from settings table
      const { data: settingsRow } = await supabase.from('settings').select('data').eq('user_id', userId).single();

      const userData = userRow?.data || {};
      const settingsData = settingsRow?.data || {};

      setSettings({
        storeName: settingsData.storeName || userData.storeName || '',
        logoUrl: settingsData.logoUrl || userData.logoUrl || '',
        bannerUrl: settingsData.bannerUrl || '',
        brandColor: settingsData.brandColor || '#14b8a6',
        tagline: settingsData.tagline || '',
        aboutUs: settingsData.aboutUs || '',
        shippingPolicy: settingsData.shippingPolicy || '',
        returnPolicy: settingsData.returnPolicy || '',
        bankName: settingsData.bankName || '',
        bankAccountName: settingsData.bankAccountName || '',
        bankAccountNumber: settingsData.bankAccountNumber || '',
        whatsappNumber: settingsData.whatsappNumber || userData.phone || '',
        instagramHandle: settingsData.instagramHandle || '',
        tiktokHandle: settingsData.tiktokHandle || '',
        sellerEmail: settingsData.sellerEmail || '',
        faq: settingsData.faq || [],
        paystackPublicKey: settingsData.paystackPublicKey || '',
      });

      const zones = settingsData.deliveryZones || userData.deliveryZones;
      if (zones && zones.length > 0) {
        setDeliveryZones(zones);
      }
    };
    loadProducts();
  }, []);

  const handleAddToCart = (product) => {
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      setCart(
        cart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
    alert(`${product.name} added to cart!`);
  };

  const handleUpdateCart = (productId, quantity) => {
    setCart(
      cart.map((item) => (item.id === productId ? { ...item, quantity } : item))
    );
  };

  const handleRemoveFromCart = (productId) => {
    setCart(cart.filter((item) => item.id !== productId));
  };

  const handlePlaceOrder = async (orderData) => {
    if (!window.PaystackPop) { alert('Payment system not loaded. Please refresh and try again.'); return; }
    if (!settings.paystackPublicKey) { alert('Store payment is not configured yet. Please contact the seller.'); return; }
    const orderId = 'ORD-' + Date.now();
    const handler = window.PaystackPop.setup({
      key: settings.paystackPublicKey,
      email: orderData.email || orderData.phone.replace(/\D/g,'') + '@order.app',
      amount: orderData.total * 100,
      currency: 'NGN',
      ref: orderId,
      onClose: () => {},
      callback: async (response) => {
        const order = {
          id: orderId, source: 'storefront',
          orderDate: new Date().toISOString(),
          customerName: orderData.name, customerPhone: orderData.phone,
          customerEmail: orderData.email || '', deliveryAddress: orderData.address,
          zone: orderData.zone,
          items: orderData.items.map(item => ({
            productId: item.id, name: item.name, price: item.price,
            quantity: item.quantity, selectedVariant: item.selectedVariant || '',
            image: item.images?.[0] || '',
          })),
          subtotal: orderData.subtotal, deliveryFee: orderData.deliveryFee,
          total: orderData.total, status: 'confirmed',
          confirmedAt: new Date().toISOString(),
          paymentStatus: 'paid', paystackRef: response.reference, seenBySeller: false,
        };
        const hashPath = window.location.hash.replace('#', '');
        const urlParts = (hashPath || window.location.pathname).split('/');
        const shopIndex = urlParts.indexOf('shop');
        const storeSlug = shopIndex !== -1 ? urlParts[shopIndex + 1] : '';
        const { data: allUsers } = await supabase.from('app_user').select('user_id, data');
        const storeUser = allUsers?.find(u => u.data?.store_name === storeSlug);
        if (storeUser) {
          const sellerId = storeUser.user_id;
          await supabase.from('orders').insert([{ id: orderId, user_id: sellerId, data: order }]);
          // Deduct stock per variant
          const { data: allProds } = await supabase.from('products').select('id, data').eq('user_id', sellerId);
          for (const item of orderData.items) {
            const prodRow = allProds?.find(p => String(p.id) === String(item.id));
            if (prodRow?.data) {
              const prod = prodRow.data;
              let updatedProd;
              if (prod.variants?.length > 0 && item.selectedVariant) {
                updatedProd = {
                  ...prod,
                  variants: prod.variants.map(v =>
                    v.combination === item.selectedVariant
                      ? { ...v, quantity: Math.max(0, (v.quantity || 0) - item.quantity) }
                      : v
                  ),
                };
                updatedProd.stock = updatedProd.variants.reduce((sum, v) => sum + (v.quantity || 0), 0);
              } else {
                updatedProd = { ...prod, stock: Math.max(0, (prod.stock || 0) - item.quantity) };
              }
              await supabase.from('products').upsert([{ id: String(item.id), user_id: sellerId, data: updatedProd }], { onConflict: 'id' });
            }
          }
          // Email seller
          const { data: settingsRow } = await supabase.from('settings').select('data').eq('user_id', sellerId).single();
          const sellerSettings = settingsRow?.data || {};
          const itemsList = order.items.map(i => `${i.name}${i.selectedVariant ? ' (' + i.selectedVariant + ')' : ''} x${i.quantity} - ₦${(i.price * i.quantity).toLocaleString()}`).join('\n');
          if (sellerSettings.emailNotifications !== false && sellerSettings.sellerEmail) {
            try {
              await window.emailjs.send(EMAILJS_SERVICE_ID, 'seller_new_order', {
                order_id: orderId, customer_name: order.customerName,
                customer_phone: order.customerPhone, customer_email: order.customerEmail || 'N/A',
                delivery_address: order.deliveryAddress, zone: order.zone,
                items_list: itemsList, subtotal: order.subtotal.toLocaleString(),
                delivery_fee: order.deliveryFee.toLocaleString(), total: order.total.toLocaleString(),
                paystack_ref: response.reference, to_email: sellerSettings.sellerEmail,
              }, EMAILJS_PUBLIC_KEY);
            } catch (e) { console.error('Seller email failed:', e); }
          }
          // Email customer
          if (order.customerEmail) {
            const trackingUrl = `${window.location.origin}/#/track-order?id=${orderId}&phone=${encodeURIComponent(order.customerPhone)}`;
            try {
              await window.emailjs.send(EMAILJS_SERVICE_ID, 'customer_order_update', {
                order_id: orderId, customer_name: order.customerName,
                subject_line: 'is confirmed!',
                main_message: 'Your payment was successful. Thank you for your order!',
                items_section: 'Items:\n' + itemsList,
                total_section: 'Total paid: ₦' + order.total.toLocaleString(),
                tracking_url: trackingUrl, to_email: order.customerEmail,
              }, EMAILJS_PUBLIC_KEY);
            } catch (e) { console.error('Customer email failed:', e); }
          }
        }
        setCart([]);
        const hashBase = window.location.hash.replace('#', '').split('/checkout')[0];
        window.location.href = `${window.location.origin}/#${hashBase}/order-confirmed?id=${orderId}&phone=${encodeURIComponent(orderData.phone)}&name=${encodeURIComponent(orderData.name)}&total=${orderData.total}`;
      }
    });
    handler.openIframe();
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* Storefront Routes */}
        <Route
          path="/shop/:storeName"
          element={
            <StorefrontHome
              products={products}
              collections={collections}
              onAddToCart={handleAddToCart}
              cart={cart}
              settings={settings}
              deliveryZones={deliveryZones}
            />
          }
        />
        <Route
          path="/product/:id"
          element={
            <ProductDetail products={products} onAddToCart={handleAddToCart} />
          }
        />
        <Route
          path="/cart"
          element={
            <ShoppingCart
              cart={cart}
              onUpdateCart={handleUpdateCart}
              onRemoveFromCart={handleRemoveFromCart}
            />
          }
        />
        <Route
          path="/checkout"
          element={
            <Checkout
              cart={cart}
              deliveryZones={deliveryZones}
              onPlaceOrder={handlePlaceOrder}
            />
          }
        />

        {/* Seller Dashboard (default) */}
        <Route path="/" element={<SellerCatalogApp />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppWithRouting;
