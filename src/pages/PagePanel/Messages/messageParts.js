// How the Messages screen shows who wrote a message and when.
export const WRITERS = {
  customer:        { label: "Customer",        side: "left",  bubble: "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100" },
  auto:            { label: "Auto-reply",      side: "right", bubble: "bg-indigo-100 text-indigo-950 dark:bg-indigo-500/20 dark:text-indigo-100" },
  owner_panel:     { label: "You",             side: "right", bubble: "bg-brand-500 text-white" },
  owner_messenger: { label: "You (Messenger)", side: "right", bubble: "bg-emerald-100 text-emerald-950 dark:bg-emerald-500/20 dark:text-emerald-100" },
};

// Times come from the server as seconds since 1970.
export const clock = (seconds) =>
  seconds ? new Date(seconds * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

export const pauseLabel = (minutes) => (minutes >= 60 ? `${minutes / 60} hour${minutes > 60 ? "s" : ""}` : `${minutes} minutes`);
