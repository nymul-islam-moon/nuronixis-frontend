// The app's addresses. Staff (super admin and managers) share /console; the server-side role decides what each
// screen shows. Page owners use /shop. OLD_ROUTES keeps every earlier address working (bookmarks, links already
// sent, saved notifications, the Meta review video): each one redirects to its new address with its query string.

export const STAFF_SIGN_IN = "/console/sign-in";
export const STAFF_HOME = "/console";
export const SHOP_SIGN_IN = "/shop/sign-in";
export const SHOP_HOME = "/shop";
export const SHOP_SETUP = "/shop/setup";

// [old address, new address]; ":pageId" is carried over.
export const OLD_ROUTES = [
  ["/auth/admin-secure-panel", STAFF_SIGN_IN],
  ["/admin/dashboard", STAFF_HOME],
  ["/admin/pages", "/console/pages"],
  ["/admin/pages/:pageId", "/console/pages/:pageId"],
  ["/manager/pages", "/console/pages"],
  ["/manager/pages/:pageId", "/console/pages/:pageId"],
  ["/admin/packages", "/console/plans"],
  ["/manager/packages", "/console/plans"],
  ["/admin/manager-requests", "/console/requests"],
  ["/manager/requests", "/console/requests"],
  ["/admin/notifications", "/console/notifications"],
  ["/manager/notifications", "/console/notifications"],
  ["/admin/profile", "/console/profile"],
  ["/manager/profile", "/console/profile"],
  ["/admin/page-accounts", "/console/accounts"],
  ["/admin/subscriptions", "/console/subscriptions"],
  ["/admin/customers", "/console/customers"],
  ["/admin/deletion-requests", "/console/deletion-requests"],
  ["/admin/managers", "/console/team"],
  ["/admin/adaptive-pipeline", "/console/search-pipeline"],
  ["/admin/product-uploads", "/console/reviews"],
  ["/admin/attributes", "/console/attributes"],
  ["/admin/ai-api", "/console/ai-api"],
  ["/admin/products", "/console/products"],
  ["/admin/ttfv", "/console/ttfv"],
  ["/admin/settings", "/console/system?tab=server"],
  ["/admin/legal", "/console/legal"],
  ["/admin/system", "/console/system"],
  ["/login", SHOP_SIGN_IN],
  ["/page/login", SHOP_SIGN_IN],
  ["/page/dashboard", SHOP_HOME],
  ["/page/business-info", SHOP_SETUP],
  ["/page/business-info/edit", "/shop/business"],
  ["/page/meta/select-page", "/shop/connect/facebook"],
  ["/page/orders", "/shop/orders"],
  ["/page/messages", "/shop/messages"],
  ["/page/waiting", "/shop/waiting"],
  ["/page/flagged", "/shop/flagged"],
  ["/page/privacy-data", "/shop/privacy"],
  ["/page/subscription", "/shop/plan"],
  ["/page/notifications", "/shop/notifications"],
  ["/page/products", "/shop/products"],
  ["/page/upload", "/shop/products/upload"],
  ["/page/uploads", "/shop/products/upload"],
];
