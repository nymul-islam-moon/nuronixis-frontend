export function Modal({ isOpen, onClose, children, size = "sm" }) {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="fixed inset-0 bg-gray-500/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className={`relative z-10 w-full ${sizeClasses[size]} mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-xl p-6`}>
        {children}
      </div>
    </div>
  );
}

export function ModalHeader({ title, onClose }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
      <button
        onClick={onClose}
        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

export function ModalFooter({ children }) {
  return (
    <div className="flex gap-3 justify-end mt-6">
      {children}
    </div>
  );
}

export function ConfirmModal({ isOpen, onClose, onConfirm, title, message, icon = null, iconColor = "bg-red-50 text-red-600", confirmText = "Delete", confirmColor = "bg-red-600 hover:bg-red-700", loading = false }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <div className="flex flex-col items-center text-center">
        {icon && (
          <div className={`w-12 h-12 rounded-full ${iconColor} flex items-center justify-center mb-4`}>
            {icon}
          </div>
        )}
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{title}</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">{message}</p>
        <ModalFooter>
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 px-4 py-2 rounded-lg text-white text-sm font-medium disabled:opacity-60 ${confirmColor}`}
          >
            {confirmText}
          </button>
        </ModalFooter>
      </div>
    </Modal>
  );
}
