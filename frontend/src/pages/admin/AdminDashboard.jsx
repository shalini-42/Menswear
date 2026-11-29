
import { useCallback, useEffect, useState } from "react";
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

const items = [
  { name: "Categories", description: "Manage product categories", icon: Tags, path: "/admin/categories" },
  { name: "Subcategories", description: "Organize your collections", icon: Layers, path: "/admin/subcategories" },
  { name: "Products", description: "Manage products and images", icon: Package, path: "/admin/products" },
  { name: "Orders", description: "Manage customer orders", icon: ShoppingBag, path: "/admin/orders" },
  { name: "Customers", description: "View customer accounts", icon: Users, path: "/admin/customers" },
  { name: "Reviews", description: "Moderate customer feedback", icon: Star, path: "/admin/reviews" },
  { name: "Settings", description: "Configure your store", icon: Settings, path: "/admin/settings" },
];

const CHART_COLORS = ["#c6a75e", "#171717", "#9e8b62", "#b8b1a3", "#ded3b9", "#6d675c"];

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const number = (value) =>
  new Intl.NumberFormat("en-IN").format(Number(value) || 0);

const percentage = (value) => `${Number(value || 0).toFixed(1)}%`;

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

const unwrap = (result) =>
  result.status === "fulfilled" ? result.value?.data : null;

const chartTooltipStyle = {
  border: "1px solid #e7e2d6",
  borderRadius: "10px",
  background: "#fff",
  color: "#171717",
  fontSize: "12px",
};

function SectionHeading({ eyebrow, title, action }) {
  return (
    <div className="ad-analytics-heading">
      <div>
        <span className="ad-label">{eyebrow}</span>
        <h3>{title}</h3>
      </div>
      {action}
    </div>
  );
}

function EmptyChart({ message = "No analytics data available yet." }) {
  return <div className="ad-chart-empty">{message}</div>;
}

function MetricCard({ title, value, subtitle, icon: Icon, accent }) {
  return (
    <article className="ad-kpi-card">
      <div className="ad-kpi-top">
        <span className="ad-kpi-title">{title}</span>
        <span className={`ad-kpi-icon ${accent || ""}`}>
          <Icon size={19} />
        </span>
      </div>
      <strong className="ad-kpi-value">{value}</strong>
      <span className="ad-kpi-subtitle">{subtitle}</span>
    </article>
  );
}

