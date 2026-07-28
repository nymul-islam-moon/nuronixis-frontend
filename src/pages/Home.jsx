import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <h1 className="text-5xl font-bold tracking-tight text-gray-900">CueBeeTest</h1>
      <p className="mt-3 text-lg text-gray-500">Messenger Commerce Automation Platform</p>
      <Link
        to="/login"
        className="mt-8 inline-block rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition"
      >
        Admin Login →
      </Link>
    </div>
  );
}
