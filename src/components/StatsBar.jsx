import { useState, useEffect } from "react";
import "../style/stats.css";

export default function StatsBar() {
  const [stats, setStats] = useState({ total: 0, assigned: 0, unassigned: 0 });
  const [loading, setLoading] = useState(true);
  const token = sessionStorage.getItem("token");

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/assets/assets/stats", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="stats-skeleton">Loading stats...</div>;

  return (
    <div className="stats-bar">
      <div className="stat-card">
        <div className="stat-label">Total Assets</div>
        <div className="stat-value">{stats.total}</div>
      </div>
      <div className="stat-card assigned">
        <div className="stat-label">Assigned</div>
        <div className="stat-value">{stats.assigned}</div>
      </div>
      <div className="stat-card unassigned">
        <div className="stat-label">Unassigned</div>
        <div className="stat-value">{stats.unassigned}</div>
      </div>
      
    </div>
  );
}