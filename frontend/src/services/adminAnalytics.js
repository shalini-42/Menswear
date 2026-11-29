import api from "./api";

export const getDashboardAnalytics = (params = {}) =>
  api.get("admin/analytics/dashboard/", { params });

export const getSalesAnalytics = (params = {}) =>
  api.get("admin/analytics/sales/", { params });

export const getOrderAnalytics = (params = {}) =>
  api.get("admin/analytics/orders/", { params });

export const getProductAnalytics = (params = {}) =>
  api.get("admin/analytics/products/", { params });

export const getCategoryAnalytics = (params = {}) =>
  api.get("admin/analytics/categories/", { params });

export const getCustomerAnalytics = (params = {}) =>
  api.get("admin/analytics/customers/", { params });

export const getReviewAnalytics = (params = {}) =>
  api.get("admin/analytics/reviews/", { params });

export const getInventoryAnalytics = (params = {}) =>
  api.get("admin/analytics/inventory/", { params });

export const getBusinessInsights = (params = {}) =>
  api.get("admin/analytics/insights/", { params });

export const getRecentActivities = (params = {}) =>
  api.get("admin/analytics/activities/", { params });