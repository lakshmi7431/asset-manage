import { useNavigate, useLocation } from "react-router-dom";
import "../style/sidebar.css";

function Sidebar({ isSuperUser }) {
  const navigate  = useNavigate();
  const location  = useLocation();

  const active = (path) => location.pathname === path ? "sb-btn active" : "sb-btn";

  return (
    <div className="sidebar">

      <div className="sb-section-label">Navigation</div>

      {/* Users — superuser only */}
      {/* {!isSuperUser && (
        <button
          className={active("/users")}
          onClick={() => navigate("/users")}
        >
          Users
        </button>
      )} */}
        <button
          className={active("/app/users")}
          onClick={() => navigate("/app/users")}
        >
          Users
        </button>
      <button
        className={active("/app/roles")}
        onClick={() => navigate("/app/roles")}
      >
        Roles
      </button>

      <button
        className={active("/app/organizations")}
        onClick={() => navigate("/app/organizations")}
      >
        Organizations
      </button>

      <button
        className={active("/app/assets")}
        onClick={() => navigate("/app/assets")}
      >
        Assets
      </button>
       

      <button
        className={active("/app/models")}
        onClick={() => navigate("/app/models")}
      >
        Models
        </button>
      
    </div>
  );
}

export default Sidebar;