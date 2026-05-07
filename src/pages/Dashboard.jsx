import { useEffect, useState } from "react";
import StatsBar from "../components/StatsBar";
import AssetHistory from "../components/AssetHistory";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const token = sessionStorage.getItem("token");

  useEffect(() => {
    fetchStats();
    fetchRecentActivity();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/assets/stats", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  const fetchRecentActivity = async () => {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/assets/logs", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      setRecentActivity(Array.isArray(data) ? data.slice(0, 5) : []);
    } catch (error) {
      console.error("Failed to fetch activity:", error);
    }
  };

  return (
    <div className="dashboard">
      <h1 className="page-title">Dashboard</h1>
      
      {stats && <StatsBar stats={stats} />}
      
      <div className="recent-activity">
        <h3>Recent Asset Activity</h3>
        {recentActivity.length === 0 ? (
          <p>No recent activity</p>
        ) : (
          <div className="activity-list">
            {recentActivity.map((activity, idx) => (
              <div key={idx} className="activity-item">
                <span className="activity-action">{activity.action_type}</span>
                <span className="activity-asset">Asset #{activity.asset_id}</span>
                <span className="activity-date">
                  {new Date(activity.action_date).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}