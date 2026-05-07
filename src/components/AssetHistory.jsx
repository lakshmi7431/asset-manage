import { useEffect, useState } from "react";

function AssetHistory({ assetId, onClose }) {
  const [history, setHistory] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(false);
  const token = sessionStorage.getItem("token");

  useEffect(() => {
    if (!assetId) return;

    const fetchHistory = async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `http://127.0.0.1:8000/api/assets/assets/${assetId}/history`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();
        console.log("Raw history data:", data.assetId, data);
        // Ensure array
        const logs = Array.isArray(data) ? data : data.data ?? [];

        // ✅ SORT BY DATE (IMPORTANT)
        logs.sort(
          (a, b) => new Date(a.action_date) - new Date(b.action_date)
        );
        
        setHistory(logs);

        // ✅ BUILD TIMELINE
        const built = buildTimeline(logs);
        setTimeline(built);

      } catch (err) {
        console.error("Failed to fetch history", err);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [assetId, token]);

  // 🔥 CORE LOGIC
  const buildTimeline = (logs) => {
    const timeline = [];

    for (let i = 0; i < logs.length; i++) {
      const current = logs[i];
      const next = logs[i + 1];

      // ───── ASSIGNMENT CYCLE ─────
      if (current.action_type === "assigned") {
        timeline.push({
          type: "assignment",
          assigned_to: current.user_name || "Unknown User",
          assigned_at: current.action_date,
          returned_at:
            next && next.action_type === "available"
              ? next.action_date
              : null,
        });
      }

      // ───── REPAIR CYCLE ─────
      if (current.action_type === "repair") {
        timeline.push({
          type: "repair",
          reason: current.notes || "No reason provided",
          sent_at: current.action_date,
          fixed_at:
            next && next.action_type === "available"
              ? next.action_date
              : null,
        });
      }
    }

    return timeline;
  };

  return (
    <div style={overlayStyle}>
      <div style={modalStyle}>
        <h3>📜 Asset History (ID: {assetId})</h3>

        {loading ? (
          <p>Loading...</p>
        ) : timeline.length === 0 ? (
          <p>No history found.</p>
        ) : (
          <div>
            {timeline.map((item, index) => (
              <div key={index} style={cardStyle}>
                
                {/* ───── ASSIGNMENT UI ───── */}
                {item.type === "assignment" && (
                  <>
                    <h4>👤 Assignment</h4>
                    <p><b>User:</b> {item.assigned_to}</p>
                    <p><b>Assigned At:</b> {formatDate(item.assigned_at)}</p>
                    <p>
                      <b>Returned At:</b>{" "}
                      {item.returned_at
                        ? formatDate(item.returned_at)
                        : "Not yet returned"}
                    </p>
                  </>
                )}

                {/* ───── REPAIR UI ───── */}
                {item.type === "repair" && (
                  <>
                    <h4>🔧 Repair</h4>
                    <p><b>Reason:</b> {item.reason}</p>
                    <p><b>Sent At:</b> {formatDate(item.sent_at)}</p>
                    <p>
                      <b>Fixed At:</b>{" "}
                      {item.fixed_at
                        ? formatDate(item.fixed_at)
                        : "Still in repair"}
                    </p>
                  </>
                )}

              </div>
            ))}
          </div>
        )}

        <button onClick={onClose} style={closeBtn}>
          Close
        </button>
      </div>
    </div>
  );
}

// 🎯 DATE FORMATTER
function formatDate(date) {
  if (!date) return "-";
  return new Date(date).toLocaleString();
}

// 🎨 STYLES
const overlayStyle = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: "rgba(0,0,0,0.5)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 9999,
};

const modalStyle = {
  background: "#fff",
  padding: "20px",
  borderRadius: "10px",
  width: "500px",
  maxHeight: "80vh",
  overflowY: "auto",
};

const cardStyle = {
  border: "1px solid #ddd",
  borderRadius: "8px",
  padding: "12px",
  marginBottom: "10px",
  background: "#f9f9f9",
};

const closeBtn = {
  marginTop: "10px",
  padding: "8px 12px",
  border: "none",
  background: "#333",
  color: "#fff",
  cursor: "pointer",
};

export default AssetHistory;