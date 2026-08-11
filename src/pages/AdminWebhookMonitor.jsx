import React from "react";
import AdminLayout from "../layouts/AdminLayout";
import WebhookMonitor from "../components/WebhookMonitor";

export default function AdminWebhookMonitor() {
  return (
    <AdminLayout>
      <div className="max-w-6xl mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Webhook Monitor</h1>
          <p className="text-gray-600 mt-2">
            Monitor all incoming Meta webhook events, their processing status, and any errors.
          </p>
        </div>

        <WebhookMonitor />

        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-3">Testing Webhooks</h3>
          <p className="text-blue-800 text-sm mb-4">
            To test webhook processing without using Meta:
          </p>
          <div className="bg-white rounded p-4 font-mono text-xs text-gray-700 overflow-auto">
            <p>
              curl "http://localhost:8000/webhook/test-message?page_id=YOUR_PAGE_ID&psid=123456&text=Hello"
            </p>
          </div>
          <p className="text-blue-800 text-sm mt-4">
            Note: You must set <code className="bg-white px-2 py-1 rounded">DEV_MODE=1</code> in your .env file to use this endpoint.
          </p>
        </div>
      </div>
    </AdminLayout>
  );
}
