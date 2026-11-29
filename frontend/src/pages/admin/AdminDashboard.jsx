import { useCallback, useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Tags,
  Layers,
  ShoppingBag,
  Users,
  Star,
  Settings,
  ExternalLink,
  ArrowUpRight,
  LogOut,
  Menu,
  X,
  Plus,
  RefreshCw,
  IndianRupee,
  TrendingUp,
  ShoppingCart,
  UserRound,
  Boxes,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  CreditCard,
  BarChart3,
  Activity,
  Image as ImageIcon,
  Search,
  Filter,
  ShieldCheck,
  Eye,
  ArrowDownRight,
  Sparkles,
  ChevronRight
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import { useAuth } from "../../context/AuthContext";
import {
  getDashboardAnalytics,
  getSalesAnalytics,
  getOrderAnalytics,
  getProductAnalytics,
  getCustomerAnalytics,
  getReviewAnalytics,
} from "../../services/adminAnalytics";

import "./AdminDashboard.css";

const navItems = [
  { name: "Overview", description: "Executive BI dashboard", icon: LayoutDashboard, path: "/admin/dashboard" },
  { name: "Categories", description: "Manage product categories", icon: Tags, path: "/admin/categories" },
  { name: "Subcategories", description: "Organize collections", icon: Layers, path: "/admin/subcategories" },
  { name: "Products", description: "Manage catalog & pricing", icon: Package, path: "/admin/products" },
  { name: "Product Images", description: "Manage media & galleries", icon: ImageIcon, path: "/admin/product-images" },
  { name: "Orders", description: "Track & process orders", icon: ShoppingBag, path: "/admin/orders" },
  { name: "Customers", description: "Client accounts & profiles", icon: Users, path: "/admin/customers" },
  { name: "Reviews", description: "Moderate client feedback", icon: Star, path: "/admin/reviews" },
  { name: "Settings", description: "Store preferences & security", icon: Settings, path: "/admin/settings" },
];

const GOLD_PALETTE = ["#C6A75E", "#171717", "#A88945", "#777777", "#E6D3A0", "#3E382E", "#B8A375"];

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const number = (value) =>
  new Intl.NumberFormat("en-IN").format(Number(value) || 0);

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const unwrap = (result) =>
  result.status === "fulfilled" ? result.value?.data : null;

const chartTooltipStyle = {
  backgroundColor: "#0B0B0B",
  border: "1px solid #C6A75E",
  borderRadius: "8px",
  color: "#FFFFFF",
  fontSize: "12px",
  padding: "10px 14px",
  boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
};

function SectionHeader({ badge, title, subtitle, action }) {
  return (
    <div className="elan-section-head">
      <div className="elan-section-head__text">
        {badge && <span className="elan-badge">{badge}</span>}
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action && <div className="elan-section-head__action">{action}</div>}
    </div>
  );
}

function EmptyChart({ message = "No data recorded for this section yet." }) {
  return (
    <div className="elan-empty-state">
      <div className="elan-empty-state__icon">
        <Activity size={22} />
      </div>
      <p>{message}</p>
    </div>
  );
}

function MetricCard({ title, value, subtitle, icon: Icon, accent = "gold", tag }) {
  return (
    <div className={`elan-kpi-card elan-kpi-card--${accent}`}>
      <div className="elan-kpi-card__glow" />
      <div className="elan-kpi-card__header">
        <span className="elan-kpi-card__title">{title}</span>
        <span className="elan-kpi-card__icon">
          <Icon size={18} strokeWidth={1.8} />
        </span>
      </div>
      <div className="elan-kpi-card__body">
        <strong className="elan-kpi-card__value">{value}</strong>
        {tag && <span className="elan-kpi-card__tag">{tag}</span>}
      </div>
      {subtitle && <span className="elan-kpi-card__subtitle">{subtitle}</span>}
    </div>
  );
}

function StatusPill({ value }) {
  const raw = String(value || "unknown").toLowerCase().replaceAll("_", " ");
  let variant = "default";
  if (["delivered", "paid", "approved", "completed", "active"].includes(raw)) variant = "success";
  else if (["pending", "processing", "shipped"].includes(raw)) variant = "warning";
  else if (["cancelled", "failed", "unpaid", "out of stock"].includes(raw)) variant = "danger";
  else if (["low stock"].includes(raw)) variant = "alert";

  return (
    <span className={`elan-status-pill elan-status-pill--${variant}`}>
      <span className="elan-status-pill__dot" />
      {raw}
    </span>
  );
}

function SkeletonDashboard() {
  return (
    <div className="elan-skeleton-container">
      <div className="elan-skeleton elan-skeleton--bar" style={{ height: "40px", width: "280px" }} />
      <div className="elan-skeleton-grid">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="elan-skeleton elan-skeleton--card" />
        ))}
      </div>
      <div className="elan-skeleton-row">
        <div className="elan-skeleton elan-skeleton--chart-large" />
        <div className="elan-skeleton elan-skeleton--chart-small" />
      </div>
    </div>
  );
}

