import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../components/Layout";
import { fetchPages, registerPage } from "../../api";

export default function Pages() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPage, setSelectedPage] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    page_name: "",
    page_username: "",
    password: "",
  });

  // Fetch Pages Data
  const { data: pages = [], isLoading, isError } = useQuery({
    queryKey: ["admin_pages"],
    queryFn: fetchPages,
  });

  // Create Mutation
  const createMutation = useMutation({
    mutationFn: registerPage,
    onSuccess: () => {
      queryClient.invalidateQueries(["admin_pages"]);
      closeModal();
    },
  });

  // Update Mutation - Not yet implemented in API
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => {
      console.warn("Page update not yet implemented");
      return Promise.reject(new Error("Page update not yet implemented"));
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["admin_pages"]);
      closeModal();
    },
  });

  const handleOpenModal = (page = null) => {
    if (page) {
      setSelectedPage(page);
      setFormData({
        page_name: page.page_name || "",
        page_username: page.page_username || "",
        password: "",
      });
    } else {
      setSelectedPage(null);
      setFormData({
        page_name: "",
        page_username: "",
        password: "",
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedPage(null);
    setFormData({ page_name: "", page_username: "", password: "" });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selectedPage) {
      updateMutation.mutate({ id: selectedPage.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const filteredPages = pages.filter(
    (p) =>
      p.page_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.page_username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Layout>
      <div className="mx-auto max-w-6xl space-y-8 pb-12">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Managed Pages
            </h1>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Overview and management of integrated Messenger commerce pages.
            </p>
          </div>

          <button
            onClick={() => handleOpenModal()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-500 active:scale-[0.98] text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-brand-600/20 transition-all"
          >
            <span>+</span> Connect New Page
          </button>
        </div>

        {/* Filter and Content Container */}
        <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-6 shadow-sm space-y-6">
          
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                placeholder="Search pages or usernames..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-10 pl-10 pr-4 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
              />
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                🔍
              </span>
            </div>

            <div className="text-xs font-bold text-slate-400 dark:text-slate-500">
              Total Pages: <span className="text-slate-900 dark:text-white">{filteredPages.length}</span>
            </div>
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="py-12 text-center text-xs font-bold text-slate-400 animate-pulse">
                Loading managed pages...
              </div>
            ) : isError ? (
              <div className="py-12 text-center text-xs font-bold text-rose-500">
                Failed to load pages data. Please try again.
              </div>
            ) : filteredPages.length === 0 ? (
              <div className="py-12 text-center text-xs font-bold text-slate-400">
                No matching pages found.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] uppercase font-black tracking-wider text-slate-400 dark:text-slate-500">
                    <th className="pb-3 px-3">Page Name</th>
                    <th className="pb-3 px-3">Username</th>
                    <th className="pb-3 px-3">Status</th>
                    <th className="pb-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                  {filteredPages.map((page) => (
                    <tr key={page.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-3 font-bold text-slate-900 dark:text-white">
                        {page.page_name || "Unnamed Page"}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        @{page.page_username || "—"}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          Active
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <button
                          onClick={() => handleOpenModal(page)}
                          className="px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-[11px] transition-all"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Create/Edit Modal Dialog */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {selectedPage ? "Edit Page Credentials" : "Connect New Page"}
                </h3>
                <button
                  onClick={closeModal}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Page Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.page_name}
                    onChange={(e) =>
                      setFormData({ ...formData, page_name: e.target.value })
                    }
                    placeholder="e.g. Acme Messenger Shop"
                    className="w-full h-10 px-3.5 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.page_username}
                    onChange={(e) =>
                      setFormData({ ...formData, page_username: e.target.value })
                    }
                    placeholder="e.g. acme.shop"
                    className="w-full h-10 px-3.5 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Password {selectedPage && "(Leave blank to keep unchanged)"}
                  </label>
                  <input
                    type="password"
                    required={!selectedPage}
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    placeholder="••••••••••••"
                    className="w-full h-10 px-3.5 text-xs font-medium rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-2xl hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-xs font-extrabold rounded-2xl shadow-lg shadow-brand-600/20 transition-all disabled:opacity-50"
                  >
                    {createMutation.isPending || updateMutation.isPending
                      ? "Saving..."
                      : selectedPage
                      ? "Update Page"
                      : "Create Page"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}