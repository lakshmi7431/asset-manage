import { Outlet } from "react-router-dom";
import Sidebar from "./sidebar";
import Header from "./header";
import { useState, useEffect } from "react";
import "../style/layout.css";

function Layout() {

  // ✅ DEFINE TOKEN HERE (global inside component)
  const token = sessionStorage.getItem("token");

  const [isLoggedIn, setIsLoggedIn] = useState(!!token);
  const [isSuperUser, setIsSuperUser] = useState(false);

  useEffect(() => {
    if (token) {
      const payload = JSON.parse(atob(token.split(".")[1]));
      setIsSuperUser(
        payload.is_super_user === true ||
        payload.role === "superadmin"
      );
    }
  }, [token]);

  return (
    <div className="app-shell">

      <Header
        isLoggedIn={isLoggedIn}
        isSuperUser={isSuperUser}
      />

      <div className="body">
        {isLoggedIn && <Sidebar isSuperUser={isSuperUser} />}

        <main>
          <Outlet
            context={{
              isLoggedIn,
              setIsLoggedIn,
              isSuperUser,
              setIsSuperUser
            }}
          />
        </main>
      </div>

    </div>
  );
}

export default Layout;