function AdminAnalytics() {
  const [analytics, setAnalytics] = useState({
    dashboard: null,
    sales: null,
    orders: null,
    products: null,
    customers: null,
    reviews: null,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  // UI state for chart tab: "daily" vs "monthly"
  const [salesView, setSalesView] = useState("daily");
  // Order search/filter
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");

  const loadAnalytics = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const results = await Promise.allSettled([
        getDashboardAnalytics(),
        getSalesAnalytics(),
        getOrderAnalytics(),
        getProductAnalytics(),
        getCustomerAnalytics(),
        getReviewAnalytics(),
      ]);

      const next = {
        dashboard: unwrap(results[0]),
        sales: unwrap(results[1]),
        orders: unwrap(results[2]),
        products: unwrap(results[3]),
        customers: unwrap(results[4]),
        reviews: unwrap(results[5]),
      };

      setAnalytics(next);
      setLastUpdated(new Date());

      if (!next.dashboard) {
        setError("Primary dashboard metrics could not be loaded. Please ensure your admin token is active.");
      } else if (results.some((result) => result.status === "rejected")) {
        setError("Some analytics modules were partially unavailable. Loaded sections are rendered below.");
      }
    } catch {
      setError("Unable to connect to analytics services. Please check network and retry.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  // Extract raw backend structures safely
  const d = analytics.dashboard || {};
  const revenue = d.revenue || {};
  const ordersSummary = d.orders || {};
  const productsSummary = d.products || {};
  const customersSummary = d.customers || {};
  const reviewsSummary = d.reviews || {};

  const sales = analytics.sales || {};
  const orderData = analytics.orders || {};
  const productData = analytics.products || {};
  const customerData = analytics.customers || {};
  const reviewData = analytics.reviews || {};

  const dailySales = sales.daily_sales || sales.daily_revenue || [];
  const monthlySales = sales.monthly_sales || [];
  const orderStatuses = orderData.order_status_breakdown || [];
  const paymentMethods = orderData.payment_method_breakdown || [];
  const paymentStatuses = orderData.payment_status_breakdown || [];
  const bestProducts = productData.best_selling_products || [];
  const topRevenueProducts = productData.top_revenue_products || [];
  const categoryPerformance = productData.category_performance || [];
  const topCustomers = customerData.top_customers || [];
  const recentOrders = orderData.recent_orders || [];
  const recentReviews = reviewData.recent_reviews || [];
  const ratingBreakdown = reviewData.rating_breakdown || [];

  const stock = productData.stock_summary || {};
  const customerSummary = customerData.summary || {};
  const orderSummary = orderData.summary || {};
  const reviewSummary = reviewData.summary || {};

  // Computed values
  const pendingOrdersCount = ordersSummary.pending ??
    orderStatuses.find((s) => s.status?.toLowerCase() === "pending")?.count ?? 0;
  const deliveredOrdersCount = ordersSummary.delivered ??
    orderStatuses.find((s) => s.status?.toLowerCase() === "delivered")?.count ?? 0;
  const lowStockCount = stock.low_stock ?? productsSummary.low_stock ?? 0;
  const aovValue = orderSummary.average_order_value ?? sales.average_order_value ?? 0;

  // Decide sales chart data based on user toggle
  const hasDaily = dailySales.length > 0;
  const hasMonthly = monthlySales.length > 0;
  const activeSalesData = (salesView === "daily" && hasDaily) ? dailySales : (hasMonthly ? monthlySales : dailySales);
  const salesDateKey = (salesView === "daily" && hasDaily) ? "date" : (hasMonthly ? "month" : "date");
  const salesValueKey = "revenue";

  const productChartData = bestProducts.slice(0, 6).map((item) => ({
    name: item.product_name || item.product__name || "Product",
    units: Number(item.units_sold || 0),
  }));

  const orderChartData = orderStatuses.map((item) => ({
    name: String(item.status || "Other").replaceAll("_", " "),
    value: Number(item.count || 0),
  }));

  const paymentChartData = paymentMethods.map((item) => ({
    name: String(item.payment_method || "Other").toUpperCase(),
    value: Number(item.count || 0),
  }));

  const ratingChartData = ratingBreakdown.map((item) => ({
    name: `${item.rating} Star`,
    value: Number(item.count || 0),
  }));

  // Client filtered orders
  const filteredOrders = useMemo(() => {
    return recentOrders.filter((order) => {
      const matchSearch =
        !orderSearch ||
        String(order.order_number || order.id || "").toLowerCase().includes(orderSearch.toLowerCase()) ||
        String(order.full_name || "").toLowerCase().includes(orderSearch.toLowerCase());

      const matchStatus =
        orderStatusFilter === "all" ||
        String(order.status || "").toLowerCase() === orderStatusFilter.toLowerCase();

      return matchSearch && matchStatus;
    });
  }, [recentOrders, orderSearch, orderStatusFilter]);

  const formattedLastUpdated = lastUpdated
    ? lastUpdated.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : "—";

  if (loading) {
    return (
      <section className="elan-analytics-wrapper">
        <div className="elan-loading-banner">
          <RefreshCw size={18} className="elan-spin" />
          <span>Synchronizing ÉLAN Business Intelligence data...</span>
        </div>
        <SkeletonDashboard />
      </section>
    );
  }

  return (
    <section className="elan-analytics-wrapper">
      {/* POWER BI CONTROLS RIBBON */}
      <div className="elan-bi-toolbar">
        <div className="elan-bi-toolbar__meta">
          <div className="elan-bi-live-indicator">
            <span className="elan-bi-pulse" />
            <strong>LIVE STORE ANALYTICS</strong>
          </div>
          <span className="elan-bi-divider">|</span>
          <span className="elan-bi-timestamp">Synced at: {formattedLastUpdated}</span>
        </div>

        <div className="elan-bi-toolbar__actions">
          <button
            type="button"
            className="elan-btn elan-btn--ghost"
            onClick={() => loadAnalytics(true)}
            disabled={refreshing}
            title="Refresh analytics data"
          >
            <RefreshCw size={15} className={refreshing ? "elan-spin" : ""} />
            {refreshing ? "Updating..." : "Refresh Intelligence"}
          </button>
        </div>
      </div>

      {error && (
        <div className="elan-alert-banner" role="alert">
          <AlertTriangle size={18} />
          <span>{error}</span>
          <button type="button" onClick={() => loadAnalytics(true)} className="elan-alert-retry">
            Retry Now
          </button>
        </div>
      )}

      {/* 1. EXECUTIVE KPI OVERVIEW (8 CARDS AS REQUESTED) */}
      <div className="elan-kpi-container">
        <SectionHeader
          badge="POWER BI EXECUTIVE SUMMARY"
          title="Core Store Performance"
          subtitle="Real-time synchronized key performance indicators"
        />

        <div className="elan-kpi-grid">
          <MetricCard
            title="Total Revenue"
            value={currency(revenue.all_time ?? revenue.total ?? orderSummary.total_revenue)}
            subtitle={`This month: ${currency(revenue.this_month)}`}
            icon={IndianRupee}
            accent="gold"
          />
          <MetricCard
            title="Total Orders"
            value={number(ordersSummary.total ?? orderSummary.total_orders)}
            subtitle={`${number(ordersSummary.today ?? orderSummary.today_orders)} orders recorded today`}
            icon={ShoppingCart}
            accent="dark"
          />
          <MetricCard
            title="Total Customers"
            value={number(customersSummary.total ?? customerSummary.total_customers)}
            subtitle={`${number(customerSummary.new_customers_this_month)} new registered this month`}
            icon={UserRound}
            accent="gold"
          />
          <MetricCard
            title="Total Products"
            value={number(productsSummary.total ?? stock.total_products)}
            subtitle={`${number(productsSummary.active ?? stock.active_products)} active in catalog`}
            icon={Boxes}
            accent="dark"
          />
          <MetricCard
            title="Pending Orders"
            value={number(pendingOrdersCount)}
            subtitle="Orders currently awaiting fulfillment"
            icon={Clock3}
            accent="gold"
          />
          <MetricCard
            title="Delivered Orders"
            value={number(deliveredOrdersCount)}
            subtitle="Completed & verified shipments"
            icon={CheckCircle2}
            accent="dark"
          />
          <MetricCard
            title="Low Stock Products"
            value={number(lowStockCount)}
            subtitle={`${number(stock.out_of_stock ?? productsSummary.out_of_stock)} completely out of stock`}
            icon={AlertTriangle}
            accent={lowStockCount > 0 ? "gold" : "dark"}
          />
          <MetricCard
            title="Average Order Value"
            value={currency(aovValue)}
            subtitle="Estimated average transaction value"
            icon={TrendingUp}
            accent="gold"
          />
        </div>
      </div>

      {/* 2. SALES ANALYTICS (POWER BI STYLE) */}
      <div className="elan-analytics-section" id="sales-intelligence">
        <SectionHeader
          badge="FINANCIAL REVENUE"
          title="Sales Performance & Revenue Trajectory"
          subtitle="Interactive trajectory of net store revenue"
          action={
            <div className="elan-tab-pills">
              <button
                type="button"
                className={`elan-tab-pill ${salesView === "daily" ? "is-active" : ""}`}
                onClick={() => setSalesView("daily")}
              >
                Daily Trend
              </button>
              <button
                type="button"
                className={`elan-tab-pill ${salesView === "monthly" ? "is-active" : ""}`}
                onClick={() => setSalesView("monthly")}
              >
                Monthly Trend
              </button>
            </div>
          }
        />

        <div className="elan-grid-row elan-grid-row--70-30">
          <article className="elan-panel elan-panel--accent">
            <div className="elan-panel-header">
              <div>
                <h4>{salesView === "daily" ? "Daily Revenue Velocity" : "Monthly Revenue Aggregation"}</h4>
                <p>Values plotted in Indian Rupees (INR)</p>
              </div>
              <span className="elan-pill-tag">INR (₹)</span>
            </div>

            <div className="elan-chart-canvas">
              {activeSalesData.length ? (
                <ResponsiveContainer width="100%" height={320}>
                  <AreaChart data={activeSalesData} margin={{ top: 12, right: 12, left: 10, bottom: 4 }}>
                    <defs>
                      <linearGradient id="elanGoldGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C6A75E" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#C6A75E" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9E5DC" vertical={false} />
                    <XAxis
                      dataKey={salesDateKey}
                      tick={{ fontSize: 11, fill: "#777777" }}
                      axisLine={{ stroke: "#E9E5DC" }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#777777" }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `₹${number(v)}`}
                    />
                    <Tooltip
                      contentStyle={chartTooltipStyle}
                      formatter={(v) => [currency(v), "Revenue"]}
                      labelFormatter={(label) => `Period: ${label}`}
                    />
                    <Area
                      type="monotone"
                      dataKey={salesValueKey}
                      stroke="#A88945"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#elanGoldGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart message="Sales data will be populated once customer transactions occur." />
              )}
            </div>

            <div className="elan-revenue-metrics-strip">
              <div className="elan-revenue-stat">
                <span className="elan-revenue-stat__label">Today's Revenue</span>
                <strong className="elan-revenue-stat__val">{currency(revenue.today)}</strong>
              </div>
              <div className="elan-revenue-stat">
                <span className="elan-revenue-stat__label">Yesterday's Revenue</span>
                <strong className="elan-revenue-stat__val">{currency(revenue.yesterday)}</strong>
              </div>
              <div className="elan-revenue-stat">
                <span className="elan-revenue-stat__label">Total Settled / Paid</span>
                <strong className="elan-revenue-stat__val">{currency(revenue.paid)}</strong>
              </div>
            </div>
          </article>

          <article className="elan-panel">
            <div className="elan-panel-header">
              <div>
                <h4>Order Status Spread</h4>
                <p>Distribution by processing status</p>
              </div>
              <ShoppingBag size={18} className="elan-text-gold" />
            </div>

            {orderChartData.length ? (
              <div className="elan-donut-wrapper">
                <div className="elan-donut-chart">
                  <ResponsiveContainer width="100%" height={210}>
                    <PieChart>
                      <Pie
                        data={orderChartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {orderChartData.map((item, index) => (
                          <Cell key={item.name} fill={GOLD_PALETTE[index % GOLD_PALETTE.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={chartTooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="elan-chart-legend-list">
                  {orderChartData.map((item, idx) => (
                    <div key={item.name} className="elan-legend-row">
                      <span className="elan-legend-row__label">
                        <span
                          className="elan-legend-dot"
                          style={{ backgroundColor: GOLD_PALETTE[idx % GOLD_PALETTE.length] }}
                        />
                        {item.name}
                      </span>
                      <strong className="elan-legend-row__count">{number(item.value)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyChart message="Order breakdown will display here when orders exist." />
            )}
          </article>
        </div>
      </div>

      {/* 3. ORDER & PAYMENT INTELLIGENCE */}
      <div className="elan-analytics-section" id="orders-intelligence">
        <SectionHeader
          badge="PAYMENTS & LOGISTICS"
          title="Order Breakdown & Settlement Methods"
          subtitle="Payment gateway performance and transaction statuses"
        />

        <div className="elan-grid-row elan-grid-row--three">
          <article className="elan-panel">
            <div className="elan-panel-header">
              <div>
                <h4>Payment Methods</h4>
                <p>Customer gateway choices</p>
              </div>
              <CreditCard size={18} className="elan-text-gold" />
            </div>

            {paymentChartData.length ? (
              <div className="elan-chart-canvas elan-chart-canvas--compact">
                <ResponsiveContainer width="100%" height={230}>
                  <PieChart>
                    <Pie
                      data={paymentChartData}
                      dataKey="value"
                      nameKey="name"
                      outerRadius={75}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {paymentChartData.map((item, index) => (
                        <Cell key={item.name} fill={GOLD_PALETTE[index % GOLD_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={chartTooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChart message="Payment method breakdown not yet available." />
            )}
          </article>

          <article className="elan-panel">
            <div className="elan-panel-header">
              <div>
                <h4>Payment Status Monitor</h4>
                <p>Settlement completion status</p>
              </div>
              <CheckCircle2 size={18} className="elan-text-gold" />
            </div>

            <div className="elan-breakdown-list">
              {paymentStatuses.length ? (
                paymentStatuses.map((item) => (
                  <div className="elan-breakdown-item" key={item.payment_status}>
                    <StatusPill value={item.payment_status} />
                    <strong className="elan-breakdown-item__value">{number(item.count)}</strong>
                  </div>
                ))
              ) : (
                <EmptyChart message="Payment status data empty." />
              )}
            </div>
          </article>

          <article className="elan-panel">
            <div className="elan-panel-header">
              <div>
                <h4>Order Summary Metrics</h4>
                <p>Active order milestones</p>
              </div>
              <BarChart3 size={18} className="elan-text-gold" />
            </div>

            <div className="elan-summary-sheet">
              <div className="elan-summary-row">
                <span>Total Orders</span>
                <strong>{number(orderSummary.total_orders ?? ordersSummary.total)}</strong>
              </div>
              <div className="elan-summary-row">
                <span>Orders Today</span>
                <strong>{number(orderSummary.today_orders ?? ordersSummary.today)}</strong>
              </div>
              <div className="elan-summary-row">
                <span>Orders This Month</span>
                <strong>{number(orderSummary.this_month_orders ?? ordersSummary.this_month)}</strong>
              </div>
              <div className="elan-summary-row">
                <span>Cancelled Orders</span>
                <strong className="elan-text-danger">
                  {number(orderSummary.cancelled_orders ?? ordersSummary.cancelled)}
                </strong>
              </div>
              <div className="elan-summary-row elan-summary-row--highlight">
                <span>Total Booked Order Value</span>
                <strong className="elan-text-gold">{currency(orderSummary.total_revenue)}</strong>
              </div>
            </div>
          </article>
        </div>
      </div>

      {/* 4. PRODUCT INTELLIGENCE & INVENTORY HEALTH */}
      <div className="elan-analytics-section" id="products-intelligence">
        <SectionHeader
          badge="CATALOG INTELLIGENCE"
          title="Product Performance & Inventory Health"
          subtitle="Best-sellers, revenue leaders, and inventory stock surveillance"
        />

        <div className="elan-grid-row elan-grid-row--60-40">
          <article className="elan-panel">
            <div className="elan-panel-header">
              <div>
                <h4>Best-Selling Shirts & Apparel</h4>
                <p>Units sold across customer orders</p>
              </div>
              <Package size={18} className="elan-text-gold" />
            </div>

            {productChartData.length ? (
              <div className="elan-chart-canvas">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={productChartData} layout="vertical" margin={{ top: 5, right: 18, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9E5DC" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: "#777777" }} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={140}
                      tick={{ fontSize: 11, fill: "#171717" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip contentStyle={chartTooltipStyle} />
                    <Bar dataKey="units" fill="#C6A75E" radius={[0, 4, 4, 0]} barSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChart message="Best-selling products will populate when items are ordered." />
            )}
          </article>

          <article className="elan-panel">
            <div className="elan-panel-header">
              <div>
                <h4>Inventory Health</h4>
                <p>Real-time warehouse stock indicators</p>
              </div>
              <Boxes size={18} className="elan-text-gold" />
            </div>

            <div className="elan-stock-hero">
              <span className="elan-stock-hero__count">{number(stock.total_stock)}</span>
              <span className="elan-stock-hero__label">Total Units Available In Stock</span>
            </div>

            <div className="elan-stock-indicators">
              <div className="elan-stock-indicator elan-stock-indicator--active">
                <div className="elan-stock-indicator__meta">
                  <span className="elan-stock-indicator__dot" />
                  <span>Active Catalog Products</span>
                </div>
                <strong>{number(stock.active_products ?? productsSummary.active)}</strong>
              </div>

              <div className="elan-stock-indicator elan-stock-indicator--warning">
                <div className="elan-stock-indicator__meta">
                  <span className="elan-stock-indicator__dot" />
                  <span>Low Stock Alert</span>
                </div>
                <strong>{number(stock.low_stock ?? productsSummary.low_stock)}</strong>
              </div>

              <div className="elan-stock-indicator elan-stock-indicator--danger">
                <div className="elan-stock-indicator__meta">
                  <span className="elan-stock-indicator__dot" />
                  <span>Out of Stock</span>
                </div>
                <strong>{number(stock.out_of_stock ?? productsSummary.out_of_stock)}</strong>
              </div>
            </div>
          </article>
        </div>

        {/* TWO-COLUMN RANKINGS: TOP REVENUE PRODUCTS & CATEGORY PERFORMANCE */}
        <div className="elan-grid-row elan-grid-row--two">
          <article className="elan-panel">
            <div className="elan-panel-header">
              <div>
                <h4>Top Revenue Generating Products</h4>
                <p>Ranked by gross sales contribution</p>
              </div>
              <TrendingUp size={18} className="elan-text-gold" />
            </div>

            <div className="elan-rank-list">
              {topRevenueProducts.length ? (
                topRevenueProducts.slice(0, 6).map((item, index) => (
                  <div className="elan-rank-row" key={`${item.product_sku || item.product_name}-${index}`}>
                    <span className={`elan-rank-badge ${index === 0 ? "is-first" : ""}`}>
                      {index + 1}
                    </span>
                    <div className="elan-rank-info">
                      <strong className="elan-rank-title">{item.product_name}</strong>
                      <span className="elan-rank-sub">{item.product_sku || "ÉLAN Shirt"}</span>
                    </div>
                    <strong className="elan-rank-val">{currency(item.revenue)}</strong>
                  </div>
                ))
              ) : (
                <EmptyChart message="Top revenue products not yet calculated." />
              )}
            </div>
          </article>

          <article className="elan-panel">
            <div className="elan-panel-header">
              <div>
                <h4>Category Performance</h4>
                <p>Revenue & unit volume by category</p>
              </div>
              <Layers size={18} className="elan-text-gold" />
            </div>

            <div className="elan-rank-list">
              {categoryPerformance.length ? (
                categoryPerformance.slice(0, 6).map((item, index) => (
                  <div className="elan-rank-row" key={item.product__category__name || index}>
                    <span className={`elan-rank-badge ${index === 0 ? "is-first" : ""}`}>
                      {index + 1}
                    </span>
                    <div className="elan-rank-info">
                      <strong className="elan-rank-title">{item.product__category__name || "Uncategorized"}</strong>
                      <span className="elan-rank-sub">{number(item.units_sold)} units sold</span>
                    </div>
                    <strong className="elan-rank-val">{currency(item.revenue)}</strong>
                  </div>
                ))
              ) : (
                <EmptyChart message="Category performance data will appear here." />
              )}
            </div>
          </article>
        </div>
      </div>

      {/* 5. CUSTOMER INTELLIGENCE */}
      <div className="elan-analytics-section" id="customers-intelligence">
        <SectionHeader
          badge="CLIENT DEMOGRAPHICS"
          title="Customer Analytics & VIP Client Profile"
          subtitle="Top patrons by actual lifetime expenditure and acquisition velocity"
        />

        <div className="elan-grid-row elan-grid-row--two">
          <article className="elan-panel">
            <div className="elan-panel-header">
              <div>
                <h4>Customer Account Activity</h4>
                <p>Acquisition & engagement metrics</p>
              </div>
              <Users size={18} className="elan-text-gold" />
            </div>

            <div className="elan-customer-kpi-grid">
              <div className="elan-sub-metric">
                <span className="elan-sub-metric__label">Total Registered</span>
                <strong className="elan-sub-metric__value">
                  {number(customerSummary.total_customers ?? customersSummary.total)}
                </strong>
              </div>
              <div className="elan-sub-metric">
                <span className="elan-sub-metric__label">Active Clients</span>
                <strong className="elan-sub-metric__value">{number(customerSummary.active_customers)}</strong>
              </div>
              <div className="elan-sub-metric">
                <span className="elan-sub-metric__label">Joined Today</span>
                <strong className="elan-sub-metric__value">{number(customerSummary.new_customers_today)}</strong>
              </div>
              <div className="elan-sub-metric">
                <span className="elan-sub-metric__label">Joined This Month</span>
                <strong className="elan-sub-metric__value">{number(customerSummary.new_customers_this_month)}</strong>
              </div>
            </div>
          </article>

          <article className="elan-panel">
            <div className="elan-panel-header">
              <div>
                <h4>Top VIP Patrons</h4>
                <p>Clients ranked by total expenditure</p>
              </div>
              <UserRound size={18} className="elan-text-gold" />
            </div>

            <div className="elan-rank-list">
              {topCustomers.length ? (
                topCustomers.slice(0, 5).map((item, index) => {
                  const name = [item.first_name, item.last_name].filter(Boolean).join(" ") || item.username || "Client";
                  const initial = name.charAt(0).toUpperCase();
                  return (
                    <div className="elan-customer-row" key={item.id}>
                      <span className="elan-customer-avatar">{initial}</span>
                      <div className="elan-customer-meta">
                        <strong className="elan-customer-name">{name}</strong>
                        <span className="elan-customer-email">{item.email}</span>
                      </div>
                      <div className="elan-customer-stats">
                        <span className="elan-customer-orders">{number(item.order_count)} orders</span>
                        <strong className="elan-customer-spend">{currency(item.total_spent)}</strong>
                      </div>
                    </div>
                  );
                })
              ) : (
                <EmptyChart message="Top customer rankings will be calculated as orders complete." />
              )}
            </div>
          </article>
        </div>
      </div>

      {/* 6. REVIEWS & EXPERIENCE ANALYTICS */}
      <div className="elan-analytics-section" id="reviews-intelligence">
        <SectionHeader
          badge="EXPERIENCE & SENTIMENT"
          title="Customer Ratings & Review Moderation"
          subtitle="Auditing feedback and average client satisfaction"
          action={
            <Link to="/admin/reviews" className="elan-link-cta">
              Manage all reviews <ArrowUpRight size={14} />
            </Link>
          }
        />

        <div className="elan-grid-row elan-grid-row--three">
          <article className="elan-panel elan-panel--gold-highlight">
            <span className="elan-badge elan-badge--dark">STORE RATING</span>
            <div className="elan-rating-score-block">
              <strong className="elan-rating-score">
                {Number(reviewSummary.average_rating ?? reviewsSummary.average_rating ?? 0).toFixed(1)}
              </strong>
              <div className="elan-rating-stars-gold">★★★★★</div>
              <p className="elan-rating-sub">
                Based on {number(reviewSummary.total_reviews ?? reviewsSummary.total)} total verified client reviews
              </p>
            </div>
          </article>

          <article className="elan-panel">
            <div className="elan-panel-header">
              <div>
                <h4>Rating Distribution</h4>
                <p>1 to 5 star rating counts</p>
              </div>
              <Star size={18} className="elan-text-gold" />
            </div>

            {ratingChartData.length ? (
              <div className="elan-chart-canvas elan-chart-canvas--compact">
                <ResponsiveContainer width="100%" height={210}>
                  <BarChart data={ratingChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9E5DC" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#777777" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#777777" }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={chartTooltipStyle} />
                    <Bar dataKey="value" fill="#C6A75E" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChart message="Rating distribution data empty." />
            )}
          </article>

          <article className="elan-panel">
            <div className="elan-panel-header">
              <div>
                <h4>Review Moderation</h4>
                <p>Approval status overview</p>
              </div>
              <ShieldCheck size={18} className="elan-text-gold" />
            </div>

            <div className="elan-summary-sheet">
              <div className="elan-summary-row">
                <span>Total Reviews</span>
                <strong>{number(reviewSummary.total_reviews ?? reviewsSummary.total)}</strong>
              </div>
              <div className="elan-summary-row">
                <span>Approved & Published</span>
                <strong className="elan-text-success">
                  {number(reviewSummary.approved_reviews ?? reviewsSummary.approved)}
                </strong>
              </div>
              <div className="elan-summary-row">
                <span>Pending Moderation</span>
                <strong className="elan-text-warning">
                  {number(reviewSummary.pending_reviews ?? reviewsSummary.pending)}
                </strong>
              </div>
              <div className="elan-summary-row">
                <span>Verified Purchases</span>
                <strong>{number(reviewSummary.verified_reviews)}</strong>
              </div>
            </div>
          </article>
        </div>

        {/* RECENT REVIEWS STREAM */}
        <article className="elan-panel elan-panel--table">
          <div className="elan-panel-header">
            <div>
              <h4>Recent Reviews Stream</h4>
              <p>Latest feedback submitted by customers</p>
            </div>
          </div>

          {recentReviews.length ? (
            <div className="elan-review-feed">
              {recentReviews.slice(0, 5).map((rev) => {
                const starsCount = Math.min(5, Math.max(0, Number(rev.rating) || 0));
                return (
                  <div className="elan-review-feed-item" key={rev.id}>
                    <div className="elan-review-feed-item__avatar">
                      {(rev.user__username || "C").charAt(0).toUpperCase()}
                    </div>
                    <div className="elan-review-feed-item__body">
                      <div className="elan-review-feed-item__head">
                        <strong>{rev.title || "Customer Review"}</strong>
                        <span className="elan-review-feed-item__stars">
                          {"★".repeat(starsCount)}
                          {"☆".repeat(5 - starsCount)}
                        </span>
                      </div>
                      <p className="elan-review-feed-item__meta">
                        {rev.product__name || "ÉLAN Shirt"} · By {rev.user__username || "Customer"}
                      </p>
                    </div>
                    <StatusPill value={rev.is_approved ? "approved" : "pending"} />
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyChart message="No reviews recorded in the store yet." />
          )}
        </article>
      </div>

      {/* 7. RECENT ORDERS MONITOR (TABLE WITH SEARCH & STATUS FILTER) */}
      <div className="elan-analytics-section" id="orders-monitor">
        <SectionHeader
          badge="TRANSACTION AUDIT"
          title="Recent Store Orders"
          subtitle="Real-time ledger of latest transactions"
          action={
            <Link to="/admin/orders" className="elan-link-cta">
              View all orders in detail <ArrowUpRight size={14} />
            </Link>
          }
        />

        <article className="elan-panel elan-panel--table">
          <div className="elan-table-toolbar">
            <div className="elan-search-input-wrap">
              <Search size={15} />
              <input
                type="text"
                placeholder="Search by order # or customer..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                className="elan-search-input"
              />
              {orderSearch && (
                <button
                  type="button"
                  className="elan-search-clear"
                  onClick={() => setOrderSearch("")}
                  title="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="elan-filter-select-wrap">
              <Filter size={15} />
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="elan-filter-select"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {filteredOrders.length ? (
            <div className="elan-table-responsive">
              <table className="elan-data-table">
                <thead>
                  <tr>
                    <th>Order Number</th>
                    <th>Customer</th>
                    <th>Order Date</th>
                    <th>Total Amount</th>
                    <th>Payment Method</th>
                    <th>Payment Status</th>
                    <th>Order Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.slice(0, 10).map((order) => (
                    <tr key={order.id}>
                      <td>
                        <strong className="elan-order-code">
                          {order.order_number || `Order #${order.id}`}
                        </strong>
                      </td>
                      <td>
                        <span className="elan-table-customer">{order.full_name || "Customer"}</span>
                      </td>
                      <td>
                        <span className="elan-table-date">
                          {order.created_at ? new Date(order.created_at).toLocaleDateString("en-IN") : "—"}
                        </span>
                      </td>
                      <td>
                        <strong className="elan-table-amount">{currency(order.total_amount)}</strong>
                      </td>
                      <td>
                        <span className="elan-table-method">
                          {String(order.payment_method || "Online").toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <StatusPill value={order.payment_status} />
                      </td>
                      <td>
                        <StatusPill value={order.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyChart message="No orders match the current search or filter criteria." />
          )}
        </article>
      </div>
    </section>
  );
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  const username = user?.username || "Administrator";
  const initial = username.charAt(0).toUpperCase();

  const todayDate = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (signOutOpen) setSignOutOpen(false);
      else setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [signOutOpen]);

  useEffect(() => {
    document.body.style.overflow = menuOpen || signOutOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen, signOutOpen]);

  return (
    <div className="elan-admin-layout">
      {/* MOBILE APP HEADER */}
      <header className="elan-admin-mobilebar">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open navigation menu"
          className="elan-icon-btn"
        >
          <Menu size={22} />
        </button>
        <Link to="/" className="elan-admin-brand">
          ÉLAN<em>.</em>
        </Link>
        <span className="elan-admin-avatar-pill" aria-hidden="true">
          {initial}
        </span>
      </header>

      {/* MOBILE DRAWER SCRIM */}
      {menuOpen && (
        <div
          className="elan-admin-scrim"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* SIDEBAR NAVIGATION (POWER BI / SHOPIFY STYLE) */}
      <aside className={`elan-admin-sidebar ${menuOpen ? "is-open" : ""}`} aria-label="Admin navigation">
        <div className="elan-sidebar-head">
          <Link to="/" className="elan-sidebar-brand" onClick={() => setMenuOpen(false)}>
            <div className="elan-sidebar-brand__logo">É</div>
            <div className="elan-sidebar-brand__text">
              <strong>ÉLAN</strong>
              <small>MEN'S WEAR ATELIER</small>
            </div>
          </Link>
          <button
            type="button"
            className="elan-sidebar-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="elan-sidebar-nav-scroll">
          <span className="elan-sidebar-section-label">MANAGEMENT CONSOLE</span>

          <nav className="elan-sidebar-nav">
            {navItems.map((item) => {
              const isActive = item.path === "/admin/dashboard";
              return (
                <Link
                  to={item.path}
                  key={item.name}
                  className={`elan-nav-item ${isActive ? "is-active" : ""}`}
                  onClick={() => setMenuOpen(false)}
                >
                  <item.icon size={18} className="elan-nav-item__icon" />
                  <div className="elan-nav-item__text">
                    <span className="elan-nav-item__name">{item.name}</span>
                    <small className="elan-nav-item__desc">{item.description}</small>
                  </div>
                  {isActive && <ChevronRight size={14} className="elan-nav-item__arrow" />}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="elan-sidebar-footer">
          <Link to="/" className="elan-sidebar-store-link">
            <span>View Client Storefront</span>
            <ExternalLink size={14} />
          </Link>
          <button
            type="button"
            className="elan-sidebar-logout-btn"
            onClick={() => setSignOutOpen(true)}
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN VIEWPORT */}
      <main className="elan-admin-main">
        {/* TOPBAR */}
        <header className="elan-admin-topbar">
          <div className="elan-topbar-breadcrumb">
            <span className="elan-topbar-path">ÉLAN Men's Wear / Administration</span>
            <h1 className="elan-topbar-title">Executive Analytics Suite</h1>
          </div>

          <div className="elan-topbar-profile">
            <div className="elan-topbar-profile__info">
              <small>Authenticated as</small>
              <strong>{username}</strong>
            </div>
            <span className="elan-admin-avatar-pill">{initial}</span>
          </div>
        </header>

        {/* HERO BANNER */}
        <section className="elan-welcome-banner">
          <div className="elan-welcome-banner__pattern" />
          <div className="elan-welcome-banner__content">
            <div className="elan-welcome-banner__badge">
              <Sparkles size={13} />
              <span>{getGreeting()} · {todayDate}</span>
            </div>
            <h2>Enterprise Store Intelligence</h2>
            <p>
              Power BI calibrated operational data, live inventory health, transaction settlements, and customer experience metrics.
            </p>
            <div className="elan-welcome-banner__actions">
              <Link to="/admin/products" className="elan-btn elan-btn--gold">
                <Plus size={16} /> Add / Manage Products
              </Link>
              <Link to="/" className="elan-btn elan-btn--outline">
                <ExternalLink size={15} /> Open Storefront
              </Link>
            </div>
          </div>
          <div className="elan-welcome-banner__watermark">É</div>
        </section>

        {/* POWER BI ANALYTICS ROOT */}
        <AdminAnalytics />

        {/* WORKSPACE MODULES QUICK GRID */}
        <div className="elan-modules-section">
          <div className="elan-section-head">
            <div className="elan-section-head__text">
              <span className="elan-badge">DIRECTORY</span>
              <h3>Workspace Modules</h3>
              <p>Quick access to all catalog, inventory, order, and client management zones</p>
            </div>
          </div>

          <div className="elan-modules-grid">
            {navItems.map((item) => (
              <Link to={item.path} key={item.name} className="elan-module-card">
                <div className="elan-module-card__icon">
                  <item.icon size={22} strokeWidth={1.7} />
                </div>
                <div className="elan-module-card__body">
                  <h4>{item.name}</h4>
                  <p>{item.description}</p>
                </div>
                <span className="elan-module-card__cta">
                  Open module <ArrowUpRight size={14} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </main>

      {/* SIGN OUT CONFIRMATION DIALOG */}
      {signOutOpen && (
        <div
          className="elan-dialog-scrim"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSignOutOpen(false);
          }}
        >
          <div
            className="elan-dialog-card"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="elan-signout-title"
          >
            <div className="elan-dialog-icon">
              <LogOut size={24} />
            </div>
            <span className="elan-badge">SESSION SECURITY</span>
            <h2 id="elan-signout-title">Sign out of ÉLAN Administration?</h2>
            <p>
              Your active session credentials will be cleared. You will need to sign in again to access the store administration suite.
            </p>

            <div className="elan-dialog-actions">
              <button
                type="button"
                className="elan-btn elan-btn--outline"
                onClick={() => setSignOutOpen(false)}
                autoFocus
              >
                Stay Signed In
              </button>
              <button
                type="button"
                className="elan-btn elan-btn--gold"
                onClick={logout}
              >
                Confirm Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}