function StatusPill({ value }) {
  const status = String(value || "unknown").toLowerCase().replaceAll("_", " ");
  return (
    <span className={`ad-status-pill ad-status-${status.replaceAll(" ", "-")}`}>
      {status}
    </span>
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

      if (!next.dashboard) {
        setError("Dashboard data could not be loaded. Please check your admin login and backend server.");
      } else if (results.some((result) => result.status === "rejected")) {
        setError("Some analytics sections could not load. The available sections are still displayed.");
      }
    } catch {
      setError("Unable to load analytics. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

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

  const salesChartData = dailySales.length ? dailySales : monthlySales;
  const salesDateKey = dailySales.length ? "date" : "month";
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

  const dateLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <section className="ad-analytics">
      <div className="ad-analytics-toolbar">
        <div>
          <span className="ad-label">BUSINESS INTELLIGENCE</span>
          <h2>Performance dashboard</h2>
          <p>Store performance and business insights at a glance.</p>
        </div>
        <button
          type="button"
          className="ad-refresh-btn"
          onClick={() => loadAnalytics(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw size={16} className={refreshing ? "ad-spin" : ""} />
          {refreshing ? "Refreshing..." : "Refresh data"}
        </button>
      </div>

      <div className="ad-analytics-date">
        <Activity size={15} />
        <span>Live store overview</span>
        <span className="ad-date-divider">/</span>
        <span>{dateLabel}</span>
      </div>

      {error && (
        <div className="ad-analytics-alert">
          <AlertTriangle size={17} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="ad-analytics-loading">
          <span className="ad-loading-spinner" />
          <p>Preparing your store analytics...</p>
        </div>
      ) : (
        <>
          {/* OVERVIEW KPI CARDS */}
          <SectionHeading eyebrow="EXECUTIVE OVERVIEW" title="Key performance indicators" />

          <div className="ad-kpi-grid">
            <MetricCard
              title="Total revenue"
              value={currency(revenue.all_time)}
              subtitle={`This month: ${currency(revenue.this_month)}`}
              icon={IndianRupee}
              accent="gold"
            />
            <MetricCard
              title="Total orders"
              value={number(ordersSummary.total)}
              subtitle={`${number(ordersSummary.today)} orders today`}
              icon={ShoppingCart}
              accent="dark"
            />
            <MetricCard
              title="Total customers"
              value={number(customersSummary.total)}
              subtitle={`${number(customerSummary.new_customers_this_month)} new this month`}
              icon={UserRound}
              accent="gold"
            />
            <MetricCard
              title="Active products"
              value={number(productsSummary.active)}
              subtitle={`${number(productsSummary.total)} total products`}
              icon={Boxes}
              accent="dark"
            />
            <MetricCard
              title="Average order value"
              value={currency(orderSummary.average_order_value ?? sales.average_order_value)}
              subtitle="Average order amount"
              icon={TrendingUp}
              accent="gold"
            />
            <MetricCard
              title="Average rating"
              value={`${Number(reviewSummary.average_rating ?? reviewsSummary.average_rating ?? 0).toFixed(1)} / 5`}
              subtitle={`${number(reviewSummary.total_reviews ?? reviewsSummary.total)} customer reviews`}
              icon={Star}
              accent="dark"
            />
          </div>

          {/* REVENUE OVERVIEW */}
          <SectionHeading eyebrow="REVENUE INTELLIGENCE" title="Sales performance" />

          <div className="ad-analytics-grid ad-analytics-grid--sales">
            <article className="ad-panel ad-panel--large">
              <div className="ad-panel-heading">
                <div>
                  <h3>Revenue trend</h3>
                  <p>Revenue over the available reporting period</p>
                </div>
                <span className="ad-panel-tag">INR</span>
              </div>
              {salesChartData.length ? (
                <div className="ad-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={salesChartData} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
                      <defs>
                        <linearGradient id="adRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#c6a75e" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#c6a75e" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#eee9df" vertical={false} />
                      <XAxis dataKey={salesDateKey} tick={{ fontSize: 11, fill: "#858078" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "#858078" }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${number(v)}`} />
                      <Tooltip contentStyle={chartTooltipStyle} formatter={(v) => currency(v)} />
                      <Area type="monotone" dataKey={salesValueKey} stroke="#b28f43" strokeWidth={2.5} fill="url(#adRevenueGradient)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyChart message="Sales data will appear here when orders are recorded." />}
              <div className="ad-revenue-footer">
                <div><span>Today's revenue</span><strong>{currency(revenue.today)}</strong></div>
                <div><span>Yesterday</span><strong>{currency(revenue.yesterday)}</strong></div>
                <div><span>Paid revenue</span><strong>{currency(revenue.paid)}</strong></div>
              </div>
            </article>

            <article className="ad-panel">
              <div className="ad-panel-heading">
                <div>
                  <h3>Order status</h3>
                  <p>Order distribution by status</p>
                </div>
                <ShoppingBag size={19} />
              </div>
              {orderChartData.length ? (
                <>
                  <div className="ad-chart ad-chart--donut">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={orderChartData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={3}>
                          {orderChartData.map((item, index) => (
                            <Cell key={item.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={chartTooltipStyle} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="ad-chart-legend">
                    {orderChartData.map((item, index) => (
                      <div key={item.name}>
                        <span><i style={{ background: CHART_COLORS[index % CHART_COLORS.length] }} />{item.name}</span>
                        <strong>{number(item.value)}</strong>
                      </div>
                    ))}
                  </div>
                </>
              ) : <EmptyChart message="No order status data available." />}
            </article>
          </div>

          {/* ORDER ANALYTICS */}
          <SectionHeading eyebrow="ORDER INTELLIGENCE" title="Orders and payments" />

          <div className="ad-analytics-grid ad-analytics-grid--three">
            <article className="ad-panel">
              <div className="ad-panel-heading">
                <div><h3>Payment methods</h3><p>How customers pay</p></div>
                <CreditCard size={19} />
              </div>
              {paymentChartData.length ? (
                <div className="ad-chart ad-chart--medium">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={paymentChartData} dataKey="value" nameKey="name" outerRadius={75} label>
                        {paymentChartData.map((item, index) => (
                          <Cell key={item.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={chartTooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyChart />}
            </article>

            <article className="ad-panel">
              <div className="ad-panel-heading">
                <div><h3>Payment status</h3><p>Payment completion overview</p></div>
                <CheckCircle2 size={19} />
              </div>
              <div className="ad-breakdown-list">
                {paymentStatuses.length ? paymentStatuses.map((item) => (
                  <div className="ad-breakdown-item" key={item.payment_status}>
                    <span><StatusPill value={item.payment_status} /></span>
                    <strong>{number(item.count)}</strong>
                  </div>
                )) : <EmptyChart />}
              </div>
            </article>

            <article className="ad-panel">
              <div className="ad-panel-heading">
                <div><h3>Order summary</h3><p>Current order activity</p></div>
                <BarChart3 size={19} />
              </div>
              <div className="ad-summary-list">
                <div><span>Total orders</span><strong>{number(orderSummary.total_orders ?? ordersSummary.total)}</strong></div>
                <div><span>Today's orders</span><strong>{number(orderSummary.today_orders ?? ordersSummary.today)}</strong></div>
                <div><span>This month</span><strong>{number(orderSummary.this_month_orders ?? ordersSummary.this_month)}</strong></div>
                <div><span>Cancelled</span><strong>{number(orderSummary.cancelled_orders ?? ordersSummary.cancelled)}</strong></div>
                <div><span>Total order value</span><strong>{currency(orderSummary.total_revenue)}</strong></div>
              </div>
            </article>
          </div>

          {/* PRODUCT ANALYTICS */}
          <SectionHeading eyebrow="PRODUCT INTELLIGENCE" title="Product performance" />

          <div className="ad-analytics-grid ad-analytics-grid--sales">
            <article className="ad-panel ad-panel--large">
              <div className="ad-panel-heading">
                <div><h3>Best-selling products</h3><p>Units sold by product</p></div>
                <Package size={19} />
              </div>
              {productChartData.length ? (
                <div className="ad-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={productChartData} layout="vertical" margin={{ top: 5, right: 18, left: 15, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#eee9df" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "#858078" }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 10, fill: "#6f6a61" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={chartTooltipStyle} />
                      <Bar dataKey="units" fill="#b99a58" radius={[0, 5, 5, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyChart message="Best-selling products will appear after orders are placed." />}
            </article>

            <article className="ad-panel">
              <div className="ad-panel-heading">
                <div><h3>Inventory health</h3><p>Current product stock</p></div>
                <Boxes size={19} />
              </div>
              <div className="ad-stock-total">
                <strong>{number(stock.total_stock)}</strong>
                <span>Total units in stock</span>
              </div>
              <div className="ad-stock-list">
                <div><span><i className="ad-stock-dot ad-stock-dot--green" />Active products</span><strong>{number(stock.active_products)}</strong></div>
                <div><span><i className="ad-stock-dot ad-stock-dot--gold" />Low stock</span><strong>{number(stock.low_stock)}</strong></div>
                <div><span><i className="ad-stock-dot ad-stock-dot--red" />Out of stock</span><strong>{number(stock.out_of_stock)}</strong></div>
              </div>
            </article>
          </div>

          <div className="ad-analytics-grid ad-analytics-grid--two">
            <article className="ad-panel">
              <div className="ad-panel-heading">
                <div><h3>Top revenue products</h3><p>Products contributing the most revenue</p></div>
                <TrendingUp size={19} />
              </div>
              <div className="ad-data-list">
                {topRevenueProducts.length ? topRevenueProducts.slice(0, 6).map((item, index) => (
                  <div className="ad-data-row" key={`${item.product_sku || item.product_name}-${index}`}>
                    <span className="ad-data-rank">{index + 1}</span>
                    <div className="ad-data-name">
                      <strong>{item.product_name}</strong>
                      <small>{item.product_sku || "Product"}</small>
                    </div>
                    <strong>{currency(item.revenue)}</strong>
                  </div>
                )) : <EmptyChart />}
              </div>
            </article>

            <article className="ad-panel">
              <div className="ad-panel-heading">
                <div><h3>Category performance</h3><p>Revenue by product category</p></div>
                <Layers size={19} />
              </div>
              <div className="ad-data-list">
                {categoryPerformance.length ? categoryPerformance.slice(0, 6).map((item, index) => (
                  <div className="ad-data-row" key={item.product__category__name || index}>
                    <span className="ad-data-rank">{index + 1}</span>
                    <div className="ad-data-name">
                      <strong>{item.product__category__name || "Uncategorized"}</strong>
                      <small>{number(item.units_sold)} units sold</small>
                    </div>
                    <strong>{currency(item.revenue)}</strong>
                  </div>
                )) : <EmptyChart />}
              </div>
            </article>
          </div>

          {/* CUSTOMER ANALYTICS */}
          <SectionHeading eyebrow="CUSTOMER INTELLIGENCE" title="Customer performance" />

          <div className="ad-analytics-grid ad-analytics-grid--two">
            <article className="ad-panel">
              <div className="ad-panel-heading">
                <div><h3>Customer overview</h3><p>Customer account activity</p></div>
                <Users size={19} />
              </div>
              <div className="ad-customer-kpis">
                <div><strong>{number(customerSummary.total_customers ?? customersSummary.total)}</strong><span>Total customers</span></div>
                <div><strong>{number(customerSummary.active_customers)}</strong><span>Active customers</span></div>
                <div><strong>{number(customerSummary.new_customers_today)}</strong><span>New today</span></div>
                <div><strong>{number(customerSummary.new_customers_this_month)}</strong><span>New this month</span></div>
              </div>
            </article>

            <article className="ad-panel">
              <div className="ad-panel-heading">
                <div><h3>Top customers</h3><p>Customers ranked by order activity</p></div>
                <UserRound size={19} />
              </div>
              <div className="ad-data-list">
                {topCustomers.length ? topCustomers.slice(0, 5).map((item, index) => (
                  <div className="ad-data-row" key={item.id}>
                    <span className="ad-data-rank">{index + 1}</span>
                    <div className="ad-data-name">
                      <strong>{[item.first_name, item.last_name].filter(Boolean).join(" ") || item.username}</strong>
                      <small>{item.email}</small>
                    </div>
                    <div className="ad-data-value">
                      <strong>{number(item.order_count)} orders</strong>
                      <small>{currency(item.total_spent)}</small>
                    </div>
                  </div>
                )) : <EmptyChart />}
              </div>
            </article>
          </div>

          {/* REVIEW ANALYTICS */}
          <SectionHeading eyebrow="CUSTOMER EXPERIENCE" title="Reviews and ratings" />

          <div className="ad-analytics-grid ad-analytics-grid--three">
            <article className="ad-panel ad-rating-highlight">
              <span className="ad-label">AVERAGE CUSTOMER RATING</span>
              <strong>{Number(reviewSummary.average_rating ?? reviewsSummary.average_rating ?? 0).toFixed(1)}</strong>
              <div className="ad-rating-stars">★★★★★</div>
              <p>{number(reviewSummary.total_reviews ?? reviewsSummary.total)} total reviews</p>
            </article>

            <article className="ad-panel">
              <div className="ad-panel-heading">
                <div><h3>Rating distribution</h3><p>Customer review breakdown</p></div>
                <Star size={19} />
              </div>
              {ratingChartData.length ? (
                <div className="ad-chart ad-chart--medium">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ratingChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#eee9df" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#858078" }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#858078" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={chartTooltipStyle} />
                      <Bar dataKey="value" fill="#b99a58" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyChart />}
            </article>

            <article className="ad-panel">
              <div className="ad-panel-heading">
                <div><h3>Review moderation</h3><p>Approval status</p></div>
                <Star size={19} />
              </div>
              <div className="ad-summary-list">
                <div><span>Total reviews</span><strong>{number(reviewSummary.total_reviews ?? reviewsSummary.total)}</strong></div>
                <div><span>Approved</span><strong>{number(reviewSummary.approved_reviews ?? reviewsSummary.approved)}</strong></div>
                <div><span>Pending</span><strong>{number(reviewSummary.pending_reviews ?? reviewsSummary.pending)}</strong></div>
                <div><span>Verified purchases</span><strong>{number(reviewSummary.verified_reviews)}</strong></div>
              </div>
            </article>
          </div>

          {/* RECENT ORDERS TABLE */}
          <SectionHeading
            eyebrow="TRANSACTION MONITOR"
            title="Recent orders"
            action={<Link to="/admin/orders" className="ad-table-link">View all orders <ArrowUpRight size={14} /></Link>}
          />

          <article className="ad-panel ad-table-panel">
            {recentOrders.length ? (
              <div className="ad-table-scroll">
                <table className="ad-analytics-table">
                  <thead>
                    <tr>
                      <th>Order number</th>
                      <th>Customer</th>
                      <th>Order date</th>
                      <th>Amount</th>
                      <th>Payment</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.slice(0, 8).map((item) => (
                      <tr key={item.id}>
                        <td><strong>{item.order_number || `Order #${item.id}`}</strong></td>
                        <td>{item.full_name || "Customer"}</td>
                        <td>{item.created_at ? new Date(item.created_at).toLocaleDateString("en-IN") : "—"}</td>
                        <td><strong>{currency(item.total_amount)}</strong></td>
                        <td><StatusPill value={item.payment_status} /></td>
                        <td><StatusPill value={item.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyChart message="Recent orders will appear here." />}
          </article>

          {/* RECENT REVIEWS */}
          <SectionHeading
            eyebrow="CUSTOMER FEEDBACK"
            title="Recent reviews"
            action={<Link to="/admin/reviews" className="ad-table-link">Manage reviews <ArrowUpRight size={14} /></Link>}
          />

          <article className="ad-panel ad-review-panel">
            {recentReviews.length ? recentReviews.slice(0, 5).map((item) => (
              <div className="ad-review-row" key={item.id}>
                <div className="ad-review-avatar">
                  {(item.user__username || "C").charAt(0).toUpperCase()}
                </div>
                <div className="ad-review-content">
                  <div className="ad-review-title">
                    <strong>{item.title || "Customer review"}</strong>
                    <span className="ad-review-stars">{"★".repeat(Math.min(5, Math.max(0, Number(item.rating) || 0)))}{"☆".repeat(5 - Math.min(5, Math.max(0, Number(item.rating) || 0)))}</span>
                  </div>
                  <p>{item.product__name || "Product"} · {item.user__username || "Customer"}</p>
                </div>
                <StatusPill value={item.is_approved ? "approved" : "pending"} />
              </div>
            )) : <EmptyChart message="Customer reviews will appear here." />}
          </article>
        </>
      )}
    </section>
  );
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  const username = user?.username || "Administrator";
  const initial = username.charAt(0).toUpperCase();

  const today = new Date().toLocaleDateString("en-IN", {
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
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen, signOutOpen]);

  return (
    <div className="ad-layout">
      {/* MOBILE TOP BAR */}
      <header className="ad-mobilebar">
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu">
          <Menu size={22} />
        </button>
        <Link to="/" className="ad-brand">ÉLAN<em>.</em></Link>
        <span className="ad-avatar" aria-hidden="true">{initial}</span>
      </header>

      {/* SIDEBAR */}
      {menuOpen && <div className="ad-scrim" onClick={() => setMenuOpen(false)} />}

      <aside className={`ad-sidebar ${menuOpen ? "is-open" : ""}`} aria-label="Admin navigation">
        <div className="ad-sidebar__head">
          <Link to="/" className="ad-brand">ÉLAN<em>.</em></Link>
          <button type="button" className="ad-sidebar__close" onClick={() => setMenuOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <span className="ad-sidebar__label">Management</span>

        <nav className="ad-nav">
          <Link to="/admin/dashboard" className="is-active" onClick={() => setMenuOpen(false)}>
            <LayoutDashboard size={18} /> Dashboard
          </Link>

          {items.map((item) => (
            <Link to={item.path} key={item.name} onClick={() => setMenuOpen(false)}>
              <item.icon size={18} /> {item.name}
            </Link>
          ))}
        </nav>

        <div className="ad-sidebar__foot">
          <Link to="/" className="ad-store-link">
            View store <ExternalLink size={14} />
          </Link>
          <button type="button" className="ad-logout" onClick={() => setSignOutOpen(true)}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>

      {/* MAIN DASHBOARD */}
      <main className="ad-main">
        <header className="ad-topbar">
          <div>
            <span className="ad-label">ÉLAN / Administration</span>
            <h1>Store overview</h1>
          </div>

          <div className="ad-user">
            <span>
              <small>Signed in as</small>
              <strong>{username}</strong>
            </span>
            <span className="ad-avatar">{initial}</span>
          </div>
        </header>

        {/* WELCOME */}
        <section className="ad-welcome">
          <div className="ad-welcome__glow" />
          <div className="ad-welcome__copy">
            <span className="ad-label ad-label--gold">{getGreeting()} · {today}</span>
            <h2>Manage your store <br />with confidence.</h2>
            <p>Your business intelligence workspace is ready. Monitor performance and make informed decisions.</p>

            <div className="ad-welcome__actions">
              <Link to="/admin/products" className="ad-btn ad-btn--gold">
                <Plus size={17} /> Manage products
              </Link>
              <Link to="/" className="ad-btn ad-btn--ghost">
                View store <ExternalLink size={15} />
              </Link>
            </div>
          </div>
          <span className="ad-welcome__mark" aria-hidden="true">É</span>
        </section>

        {/* POWER BI STYLE ANALYTICS */}
        <AdminAnalytics />

        {/* QUICK ACCESS */}
        <div className="ad-sectionhead">
          <div>
            <span className="ad-label">Quick access</span>
            <h3>Your workspace</h3>
          </div>
        </div>

        <section className="ad-grid">
          {items.map((item) => (
            <Link to={item.path} className="ad-module" key={item.name}>
              <span className="ad-module__icon"><item.icon size={22} strokeWidth={1.6} /></span>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <span className="ad-module__cta">
                Open module <ArrowUpRight size={15} />
              </span>
            </Link>
          ))}
        </section>
      </main>

      {/* SIGN OUT CONFIRMATION */}
      {signOutOpen && (
        <div
          className="ad-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSignOutOpen(false);
          }}
        >
          <section className="ad-confirm" role="alertdialog" aria-modal="true" aria-labelledby="ad-signout-title">
            <span className="ad-confirm__icon"><LogOut size={24} /></span>
            <span className="ad-label">Account</span>
            <h2 id="ad-signout-title">Sign out of administration?</h2>
            <p>You will need to sign in again to manage your store.</p>

            <div className="ad-confirm__actions">
              <button type="button" className="ad-btn ad-btn--outline" onClick={() => setSignOutOpen(false)} autoFocus>
                Stay signed in
              </button>
              <button type="button" className="ad-btn ad-btn--gold" onClick={logout}>
                Yes, sign out
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
