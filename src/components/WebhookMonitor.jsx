import React, { useEffect, useState } from "react";

const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

function authHeaders() {
  const adminToken = localStorage.getItem("admin_token");
  const pageToken = localStorage.getItem("page_token");
  const token = adminToken || pageToken;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function WebhookMonitor() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pageFilter, setPageFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchEvents = async () => {
    try {
      setError(null);
      const params = new URLSearchParams();
      if (pageFilter) params.append("page_id", pageFilter);
      if (statusFilter) params.append("status_filter", statusFilter);
      params.append("limit", "50");

      const response = await fetch(`${BASE}/admin/webhook/events?${params}`, {
        headers: authHeaders(),
      });
      const data = await response.json();
      if (data.success) {
        setEvents(data.data.events || []);
      } else {
        setError(data.message || "Failed to fetch webhook events");
      }
    } catch (err) {
      setError(err.message);
      console.error("Failed to fetch webhook events:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [pageFilter, statusFilter]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(fetchEvents, 2000);
    return () => clearInterval(interval);
  }, [autoRefresh, pageFilter, statusFilter]);

  const getStatusColor = (status) => {
    switch (status) {
      case "received":
        return "bg-blue-100 text-blue-800";
      case "processing":
        return "bg-yellow-100 text-yellow-800";
      case "processed":
        return "bg-green-100 text-green-800";
      case "failed":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getSignatureIcon = (valid) => {
    if (valid === null) return "?";
    return valid ? "✓" : "✗";
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Webhook Events</h2>
        <button
          onClick={() => setAutoRefresh(!autoRefresh)}
          className={`px-4 py-2 rounded ${
            autoRefresh
              ? "bg-green-500 text-white"
              : "bg-gray-300 text-gray-700"
          }`}
        >
          {autoRefresh ? "Auto-refresh ON" : "Auto-refresh OFF"}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          Error: {error}
        </div>
      )}

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Page ID
          </label>
          <input autoComplete="off"
            type="text"
            value={pageFilter}
            onChange={(e) => setPageFilter(e.target.value)}
            placeholder="Filter by page ID"
            className="w-full px-3 py-2 border border-gray-300 rounded"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Status
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded"
          >
            <option value="">All statuses</option>
            <option value="received">Received</option>
            <option value="processing">Processing</option>
            <option value="processed">Processed</option>
            <option value="failed">Failed</option>
          </select>
        </div>
        <div className="flex items-end">
          <button
            onClick={fetchEvents}
            disabled={loading}
            className="w-full px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Timestamp</th>
              <th className="px-4 py-3 text-left font-semibold">Page ID</th>
              <th className="px-4 py-3 text-left font-semibold">Sender</th>
              <th className="px-4 py-3 text-left font-semibold">Message</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-left font-semibold">Signature</th>
              <th className="px-4 py-3 text-left font-semibold">Error</th>
            </tr>
          </thead>
          <tbody>
            {events.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-4 py-3 text-center text-gray-500">
                  No webhook events found
                </td>
              </tr>
            ) : (
              events.map((event) => (
                <tr key={event.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-700">
                    {event.created_at
                      ? new Date(event.created_at).toLocaleString()
                      : "-"}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">
                    {event.page_id.substring(0, 12)}...
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">
                    {event.sender_psid ? event.sender_psid.substring(0, 10) + "..." : "-"}
                  </td>
                  <td className="px-4 py-3 max-w-xs truncate">
                    {event.message_text ? (
                      <span title={event.message_text} className="text-gray-700">
                        {event.message_text.substring(0, 50)}
                        {event.message_text.length > 50 ? "..." : ""}
                      </span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(
                        event.status
                      )}`}
                    >
                      {event.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`text-lg font-bold ${
                        event.signature_valid
                          ? "text-green-600"
                          : event.signature_valid === false
                          ? "text-red-600"
                          : "text-gray-400"
                      }`}
                    >
                      {getSignatureIcon(event.signature_valid)}
                    </span>
                  </td>
                  <td className="px-4 py-3 max-w-xs truncate">
                    {event.error_message ? (
                      <span
                        title={event.error_message}
                        className="text-red-600 text-xs"
                      >
                        {event.error_message.substring(0, 40)}
                        {event.error_message.length > 40 ? "..." : ""}
                      </span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-6 text-xs text-gray-600">
        <p>Showing {events.length} events • Auto-refresh: {autoRefresh ? "ON" : "OFF"}</p>
      </div>
    </div>
  );
}
