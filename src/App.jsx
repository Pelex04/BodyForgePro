import { Suspense, lazy } from "react";
import { LoadingSpinner } from "./components/LoadingSpinner";
import PublicSite from "./PublicSite";

// The admin dashboard is loaded only on /admin, so regular visitors never
// download it and the public site's effects do not run there.
const AdminApp = lazy(() => import("./AdminApp"));

export default function App() {
  if (window.location.pathname === "/admin") {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-black flex items-center justify-center">
            <LoadingSpinner />
          </div>
        }
      >
        <AdminApp />
      </Suspense>
    );
  }
  return <PublicSite />;
}
