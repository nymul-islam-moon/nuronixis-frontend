import { useState } from "react";

const COLORS = ["bg-indigo-500", "bg-emerald-500", "bg-rose-500", "bg-amber-500", "bg-sky-500", "bg-violet-500", "bg-teal-500"];

function initials(name) {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

function colorOf(key) {
  let h = 0;
  for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

// The customer's Facebook profile picture in a circle, like Messenger. With no picture, or when it does not
// load (the address Facebook gives expires), a coloured circle with their initials is shown instead.
export default function Avatar({ customer, size = 36 }) {
  const [failed, setFailed] = useState(false);
  const box = { width: size, height: size, fontSize: Math.round(size * 0.38) };
  if (customer.picture && !failed) {
    return (
      <img
        src={customer.picture} alt="" style={box} loading="lazy" referrerPolicy="no-referrer" data-testid="avatar-img"
        onError={() => setFailed(true)} className="shrink-0 rounded-full object-cover"
      />
    );
  }
  return (
    <span style={box} data-testid="avatar-initials"
      className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white ${colorOf(customer.psid)}`}>
      {customer.name ? initials(customer.name) : "•"}
    </span>
  );
}
